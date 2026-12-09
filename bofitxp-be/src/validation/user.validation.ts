import * as yup from "yup";
import { Users } from "../generated/prisma/client";

export type TUpdateUser = Partial<
  Omit<Users, "password" | "activationCode" | "id">
> & {
  password?: string;
  currentPassword?: string;
  confirmPassword?: string;
};

export const GENDERS = ["pria", "wanita"] as const;
export const TARGET_FINALS = [
  "weight_loss",
  "muscle_gain",
  "maintain_fitness",
  "endurance",
] as const;

export interface UserDTO extends Users {}

export const updateUserSchema = yup.object<TUpdateUser>({
  fullName: yup.string().min(3).optional(),
  username: yup.string().min(3).max(30).optional(),
  email: yup.string().email().optional(),
  password: yup.string().min(8).optional(),
  currentPassword: yup.string().min(8).optional(),
  confirmPassword: yup.string().min(8).optional(),
  avatarUrl: yup.string().optional(),
  level: yup.number().integer().min(1).optional(),
  streak: yup.number().integer().min(0).optional(),
  xp: yup.number().integer().min(0).optional(),
});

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
  timezone: yup.string().optional(),
});
