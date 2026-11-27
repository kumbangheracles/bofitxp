import { useLayoutEffect, useRef } from "react";
import AuthKitProvider from "react-auth-kit";
import createStore from "react-auth-kit/store/createAuthStore";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import useSignOut from "react-auth-kit/hooks/useSignOut";
import { api } from "@/libs/axios";

// Session lives in react-auth-kit's cookie store (not localStorage)
const isHttps = window.location.protocol === "https:";
const store = createStore("cookie", {
  authName: "_auth",
  cookieSecure: isHttps,
  cookieSameSite: "lax", // jangan "none" kalau belum https
  // cookieDomain sengaja dihapus: biarkan browser memakai host saat ini
});
// Wires react-auth-kit's token into the shared axios instance
function AxiosAuth({ children }: { children: React.ReactNode }) {
  const authHeader = useAuthHeader(); // "Bearer <token>" | undefined
  const signOut = useSignOut();
  const headerRef = useRef(authHeader);
  headerRef.current = authHeader;
  const signOutRef = useRef(signOut);
  signOutRef.current = signOut;

  // Layout effect: runs before any child's query fires
  useLayoutEffect(() => {
    const req = api.interceptors.request.use((config) => {
      if (headerRef.current && !config.headers.Authorization)
        config.headers.Authorization = headerRef.current;
      return config;
    });
    const res = api.interceptors.response.use(
      (r) => r,
      (error) => {
        // Expired/invalid token -> drop the session; guards redirect to /login
        if (error.response?.status === 401 && headerRef.current)
          signOutRef.current();
        return Promise.reject(error);
      },
    );
    return () => {
      api.interceptors.request.eject(req);
      api.interceptors.response.eject(res);
    };
  }, []);

  return <>{children}</>;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <AuthKitProvider store={store}>
      <AxiosAuth>{children}</AxiosAuth>
    </AuthKitProvider>
  );
}
