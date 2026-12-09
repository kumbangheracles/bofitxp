import prisma from "../utils/prisma";
import { renderMailHtml, sendMail } from "./mailer.service";
import { TRegister } from "../controllers/auth.controller";
import { EMAIL_SMTP_USER } from "../utils/env";
import { encrypt } from "../utils/encryption";
import { generateVerificationCode } from "../utils/verificationCode";
import { Users } from "../generated/prisma/client";
import { generateToken } from "../utils/jwt";
import { registerValidateSchema } from "../validation/auth.validation";
import helpers from "../helpers";
import { TDeviceInfo } from "../types/auth.type";
import { randomUUID } from "crypto";
type RegisterDTO = Omit<TRegister, "confirmPassword">;
type TLogin = {
  email: string;
  password: string;
  deviceInfo: TDeviceInfo;
  timezone?: string;
};

export class AuthService {
  async login(payload: TLogin) {
    const { email, password, deviceInfo, timezone } = payload;

    const user = await prisma.users.findUnique({
      where: {
        email,
      },
    });

    if (!user) {
      throw new Error("Email atau password salah");
    }

    const isPasswordValid = encrypt(password) === user.password;

    if (!isPasswordValid) {
      throw new Error("Email atau password salah");
    }

    if (!deviceInfo?.deviceId) {
      throw new Error("Device information is required");
    }

    // const sessionId = randomUUID();

    // Session expiration: 30 days
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const session = await prisma.userSession.create({
      data: {
        userId: user.id,
        deviceId: deviceInfo.deviceId,
        deviceName: deviceInfo.deviceName,
        deviceBrand: deviceInfo.deviceBrand,
        deviceModel: deviceInfo.deviceModel,
        deviceType: deviceInfo.deviceType,
        deviceOS: deviceInfo.deviceOS,
        deviceOSVersion: deviceInfo.deviceOSVersion,
        appVersion: deviceInfo.appVersion,
        buildNumber: deviceInfo.buildNumber,
        expiresAt,
      },
    });

    const profileUser = user as any;

    const token = generateToken({
      id: user.id,
      sessionId: session.id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      gender: profileUser.gender ?? null,
      age: profileUser.age ?? null,
      level: user.level,
      streak: user.streak,
      avatarUrl: user.avatarUrl,
      xp: user.xp,
      target_final: profileUser.target_final ?? null,
      createdAt: user.createdAt,
      body_height: user.body_height,
      body_weight: user.body_weight,
      body_mass_index: user.body_mass_index,
    });

    if (timezone) {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(
          new Date(),
        );
        await prisma.users.update({
          where: { id: user.id },
          data: { timezone },
        });
      } catch {
        // Keep the existing timezone when a client sends an invalid IANA value.
      }
    }

    return { token, sessionId: session.id };
  }
  // async loginAdmin(payload: TLoginAdmin) {
  //   const { email, password} = payload;

  //   const user = await prisma.users.findUnique({
  //     where: {
  //       email,
  //     },
  //   });

  //   if (!user) {
  //     throw new Error("Email atau password salah");
  //   }

  //   const isPasswordValid = encrypt(password) === user.password;

  //   if (!isPasswordValid) {
  //     throw new Error("Email atau password salah");
  //   }

  //   const profileUser = user as any;

  //   const token = generateToken({
  //     id: user.id,
  //     fullName: user.fullName,
  //     username: user.username,
  //     email: user.email,
  //     role: user.role,
  //     isVerified: user.isVerified,
  //     gender: profileUser.gender ?? null,
  //     age: profileUser.age ?? null,
  //     level: user.level,
  //     streak: user.streak,
  //     avatarUrl: user.avatarUrl,
  //     xp: user.xp,
  //     target_final: profileUser.target_final ?? null,
  //     createdAt: user.createdAt,
  //     body_height: user.body_height,
  //     body_weight: user.body_weight,
  //     body_mass_index: user.body_mass_index,
  //   });

  //   return { token, sessionId };
  // }

  async register(payload: RegisterDTO) {
    const { expireTime } = helpers();
    const activationCode = generateVerificationCode();
    await registerValidateSchema.validate(payload);
    // 5 minute
    const user = await prisma.users.create({
      data: {
        fullName: payload.fullName,
        username: payload.username,
        email: payload.email,
        password: encrypt(payload.password),
        activationCode,
        level: 0,
        streak: 0,
        xp: 0,
        expireAt: expireTime,
        isVerified: false,
        gender: payload.gender,
      } as any,
    });

    const contentMail = await renderMailHtml("registration-success.ejs", {
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      createdAt: user.createdAt,
      activationCode: user.activationCode,
    });

    await sendMail({
      from: EMAIL_SMTP_USER,
      to: user.email,
      subject: "Account Verificaton",
      html: contentMail,
    });
    return { user };
  }

  async activationCode(activationCode: Users["activationCode"]) {
    const user = await prisma.users.findFirst({
      where: { activationCode },
    });
    if (!user) {
      throw new Error("User not found");
    }

    if (user.isVerified) {
      throw new Error("User already activated");
    }

    const updatedUser = await prisma.users.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        activationCode: null,
        expireAt: null,
      },
    });

    return { updatedUser };
  }

  async resendActivationCode(email: string) {
    const user = await prisma.users.findFirst({
      where: { email },
    });
    const { expireTime } = helpers();

    if (!user) {
      throw new Error("User not found");
    }

    if (user.expireAt === null) {
      throw new Error("User not found, please sign up again");
    }

    if (user.isVerified) {
      throw new Error("User already verified");
    }

    const activationCode = generateVerificationCode();

    const updatedUser = await prisma.users.update({
      where: { id: user.id },
      data: {
        activationCode: activationCode,
        expireAt: expireTime,
      },
    });
    const contentMail = await renderMailHtml("registration-success.ejs", {
      username: updatedUser.username,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      createdAt: updatedUser.createdAt,
      activationCode: updatedUser.activationCode,
    });

    await sendMail({
      from: EMAIL_SMTP_USER,
      to: updatedUser.email,
      subject: "Account Verificaton",
      html: contentMail,
    });

    return { updatedUser };
  }

  // async me(payload: Users) {}
}
