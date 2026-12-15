import { useHeartbeat } from "@/hooks/use-heartbeat";
import { usePushRegistration } from "@/hooks/use-push-registration";
import { useNotificationDeepLink } from "@/hooks/use-notification-deeplink";

export function AppRuntime() {
  useHeartbeat();
  usePushRegistration();
  useNotificationDeepLink();

  return null;
}
