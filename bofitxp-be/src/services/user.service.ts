import { TUpdateUser } from "../controllers/user.controller";
import { Prisma, Users } from "../generated/prisma/client";
import { UsersCreateInput } from "../generated/prisma/models/Users";
import helpers from "../helpers";
import { EMAIL_SMTP_USER } from "../utils/env";
import { encrypt } from "../utils/encryption";
import prisma from "../utils/prisma";
import {
  AppDependencyError,
  AppRateLimitError,
  AppValidationError,
  isValidEmail,
  normalizeEmail,
  reserveEmailOtpSend,
} from "../utils/otpGuard";
import { generateVerificationCode } from "../utils/verificationCode";
import {
  createUserSchema,
  updateUserSchema,
  type UserDTO,
} from "../validation/user.validation";
import { Role, SubscriptionSource } from "../generated/prisma/enums";
import { renderMailHtml, sendMail } from "./mailer.service";
import { Pagination } from "../utils/response";

type GetAllQuery = {
  page?: number;
  limit?: number;
  search?: string;
};

export class UserService {
  async getAll(query: GetAllQuery = {}) {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
    const search = query.search?.trim();

    const where: Prisma.UsersWhereInput = search
      ? {
          OR: [
            { username: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { fullName: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};

    const now = new Date();
    const onlineCutoff = new Date(now.getTime() - 2 * 60 * 1000);
    const [users, total] = await prisma.$transaction([
      prisma.users.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        omit: { password: true },
        include: {
          userSessions: {
            where: { isRevoked: false, expiresAt: { gt: now } },
            orderBy: { lastSeenAt: "desc" },
            take: 1,
          },
        },
      }),
      prisma.users.count({ where }),
    ]);

    const results = users.map(({ userSessions, ...user }) => {
      const activeSession = userSessions[0] ?? null;
      const lastSeenAt = activeSession?.lastSeenAt ?? null;
      return {
        ...user,
        deviceInfo: activeSession
          ? {
              deviceId: activeSession.deviceId,
              deviceName: activeSession.deviceName,
              deviceBrand: activeSession.deviceBrand,
              deviceModel: activeSession.deviceModel,
              deviceType: activeSession.deviceType,
              deviceOS: activeSession.deviceOS,
              deviceOSVersion: activeSession.deviceOSVersion,
              appVersion: activeSession.appVersion,
              buildNumber: activeSession.buildNumber,
            }
          : null,
        isOnline: Boolean(lastSeenAt && lastSeenAt > onlineCutoff),
        lastSeenAt,
      };
    });

    const pagination: Pagination = {
      current: page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };

    return { results, pagination };
  }

  async createUser(payload: UsersCreateInput) {
    await createUserSchema.validate(payload);

    const { email, username } = payload;
    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      throw new AppValidationError("Invalid email format");
    }

    const emailOwner = await prisma.users.findUnique({
      where: { email: normalizedEmail },
    });
    if (emailOwner) {
      throw new Error("Email is already in use");
    }

    const usernameOwner = await prisma.users.findUnique({
      where: { username },
    });
    if (usernameOwner) {
      throw new Error("Username is already in use");
    }

    const data: UsersCreateInput = {
      ...payload,
      email: normalizedEmail,
      password: encrypt(payload.password),
      isVerified: true,
      role: payload.role ?? Role.MEMBER,
      level: payload.level ?? 1,
      streak: payload.streak ?? 0,
      xp: payload.xp ?? 0,
    };

    if (data.body_weight && data.body_height) {
      const heightInMeter = data.body_height / 100;
      data.body_mass_index = data.body_weight / heightInMeter ** 2;
    }

    const user = await prisma.users.create({
      data,
      omit: { password: true },
    });

    return { user };
  }

  async update(
    payload: TUpdateUser,
    id: Users["id"],
    options?: { isAdmin?: boolean },
  ) {
    if (!id) {
      throw new Error("Invalid id");
    }

    const user = await prisma.users.findUnique({
      where: { id },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const isAdmin = options?.isAdmin ?? false;

    const sanitizedPayload = { ...payload };
    delete sanitizedPayload.currentPassword;
    delete sanitizedPayload.confirmPassword;

    if (sanitizedPayload.password) {
      if (!isAdmin && !payload.currentPassword) {
        throw new Error("Current password is required");
      }

      if (encrypt(payload.currentPassword!) !== user.password) {
        throw new Error("Current password is invalid");
      }

      if (!payload.confirmPassword) {
        throw new Error("Confirm password is required");
      }

      if (payload.confirmPassword !== sanitizedPayload.password) {
        throw new Error("Password confirmation does not match");
      }

      if (sanitizedPayload.password.length < 8) {
        throw new Error("Password must be at least 8 characters");
      }

      sanitizedPayload.password = encrypt(sanitizedPayload.password);
    }

    if (sanitizedPayload.email && sanitizedPayload.email !== user.email) {
      const normalizedEmail = normalizeEmail(sanitizedPayload.email);

      if (!isValidEmail(normalizedEmail)) {
        throw new AppValidationError("Invalid email format");
      }

      const emailOwner = await prisma.users.findUnique({
        where: { email: normalizedEmail },
      });

      if (emailOwner && emailOwner.id !== user.id) {
        throw new Error("Email is already in use");
      }

      sanitizedPayload.email = normalizedEmail;
      sanitizedPayload.isVerified = false;
    }

    await updateUserSchema.validate(sanitizedPayload);

    const weight = sanitizedPayload.body_weight ?? user.body_weight;
    const height = sanitizedPayload.body_height ?? user.body_height;

    const data = {
      ...sanitizedPayload,
    };

    if (weight > 0 && height > 0) {
      const heightInMeter = height / 100;

      data.body_mass_index = weight / heightInMeter ** 2;
    }

    const updatedUser = await prisma.users.update({
      where: { id },
      data,
    });

    return { updatedUser };
  }

  async deleteUser(id: Users["id"]) {
    if (!id) {
      throw new Error("Invalid id");
    }

    const user = await prisma.users.findUnique({
      where: { id },
    });

    if (!user) {
      throw new Error("User not found");
    }

    await prisma.users.delete({
      where: { id },
    });

    return { id };
  }

  async requestEmailChange(userId: Users["id"], newEmail: string) {
    if (!userId) {
      throw new Error("Invalid id");
    }

    const user = await prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const normalizedEmail = normalizeEmail(newEmail);
    if (!isValidEmail(normalizedEmail)) {
      throw new AppValidationError("Invalid email format");
    }

    const existingUser = await prisma.users.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser && existingUser.id !== user.id) {
      throw new Error("Email is already in use");
    }

    const otpCode = generateVerificationCode();
    const expireTime = new Date(Date.now() + 10 * 60 * 1000);

    const updatedUser = await prisma.users.update({
      where: { id: user.id },
      data: {
        otpConfirmationCode: otpCode,
        otpConfirmationExpireAt: expireTime,
      },
    });

    const contentMail = await renderMailHtml("confirmation-email.ejs", {
      username: user.username,
      fullName: user.fullName,
      email: normalizedEmail,
      createdAt: user.createdAt,
      otpConfirmationCode: otpCode,
    });

    await sendMail({
      from: EMAIL_SMTP_USER,
      to: normalizedEmail,
      subject: "Verify your new email address",
      html: contentMail,
    });

    return {
      pendingEmail: normalizedEmail,
      updatedUser,
    };
  }

  async confirmEmailChange(
    userId: Users["id"],
    newEmail: string,
    otpCode: string,
  ) {
    if (!userId) {
      throw new Error("Invalid id");
    }

    const user = await prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const normalizedEmail = normalizeEmail(newEmail);
    if (!user.otpConfirmationCode || user.otpConfirmationCode !== otpCode) {
      throw new Error("Invalid or expired OTP confirmation code");
    }

    if (
      !user.otpConfirmationExpireAt ||
      user.otpConfirmationExpireAt < new Date()
    ) {
      throw new Error("OTP confirmation code has expired");
    }

    const emailOwner = await prisma.users.findUnique({
      where: { email: normalizedEmail },
    });

    if (emailOwner && emailOwner.id !== user.id) {
      throw new Error("Email is already in use");
    }

    const updatedUser = await prisma.users.update({
      where: { id: user.id },
      data: {
        email: normalizedEmail,
        isVerified: false,
        otpConfirmationCode: null,
        otpConfirmationExpireAt: null,
      },
    });

    return { updatedUser };
  }

  async sendOtpConfirmationCode(email: string, clientIp?: string) {
    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail)) {
      throw new AppValidationError("Invalid email format");
    }

    if (!clientIp) {
      throw new AppValidationError("Unable to determine client IP safely");
    }

    try {
      await reserveEmailOtpSend(normalizedEmail);
    } catch (error) {
      if (
        error instanceof AppRateLimitError ||
        error instanceof AppDependencyError
      ) {
        throw error;
      }
      throw new AppDependencyError("OTP rate limiter is unavailable");
    }

    const user = await prisma.users.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new Error("Email not found");
    }

    if (!user.isVerified) {
      throw new Error("User is not verified yet");
    }

    const { expireTime } = helpers();
    const otpConfirmationCode = generateVerificationCode();

    await prisma.users.update({
      where: { id: user.id },
      data: {
        otpConfirmationCode,
        otpConfirmationExpireAt: expireTime,
      },
    });

    const contentMail = await renderMailHtml("confirmation-email.ejs", {
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      createdAt: user.createdAt,
      otpConfirmationCode,
    });

    try {
      await sendMail({
        from: EMAIL_SMTP_USER,
        to: user.email,
        subject: "Account Confirmation",
        html: contentMail,
      });
    } catch (error) {
      // Keep the Redis reservation and quota consumption intact to avoid race conditions.
      throw new AppDependencyError("OTP email delivery failed");
    }
  }

  async resendOtpConfirmationCode(email: string, clientIp?: string) {
    return this.sendOtpConfirmationCode(email, clientIp);
  }
}
