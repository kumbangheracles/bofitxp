import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import pushDeviceService from "../services/pushDevice.service";
import {
  pushDeviceParamsSchema,
  registerPushDeviceSchema,
} from "../validation/pushDevice.validation";
import response from "../utils/response";

export default {
  async register(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);

      const payload = await registerPushDeviceSchema.validate(req.body ?? {}, {
        abortEarly: false,
      });
      const data = await pushDeviceService.register(userId, payload);

      return response.success(res, data, "Push device registered");
    } catch (error) {
      return response.error(res, error, "Failed to register push device");
    }
  },

  async unregister(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);

      const { deviceId } = await pushDeviceParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      await pushDeviceService.unregister(userId, deviceId);

      return response.success(res, null, "Push device unregistered");
    } catch (error) {
      return response.error(res, error, "Failed to unregister push device");
    }
  },
};
