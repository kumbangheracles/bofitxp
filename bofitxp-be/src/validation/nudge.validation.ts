import * as yup from "yup";
import { NUDGE_CATALOG } from "../constants/nudgeCatalog";

export const nudgeEventSchema = yup
  .object({
    event: yup
      .string()
      .oneOf(["shown", "opened", "dismissed", "acted", "reduced"])
      .required(),
    category: yup
      .string()
      .oneOf(["streak", "quests", "summary", "coach", "workout"]),
  })
  .noUnknown(true);

export const nudgeIdParamsSchema = yup.object({
  id: yup.string().trim().required(),
});

export const triggerNudgeSchema = yup
  .object({
    userId: yup.string().trim().required(),
    code: yup
      .string()
      .oneOf(Object.keys(NUDGE_CATALOG) as string[])
      .default("STREAK_AT_RISK"),
  })
  .noUnknown(true);
