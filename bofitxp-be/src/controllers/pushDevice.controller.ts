import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import pushDeviceService from "../services/pushDevice.service";
import pushSenderService from "../services/pushSender.service";
import {
  pushDeviceParamsSchema,
  registerPushDeviceSchema,
  testPushSchema,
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

  async testSend(req: Request, res: Response) {
    try {
      const payload = await testPushSchema.validate(req.body ?? {}, {
        abortEarly: false,
      });

      const devices = await pushDeviceService.listActive(payload.userId);
      const result = await pushSenderService.sendToDevices(devices, {
        title: payload.title,
        body: payload.body,
        channelId: payload.channelId,
        data: payload.deepLink ? { deepLink: payload.deepLink } : undefined,
      });

      return response.success(
        res,
        { ...result, devices: devices.length },
        "Push test sent",
      );
    } catch (error) {
      return response.error(res, error, "Failed to send push test");
    }
  },
};
