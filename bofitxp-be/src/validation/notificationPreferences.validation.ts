import * as yup from "yup";

export const notificationPreferencesSchema = yup
  .object({
    pushEnabled: yup.boolean(),
    pushStreak: yup.boolean(),
    pushQuests: yup.boolean(),
    pushSummary: yup.boolean(),
    pushCoach: yup.boolean(),
    bubbleEnabled: yup.boolean(),
    mutedCoachCategories: yup
      .array()
      .of(yup.string().oneOf(["streak", "quests", "summary", "coach", "workout"])),
  })
  .noUnknown(true)
  .test(
    "at-least-one",
    "At least one preference is required",
    (value) => Object.keys(value ?? {}).length > 0,
  );
