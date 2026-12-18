import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect, usePathname } from "expo-router";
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
const NUDGE_POLL_MS = 5000;

function isBlockedPath(pathname: string) {
  return BLOCKED_PREFIXES.some((p) => pathname.startsWith(p));
}

export function useCoachNudge() {
  const { isAuthenticated } = useAuth();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [consumedId, setConsumedId] = useState<string | null>(null);
  const [idleReadyState, setIdleReadyState] = useState(false);
  const [idlePath, setIdlePath] = useState<string | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shownRef = useRef<string | null>(null);

  const isBlocked = isBlockedPath(pathname);
  const idleReady = idleReadyState && idlePath === pathname;

  const query = useQuery({
    queryKey: ["coach-nudge-next"],
    queryFn: () => nudgeService.next(),
    enabled: isAuthenticated && !isBlocked,
    refetchOnWindowFocus: true,
    refetchInterval: isBlocked ? false : NUDGE_POLL_MS,
    staleTime: 0,
  });

  const nudge: Nudge | null = query.data ?? null;
  const sessionConsumed = !!nudge && consumedId === nudge.id;
  const readyToShow = !!nudge && (idleReady || !!nudge.forced);

  useEffect(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      setIdlePath(pathname);
      setIdleReadyState(true);
    }, 6000);
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [pathname]);

  useFocusEffect(
    useCallback(() => {
      setIdleReadyState(false);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        setIdlePath(pathname);
        setIdleReadyState(true);
      }, 6000);
      void queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
      return () => {
        if (idleTimer.current) clearTimeout(idleTimer.current);
      };
    }, [pathname, queryClient]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setIdleReadyState(false);
        if (idleTimer.current) clearTimeout(idleTimer.current);
        idleTimer.current = setTimeout(() => {
          setIdlePath(pathname);
          setIdleReadyState(true);
        }, 6000);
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
  }, [pathname, queryClient]);

  const record = useCallback(
    async (event: NudgeEvent, id?: string, category?: string) => {
      const nudgeId = id ?? nudge?.id;
      if (!nudgeId) return;
      await nudgeService.event(nudgeId, event, category).catch(() => {});
    },
    [nudge?.id],
  );

  useEffect(() => {
    if (
      nudge &&
      shownRef.current !== nudge.id &&
      !isBlocked &&
      readyToShow &&
      !sessionConsumed
    ) {
      shownRef.current = nudge.id;
      void record("shown", nudge.id);
    }
  }, [nudge, isBlocked, readyToShow, sessionConsumed, record]);

  const consume = useCallback(() => {
    if (nudge?.id) setConsumedId(nudge.id);
  }, [nudge]);

  const dismiss = useCallback(async () => {
    await record("dismissed");
    consume();
    await queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
  }, [consume, queryClient, record]);

  const open = useCallback(async () => {
    await record("opened");
    consume();
    await queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
  }, [consume, queryClient, record]);

  const act = useCallback(async () => {
    await record("acted");
    consume();
    await queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
  }, [consume, queryClient, record]);

  const reduce = useCallback(
    async (category?: string) => {
      await record("reduced", undefined, category ?? nudge?.category);
      consume();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] }),
        queryClient.invalidateQueries({
          queryKey: ["notification-preferences"],
        }),
      ]);
    },
    [consume, nudge?.category, queryClient, record],
  );

  const visible = !!nudge && !sessionConsumed && readyToShow && !isBlocked;

  return {
    nudge,
    visible,
    dismiss,
    open,
    act,
    reduce,
    refetch: query.refetch,
  };
}
