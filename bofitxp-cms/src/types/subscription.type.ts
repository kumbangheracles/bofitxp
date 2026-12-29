import type { User } from "./user.type";

export type SubscriptionSource = "ADMIN_GRANT" | "GOOGLE_PLAY" | "APP_STORE";

export type SubscriptionUser = Pick<
  User,
  "id" | "fullName" | "username" | "email" | "avatarUrl"
>;

export interface Subscription {
  id: string;
  userId: string;
  source: SubscriptionSource;
  startsAt: string;
  expiresAt: string;
  user?: SubscriptionUser | null;
}

export interface SubscriptionQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  source?: SubscriptionSource;
  status?: "active" | "expired";
}

export interface CreateSubscriptionInput {
  userId: string;
  source: SubscriptionSource;
  startsAt?: string;
  expiresAt: string;
}

export type UpdateSubscriptionPayload = Partial<CreateSubscriptionInput>;
