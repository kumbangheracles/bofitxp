import * as Yup from "yup";
import { Faq_table } from "../generated/prisma/client";

export interface FaqDTO extends Faq_table {}

export const faqValidateSchema = Yup.object({
  question: Yup.string().trim().required("question is required"),
  answer: Yup.string().trim().required("answer is required"),
  status: Yup.boolean().default(false),
});

export const faqUpdateValidateSchema = faqValidateSchema.partial();

export const faqParamsSchema = Yup.object({
  id: Yup.string().required("id is required"),
});

export const faqStatusSchema = Yup.object({
  status: Yup.boolean().required("status is required"),
});
