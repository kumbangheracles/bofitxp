import { api, unwrap } from "@/libs/axios";
import type { User } from "@/types/user.type";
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

    const result = await api.get("/user", {
      params: { limit, page, search, order_by, role },
    });

    return unwrap<User[]>(result);
  }

  async createUser(payload: User) {
    const result = await api.post("/user", payload);

    console.log("Result create user: ", result.data);
    return result;
  }
}

export const userService = new UserService();
