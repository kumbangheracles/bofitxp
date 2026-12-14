import * as yup from "yup";

export const registerPushDeviceSchema = yup
  .object({
    deviceId: yup.string().trim().required(),
    expoPushToken: yup.string().trim().required(),
    platform: yup.string().trim().oneOf(["ios", "android"]).required(),
    locale: yup.string().trim().max(20).optional(),
    timezone: yup.string().trim().max(64).optional(),
  })
  .noUnknown(true);

export const pushDeviceParamsSchema = yup.object({
  deviceId: yup.string().trim().required(),
});
