import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import coachInsightsService from "../services/coachInsights.service";
import response from "../utils/response";

export default {
  async get(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);

      const insights = await coachInsightsService.getForUser(userId);
      return response.success(res, insights, "Coach insights fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch coach insights");
    }
  },
};
