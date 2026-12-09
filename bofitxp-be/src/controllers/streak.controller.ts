import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import streakService from "../services/streak.service";
import response from "../utils/response";

export default {
  async getStatus(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const status = await streakService.getStatus(userId);
      return response.success(res, status, "Streak status fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch streak status");
    }
  },
};
