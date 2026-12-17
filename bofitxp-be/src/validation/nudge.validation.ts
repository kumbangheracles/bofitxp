import * as yup from "yup";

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
