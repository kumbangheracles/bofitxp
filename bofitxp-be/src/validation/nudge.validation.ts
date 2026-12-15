import * as yup from "yup";

export const nudgeEventSchema = yup
  .object({
    event: yup.string().oneOf(["shown", "opened", "dismissed", "acted"]).required(),
  })
  .noUnknown(true);

export const nudgeIdParamsSchema = yup.object({
  id: yup.string().trim().required(),
});
