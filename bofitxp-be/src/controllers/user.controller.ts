import { Request, Response } from "express";
import prisma from "../utils/prisma";
import { Users } from "../generated/prisma/client";
import { UsersCreateInput } from "../generated/prisma/models/Users";
import response from "../utils/response";
import { UserService } from "../services/user.service";
import logger from "../utils/pino";
import { IReqUser } from "../middlewares/auth.middleware";
import { generateToken } from "../utils/jwt";
import { getClientIp } from "../utils/otpGuard";

export type TUpdateUser = Partial<
  Omit<Users, "password" | "activationCode" | "id">
> & {
  password?: string;
  currentPassword?: string;
  confirmPassword?: string;
};
const userService = new UserService();
export default {
  async getAllUser(req: Request, res: Response) {
    try {
      const { page, limit, search } = req.query;

      const { results, pagination } = await userService.getAll({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        search: typeof search === "string" ? search : undefined,
      });

      logger.info(
        { count: results.length, pagination, page, limit, search },
        "Success get all users",
      );

      return response.pagination(res, results, pagination, "Success get users");
    } catch (error) {
      logger.error({ err: error, query: req.query }, "Failed to get all users");

      return response.error(res, error, "Failed get all users");
    }
  },
  async updateUser(req: Request, res: Response) {
    const payload = req.body as unknown as TUpdateUser;
    const userId = (req as IReqUser).user?.id;
    try {
      const { updatedUser } = await userService.update(
        payload,
        userId as string,
      );

      const userData = updatedUser as any;

      const token = generateToken({
        id: userData.id,
        fullName: userData.fullName,
        username: userData.username,
        email: userData.email,
        isVerified: userData.isVerified,
        gender: userData.gender ?? null,
        age: userData.age ?? null,
        level: userData.level,
        streak: userData.streak,
        avatarUrl: userData.avatarUrl ?? null,
        xp: userData.xp,
        target_final: userData.target_final ?? null,
        createdAt: userData.createdAt,
        body_height: userData.body_height,
        body_weight: userData.body_weight,
        body_mass_index: userData.body_mass_index,
        sessionId: (req as IReqUser).user?.sessionId as string,
      });

      logger.info({ user: updatedUser }, "Success update user");
      response.success(res, { updatedUser, token }, "Success update user");
    } catch (error) {
      logger.error(
        {
          err: error,
          username: payload.username,
        },
        "Failed update user",
      );
      response.error(res, error, "Failed update user");
    }
  },

  async sendOtpConfirmationCode(req: Request, res: Response) {
    const { email } = req.body as { email: string };
    const clientIp = getClientIp(req);

    try {
      await userService.sendOtpConfirmationCode(email, clientIp);
      response.success(res, null, "OTP confirmation code sent successfully");
    } catch (error) {
      logger.error(
        {
          err: error,
          emailHash: email ? email.trim().toLowerCase() : null,
        },
        "Failed to send OTP confirmation code",
      );
      response.error(res, error, "Failed to send OTP confirmation code");
    }
  },

  async resendOtpConfirmationCode(req: Request, res: Response) {
    const { email } = req.body as { email: string };
    const clientIp = getClientIp(req);

    try {
      await userService.resendOtpConfirmationCode(email, clientIp);
      response.success(res, null, "OTP confirmation code resent successfully");
    } catch (error) {
      logger.error(
        {
          err: error,
          emailHash: email ? email.trim().toLowerCase() : null,
        },
        "Failed to resend OTP confirmation code",
      );
      response.error(res, error, "Failed to resend OTP confirmation code");
    }
  },

  async requestEmailChange(req: Request, res: Response) {
    const { email } = req.body as { email: string };
    const userId = (req as IReqUser).user?.id;

    try {
      const result = await userService.requestEmailChange(
        userId as string,
        email,
      );
      response.success(res, result, "Email change OTP requested successfully");
    } catch (error) {
      logger.error(
        { err: error, userId, email },
        "Failed to request email change",
      );
      response.error(res, error, "Failed to request email change");
    }
  },

  async confirmEmailChange(req: Request, res: Response) {
    const { email, otp } = req.body as { email: string; otp: string };
    const userId = (req as IReqUser).user?.id;

    try {
      const result = await userService.confirmEmailChange(
        userId as string,
        email,
        otp,
      );

      const updatedUser = result.updatedUser as any;
      const token = generateToken({
        id: updatedUser.id,
        fullName: updatedUser.fullName,
        username: updatedUser.username,
        email: updatedUser.email,
        isVerified: updatedUser.isVerified,
        gender: updatedUser.gender ?? null,
        age: updatedUser.age ?? null,
        level: updatedUser.level,
        streak: updatedUser.streak,
        avatarUrl: updatedUser.avatarUrl ?? null,
        xp: updatedUser.xp,
        target_final: updatedUser.target_final ?? null,
        createdAt: updatedUser.createdAt,
        body_height: updatedUser.body_height,
        body_weight: updatedUser.body_weight,
        body_mass_index: updatedUser.body_mass_index,
        sessionId: (req as IReqUser).user?.sessionId as string,
      });

      response.success(
        res,
        { updatedUser, token },
        "Email change confirmed successfully",
      );
    } catch (error) {
      logger.error(
        { err: error, userId, email },
        "Failed to confirm email change",
      );
      response.error(res, error, "Failed to confirm email change");
    }
  },

  async changePassword(req: Request, res: Response) {
    const { currentPassword, newPassword, confirmPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    };
    const userId = (req as IReqUser).user?.id;

    try {
      const { updatedUser } = await userService.update(
        {
          currentPassword,
          password: newPassword,
          confirmPassword,
        },
        userId as string,
      );

      response.success(res, { updatedUser }, "Password updated successfully");
    } catch (error) {
      logger.error({ err: error, userId }, "Failed to change password");
      response.error(res, error, "Failed to change password");
    }
  },

  async createUser(req: Request, res: Response) {
    const payload = req.body as unknown as UsersCreateInput;
    try {
      const { user } = await userService.createUser(payload);
      logger.info({ username: user.username }, "Success create user");
      return response.success(res, user, "Success create user");
    } catch (error) {
      logger.error(
        { err: error, username: payload.username },
        "Failed create user",
      );
      return response.error(res, error, "Failed create user");
    }
  },

  async updateUserById(req: Request, res: Response) {
    const { id } = req.params;
    const payload = req.body as unknown as TUpdateUser;
    try {
      const { updatedUser } = await userService.update(payload, id, {
        isAdmin: true,
      });
      logger.info({ user: updatedUser, id }, "Success update user by id");
      return response.success(res, { updatedUser }, "Success update user");
    } catch (error) {
      logger.error(
        { err: error, id, username: payload.username },
        "Failed update user by id",
      );
      return response.error(res, error, "Failed update user");
    }
  },

  async deleteUser(req: Request, res: Response) {
    const { id } = req.params;
    try {
      await userService.deleteUser(id);
      logger.info({ id }, "Success delete user");
      return response.success(res, { id }, "Success delete user");
    } catch (error) {
      logger.error({ err: error, id }, "Failed delete user");
      return response.error(res, error, "Failed delete user");
    }
  },
};
