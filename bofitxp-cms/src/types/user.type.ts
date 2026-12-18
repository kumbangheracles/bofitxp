export enum ROLE {
  ADMIN = "ADMIN",
  MEMBER = "MEMBER",
}

export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  activationCode: string | null;
  otpConfirmationCode: string | null;
  isVerified: boolean;
  level: number;
  streak: number;
  avatarUrl: string | null;
  xp: number;
  gender: string;
  age: number;
  body_weight: number;
  body_height: number;
  body_mass_index: number;
  role: string;
  target_final: string;
  expireAt: string | null;
  otpConfirmationExpireAt: string | null;
  aiQuestGenerateCount: number;
  aiQuestGenerateLastDate: string | null;
  deviceInfo?: TDeviceInfo | null;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
  deviceInfo: TDeviceInfo;
}

export interface RegisterInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export interface ActivationInput {
  email: string;
  activationCode: string;
}

export interface TDeviceInfo {
  deviceId: string;
  deviceName?: string;
  deviceBrand?: string;
  deviceModel?: string;
  deviceType?: string;
  deviceOS?: string;
  deviceOSVersion?: string;
  appVersion?: string;
  buildNumber?: string;
}

export interface CreateUserInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  gender: "pria" | "wanita";
  age: number;
  body_weight: number;
  body_height: number;
  target_final: string;
  role?: ROLE;
  avatarUrl?: string;
}

export interface UpdateUserPayload {
  fullName?: string;
  username?: string;
  email?: string;
  password?: string;
  gender?: "pria" | "wanita";
  age?: number;
  body_weight?: number;
  body_height?: number;
  target_final?: string;
  role?: ROLE;
  isVerified?: boolean;
}

export interface PushTestPayload {
  userId: string;
  title: string;
  body: string;
  channelId: "streak" | "quests" | "summary" | "coach";
  deepLink: string;
}

export interface TriggerNudgePayload {
  userId: string;
  code: string;
}
