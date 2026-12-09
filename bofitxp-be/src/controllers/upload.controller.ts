import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import { UserService } from "../services/user.service";
import { generateToken } from "../utils/jwt";
import response from "../utils/response";
import logger from "../utils/pino";
import { uploadBufferToCloudinary } from "../utils/cloudinary";
import { AppValidationError } from "../utils/otpGuard";

const userService = new UserService();

const buildUserToken = (user: any, sessionId: string) =>
  generateToken({
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    isVerified: user.isVerified,
    gender: user.gender ?? null,
    age: user.age ?? null,
    level: user.level,
    streak: user.streak,
    avatarUrl: user.avatarUrl ?? null,
    xp: user.xp,
    target_final: user.target_final ?? null,
    createdAt: user.createdAt,
    body_height: user.body_height,
    body_weight: user.body_weight,
    body_mass_index: user.body_mass_index,
    sessionId,
  });

export default {
  async uploadAvatar(req: Request, res: Response) {
    const userId = (req as IReqUser).user?.id;
    const file = (req as any).file as Express.Multer.File | undefined;

    if (!file) {
      return response.error(
        res,
        new AppValidationError("No file uploaded", "NO_FILE_UPLOADED"),
        "No file uploaded",
      );
    }

    try {
      const uploaded = await uploadBufferToCloudinary(
        file.buffer,
        file.originalname,
      );

      const { updatedUser } = await userService.update(
        { avatarUrl: uploaded.secure_url },
        userId as string,
      );

      const token = buildUserToken(updatedUser as any, (req as IReqUser).user?.sessionId as string);

      logger.info(
        { userId, publicId: uploaded.public_id, secure_url: uploaded.secure_url },
        "Avatar uploaded successfully",
      );

      return response.success(
        res,
        {
          updatedUser,
          token,
          avatarUrl: uploaded.secure_url,
          public_id: uploaded.public_id,
        },
        "Avatar uploaded successfully",
      );
    } catch (error: any) {
      logger.error(
        { err: error, userId, filename: file.originalname },
        "Failed upload avatar",
      );
      return response.error(res, error, "Failed upload avatar");
    }
  },
};
