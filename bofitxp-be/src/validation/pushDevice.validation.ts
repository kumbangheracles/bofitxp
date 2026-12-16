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

export const testPushSchema = yup
  .object({
    userId: yup.string().trim().required(),
    title: yup.string().trim().required(),
    body: yup.string().trim().required(),
    channelId: yup
      .string()
      .trim()
      .oneOf(["streak", "quests", "summary", "coach"])
      .optional(),
    deepLink: yup.string().trim().optional(),
  })
  .noUnknown(true);
