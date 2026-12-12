import * as yup from "yup";

export const coachPrivacySchema = yup.object({
  useActivityData: yup.boolean().required(),
});
