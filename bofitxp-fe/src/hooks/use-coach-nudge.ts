import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { usePathname } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addNotificationReceivedListener } from "@/helpers/pushNotifications";
import { useAuth } from "@/context/AuthContext";
import nudgeService, { Nudge, NudgeEvent } from "@/services/nudge.service";

const BLOCKED_PREFIXES = [
  "/private/ai-coach",
  "/private/workout/active",
  "/private/workout/session",
  "/public",
];

function isBlockedPath(pathname: string) {
  return BLOCKED_PREFIXES.some((p) => pathname.startsWith(p));
}

export function useCoachNudge() {
  const { isAuthenticated } = useAuth();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [sessionConsumed, setSessionConsumed] = useState(false);
  const [idleReady, setIdleReady] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownRef = useRef<string | null>(null);

  // 6s idle gate per screen
  useEffect(() => {
    setIdleReady(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdleReady(true), 6000);
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [pathname]);

  // re-arm on foreground; foreground push -> convert to in-app by refetching
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setIdleReady(false);
        if (idleTimer.current) clearTimeout(idleTimer.current);
        idleTimer.current = setTimeout(() => setIdleReady(true), 6000);
        void queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
      }
    });
    const notifSub = addNotificationReceivedListener(() => {
      void queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
    });
    return () => {
      sub.remove();
      notifSub.remove();
    };
  }, [queryClient]);

  const query = useQuery({
    queryKey: ["coach-nudge-next"],
    queryFn: () => nudgeService.next(),
    enabled:
      isAuthenticated &&
      !sessionConsumed &&
      idleReady &&
      !isBlockedPath(pathname),
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });

  const nudge: Nudge | null = query.data ?? null;

  const record = useCallback(
    async (event: NudgeEvent, id?: string) => {
      const nudgeId = id ?? nudge?.id;
      if (!nudgeId) return;
      await nudgeService.event(nudgeId, event).catch(() => {});
    },
    [nudge?.id],
  );

  // mark shown once per nudge
  useEffect(() => {
    if (
      nudge &&
      shownRef.current !== nudge.id &&
      !isBlockedPath(pathname) &&
      idleReady &&
      !sessionConsumed
    ) {
      shownRef.current = nudge.id;
      void record("shown", nudge.id);
    }
  }, [nudge, pathname, idleReady, sessionConsumed, record]);

  const dismiss = useCallback(async () => {
    await record("dismissed");
    setSessionConsumed(true);
    await queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
  }, [record, queryClient]);

  const open = useCallback(async () => {
    await record("opened");
    setSessionConsumed(true);
    await queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
  }, [record, queryClient]);

  const act = useCallback(async () => {
    await record("acted");
    setSessionConsumed(true);
    await queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
  }, [record, queryClient]);

  const visible =
    !!nudge && !sessionConsumed && idleReady && !isBlockedPath(pathname);

  return { nudge, visible, dismiss, open, act, refetch: query.refetch };
}
