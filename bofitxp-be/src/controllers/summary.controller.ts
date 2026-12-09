import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import summaryService from "../services/summary.service";
import response from "../utils/response";

export default {
  async getWeekly(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const { weekStart } = req.query as { weekStart?: string };
      if (!weekStart) {
        return response.error(
          res,
          new Error("weekStart is required"),
          "weekStart is required",
        );
      }
      const result = await summaryService.getWeeklySummary(userId, weekStart);
      return response.success(res, result, "Weekly summary fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch weekly summary");
    }
  },
};