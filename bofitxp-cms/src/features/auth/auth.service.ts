import { api, unwrap } from "@/libs/axios";
import type {
  ActivationInput,
  LoginInput,
  RegisterInput,
  User,
} from "@/types/user.type";

export const isAdminRole = (role?: string) => role?.toLowerCase() === "admin";

export class AuthService {
  async register(payload: RegisterInput) {
    const result = await api.post("/auth/register", payload);
    return unwrap<User>(result);
  }

  // Backend mengembalikan JWT string di `data`
  async login(payload: LoginInput) {
    const result = await api.post("/auth/login", payload);
    return unwrap<string>(result);
  }

  async activationCode(payload: ActivationInput) {
    const result = await api.post("/auth/activation", payload);
    return unwrap<User>(result);
  }

  async resendActivationCode(email: User["email"]) {
    const result = await api.post("/auth/resend-activation", { email });
    return unwrap<null>(result);
  }

  // `token` opsional: dipakai saat login, sebelum sesi tersimpan di react-auth-kit.
  // Setelah itu token dipasang otomatis oleh interceptor.
  async me(token?: string) {
    const result = await api.get("/auth/me", {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return unwrap<User>(result);
  }
}

export const authService = new AuthService();
