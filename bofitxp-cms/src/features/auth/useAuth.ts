import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import useIsAuthenticated from "react-auth-kit/hooks/useIsAuthenticated";
import useSignIn from "react-auth-kit/hooks/useSignIn";
import useSignOut from "react-auth-kit/hooks/useSignOut";
import type {
  ActivationInput,
  LoginInput,
  RegisterInput,
  User,
} from "@/types/user.type";
import { authService, isAdminRole } from "./auth.service";
import { getDeviceInfo } from "@/helpers/deviceInfo";

export function useAuth() {
  const user = useAuthUser<User>();
  const isAuthenticated = useIsAuthenticated();
  const signOut = useSignOut();
  const navigate = useNavigate();

  const logout = () => {
    signOut();
    navigate("/login", { replace: true });
  };

  return { user, isAuthenticated, isAdmin: isAdminRole(user?.role), logout };
}

export function useLogin() {
  const signIn = useSignIn<User>();

  return useMutation({
    mutationFn: async (payload: LoginInput) => {
      const token = await authService.login({
        ...payload,
        deviceInfo: getDeviceInfo(),
      });
      const profile = await authService.me(token);

      console.log("TOKEN:", typeof token, token);
      // Hanya admin yang boleh masuk CMS, selain itu sesi tidak disimpan
      if (!isAdminRole(profile.role)) {
        throw new Error("Only admin accounts can sign in to the CMS.");
      }

      console.log("Profile: ", profile);

      const ok = signIn({
        auth: { token, type: "Bearer" },
        userState: profile,
      });
      if (!ok) throw new Error("Failed to start session.");

      return profile;
    },
  });
}

export const useRegister = () =>
  useMutation({
    mutationFn: (payload: RegisterInput) => authService.register(payload),
  });

export const useActivate = () =>
  useMutation({
    mutationFn: (payload: ActivationInput) =>
      authService.activationCode(payload),
  });

export const useResendActivation = () =>
  useMutation({
    mutationFn: (email: string) => authService.resendActivationCode(email),
  });
