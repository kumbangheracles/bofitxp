import * as Yup from "yup";
import { SubscriptionSource } from "../generated/prisma/enums";

const objectIdRegex = /^[a-f\d]{24}$/i;

const optionalDate = () =>
  Yup.date()
    .transform((value, originalValue) =>
      originalValue === "" || originalValue === null || originalValue === undefined
        ? undefined
        : value,
    )
    .typeError("date must be a valid date")
    .optional();

export const subscriptionCreateSchema = Yup.object({
  userId: Yup.string()
    .matches(objectIdRegex, "userId is not a valid ObjectId")
    .required("userId is required"),
  source: Yup.string()
    .oneOf(Object.values(SubscriptionSource), "source is not valid")
    .default(SubscriptionSource.ADMIN_GRANT),
  startsAt: optionalDate(),
  expiresAt: Yup.date()
    .transform((value, originalValue) =>
      originalValue === "" || originalValue === null || originalValue === undefined
        ? undefined
        : value,
    )
    .typeError("expiresAt must be a valid date")
    .required("expiresAt is required"),
});

export const subscriptionUpdateSchema = Yup.object({
  userId: Yup.string()
    .matches(objectIdRegex, "userId is not a valid ObjectId")
    .optional(),
  source: Yup.string()
    .oneOf(Object.values(SubscriptionSource), "source is not valid")
    .optional(),
  startsAt: optionalDate(),
  expiresAt: optionalDate(),
});

export const subscriptionParamsSchema = Yup.object({
  id: Yup.string()
    .matches(objectIdRegex, "id is not a valid ObjectId")
    .required("id is required"),
});
