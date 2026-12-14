import { useEffect } from "react";
import { AppState } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { AuthService } from "@/services/auth.service";

const HEARTBEAT_INTERVAL_MS = 60_000;
const authService = new AuthService();

export function useHeartbeat() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;
    const ping = () => {
      if (!active) {
        return;
      }
      void authService.heartbeat().catch(() => {});
    };

    ping();
    const interval = setInterval(ping, HEARTBEAT_INTERVAL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        ping();
      }
    });

    return () => {
      active = false;
      clearInterval(interval);
      subscription.remove();
    };
  }, [isAuthenticated]);
}
