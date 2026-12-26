import * as yup from "yup";

export const createFaqSchema = yup.object({
  question: yup.string().trim().required("Pertanyaan wajib diisi"),
  answer: yup.string().trim().required("Jawaban wajib diisi"),
  status: yup.boolean().default(false),
});

export const updateFaqSchema = createFaqSchema.partial();

export type FaqFormValues = yup.InferType<typeof createFaqSchema>;
