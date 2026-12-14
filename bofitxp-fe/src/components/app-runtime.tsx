import { useHeartbeat } from "@/hooks/use-heartbeat";
import { usePushRegistration } from "@/hooks/use-push-registration";

export function AppRuntime() {
  useHeartbeat();
  usePushRegistration();

  return null;
}
