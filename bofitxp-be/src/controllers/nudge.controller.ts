import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import nudgeEngineService from "../services/nudgeEngine.service";
import response from "../utils/response";
import { nudgeEventSchema, nudgeIdParamsSchema, triggerNudgeSchema } from "../validation/nudge.validation";
import { NudgeCode } from "../constants/nudgeCatalog";

export default {
  async next(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const nudge = await nudgeEngineService.getNextInApp(userId, new Date());
      return response.success(res, nudge, "Nudge fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch nudge");
    }
  },

  async event(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const { id } = await nudgeIdParamsSchema.validate(req.params, { abortEarly: false });
      const payload = await nudgeEventSchema.validate(req.body ?? {}, { abortEarly: false });
      const nudge = await nudgeEngineService.recordEvent(
        userId,
        id,
        payload.event as
          | "shown"
          | "opened"
          | "dismissed"
          | "acted"
          | "reduced",
        payload.category,
      );
      return response.success(res, nudge, "Nudge event recorded");
    } catch (error) {
      return response.error(res, error, "Failed to record nudge event");
    }
  },

  async trigger(req: Request, res: Response) {
    try {
      const payload = await triggerNudgeSchema.validate(req.body ?? {}, { abortEarly: false });
      const result = await nudgeEngineService.forceCreateInApp(payload.userId, payload.code as NudgeCode);
      return response.success(res, result, "Nudge triggered");
    } catch (error) {
      return response.error(res, error, "Failed to trigger nudge");
    }
  },
};
