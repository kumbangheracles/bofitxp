import { api, unwrap } from "@/libs/axios";
import { toPaginationMeta } from "@/types/http.type";
import type {
  CreateUserInput,
  User,
  UpdateUserPayload,
  PushTestPayload,
  TriggerNudgePayload,
} from "@/types/user.type";

export interface UserQueryParams {
  limit?: number;
  page?: number;
  search?: string;
  order_by?: string;
  role?: User["role"];
}

export class UserService {
  async getAll(params: UserQueryParams = {}) {
    const { limit = 10, page = 1, search = "", order_by, role } = params;

    const res = await api.get("/user", {
      params: { limit, page, search, order_by, role },
    });

    return {
      data: res.data.results as User[],
      pagination: toPaginationMeta(res.data.pagination),
    };
  }

  async createUser(payload: CreateUserInput) {
    const result = await api.post("/user", payload);
    return unwrap<User>(result);
  }

  async updateUser(id: string, payload: UpdateUserPayload) {
    const result = await api.patch(`/user/${id}`, payload);
    return unwrap<User>(result);
  }

  async deleteUser(id: string) {
    const result = await api.delete(`/user/${id}`);
    return unwrap<{ id: string }>(result);
  }

  async pushTest(payload: PushTestPayload) {
    const result = await api.post("/push/test", payload);
    return unwrap(result);
  }

  async triggerNudge(payload: TriggerNudgePayload) {
    const result = await api.post("/admin/nudges/trigger", payload);
    return unwrap(result);
  }

  async grantSubscription(id: string, days: number) {
    const result = await api.post(`/subs/admin/grant/${id}`, { days });
    return unwrap(result);
  }

  async revokeSubscription(id: string) {
    const result = await api.delete(`/subs/admin/revoke/${id}`);
    return unwrap(result);
  }
}

export const userService = new UserService();
