import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import notificationPreferencesService, {
  NotificationPreferencesPatch,
} from "../services/notificationPreferences.service";
import { notificationPreferencesSchema } from "../validation/notificationPreferences.validation";
import response from "../utils/response";

export default {
  async get(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);

      const data = await notificationPreferencesService.get(userId);
      return response.success(res, data, "Notification preferences fetched");
    } catch (error) {
      return response.error(
        res,
        error,
        "Failed to fetch notification preferences",
      );
    }
  },

  async update(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);

      const payload = await notificationPreferencesSchema.validate(
        req.body ?? {},
        { abortEarly: false },
      );
      const data = await notificationPreferencesService.update(
        userId,
        payload as NotificationPreferencesPatch,
      );

      return response.success(res, data, "Notification preferences updated");
    } catch (error) {
      return response.error(
        res,
        error,
        "Failed to update notification preferences",
      );
    }
  },
};
