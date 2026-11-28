import * as yup from "yup";

// sesuaikan dengan enum di schema.prisma
export const GENDERS = ["pria", "wanita"] as const;
export const TARGET_FINALS = [
  "maintain_fitness",
  // ...isi sisanya sesuai enum TargetFinal lu
] as const;

export const createUserSchema = yup.object({
  fullName: yup.string().min(3).required(),
  username: yup.string().min(3).max(30).required(),
  email: yup.string().email().required(),
  password: yup.string().min(8).required(),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("password")], "Password tidak sama")
    .required(),
  gender: yup.string().oneOf(GENDERS).required(),
  age: yup.number().integer().min(10).max(100).required(),
  body_weight: yup.number().positive().required(),
  body_height: yup.number().integer().positive().required(),
  target_final: yup.string().oneOf(TARGET_FINALS).default("maintain_fitness"),
  avatarUrl: yup.string().url().optional(),
});

export type CreateUserInput = yup.InferType<typeof createUserSchema>;

// buat edit: password dibuang, semua field jadi optional
export const updateUserSchema = createUserSchema
  .omit(["password", "confirmPassword"])
  .partial();

export type UpdateUserInput = yup.InferType<typeof updateUserSchema>;
