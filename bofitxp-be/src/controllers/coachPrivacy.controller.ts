import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import coachPrivacyService from "../services/coachPrivacy.service";
import { coachPrivacySchema } from "../validation/coachPrivacy.validation";
import response from "../utils/response";

export default {
  async get(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);

      const data = await coachPrivacyService.get(userId);
      return response.success(res, data, "Coach privacy fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch coach privacy");
    }
  },

  async update(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);

      const payload = await coachPrivacySchema.validate(req.body ?? {}, {
        abortEarly: false,
      });
      const data = await coachPrivacyService.update(
        userId,
        payload.useActivityData,
      );

      return response.success(res, data, "Coach privacy updated");
    } catch (error) {
      return response.error(res, error, "Failed to update coach privacy");
    }
  },
};
