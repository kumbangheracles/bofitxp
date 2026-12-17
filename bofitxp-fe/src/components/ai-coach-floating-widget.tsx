import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Keyboard, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { router, usePathname } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useCoachNudge } from "@/hooks/use-coach-nudge";
import { useNotificationPreferences } from "@/hooks/use-notification-preferences";
import { AppTheme, spacing } from "@/constants/theme";
import AiCoachBubble from "@/components/ai-coach-bubble";
import { RobotFace, Mood } from "@/components/robot-face";

const BUBBLE_SIZE = 56;
const AUTO_COLLAPSE_MS = 6000;
const ALLOWED = [
  "/private/home",
  "/private/quests",
  "/private/exercise",
  "/private/account",
  "/private/(tabs)",
];
const BLOCKED = [
  "/private/workout/active",
  "/private/workout/session",
  "/private/workout/summary",
  "/private/ai-coach",
  "/public",
];
const MOOD_BY_CODE: Record<string, Mood> = {
  STREAK_AT_RISK: "worried",
  STREAK_MILESTONE_NEAR: "excited",
  QUEST_PENDING: "excited",
  INACTIVE_N_DAYS: "sleepy",
  COMEBACK: "sleepy",
  NEW_PR_CELEBRATE: "cheer",
  WEEKLY_SUMMARY_READY: "happy",
  VOLUME_DROP: "worried",
  streak_almost: "excited",
  streak_at_risk: "worried",
  comeback: "sleepy",
  quest_almost: "excited",
  level_close: "happy",
  workout_done: "cheer",
};

function isAllowed(pathname: string) {
  if (BLOCKED.some((p) => pathname.startsWith(p))) return false;
  if (pathname.includes("/private/(tabs)")) return true;
  return ALLOWED.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

function interpolateTemplate(
  template: string,
  params: Record<string, string | number>,
) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    String(params[key] ?? ""),
  );
}

export default function AiCoachFloatingWidget() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const pathname = usePathname();
  const { data: prefs } = useNotificationPreferences();
  const { nudge, visible, dismiss, act } = useCoachNudge();

  const [collapsedId, setCollapsedId] = useState<string | null>(null);
  const [forceOpenId, setForceOpenId] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const expandProgress = useSharedValue(0);
  const pulse = useSharedValue(0);
  const autoCollapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interactedRef = useRef(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) setReduceMotion(value);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const nudgeId = nudge?.id ?? null;
  const nudgeCode = nudge?.code ?? null;
  const expanded =
    visible &&
    !!nudge &&
    !keyboardVisible &&
    (forceOpenId === nudgeId ||
      (collapsedId !== nudgeId && forceOpenId !== nudgeId));
  const hasAttention = visible && !!nudge && !expanded;

  useEffect(() => {
    if (reduceMotion || !hasAttention) {
      cancelAnimation(pulse);
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900 }),
        withTiming(0, { duration: 900 }),
      ),
      -1,
    );
    return () => cancelAnimation(pulse);
  }, [hasAttention, pulse, reduceMotion]);

  useEffect(() => {
    expandProgress.value = withTiming(expanded ? 1 : 0, {
      duration: reduceMotion ? 0 : 180,
    });
  }, [expandProgress, expanded, reduceMotion]);

  const markInteracted = useCallback(() => {
    interactedRef.current = true;
    if (autoCollapseTimer.current) clearTimeout(autoCollapseTimer.current);
    autoCollapseTimer.current = null;
  }, []);

  useEffect(() => {
    if (!visible || !nudgeId || keyboardVisible) return;

    interactedRef.current = false;
    autoCollapseTimer.current = setTimeout(() => {
      if (!interactedRef.current) setCollapsedId(nudgeId);
    }, AUTO_COLLAPSE_MS);

    return () => {
      if (autoCollapseTimer.current) clearTimeout(autoCollapseTimer.current);
      autoCollapseTimer.current = null;
    };
  }, [keyboardVisible, nudgeCode, nudgeId, visible]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: expandProgress.value,
    transform: [
      {
        translateY: interpolate(
          expandProgress.value,
          [0, 1],
          [8, 0],
        ),
      },
    ],
  }));
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.4, 1]),
  }));

  const allowed = isAllowed(pathname);
  const bubbleEnabled = prefs?.bubbleEnabled !== false;
  if (!allowed || !bubbleEnabled || keyboardVisible) return null;

  const mood: Mood = nudge ? (MOOD_BY_CODE[nudge.code] as Mood) ?? "idle" : "idle";
  const title = nudge
    ? interpolateTemplate(t(`nudges.${nudge.code}.title`), nudge.params ?? {})
    : "";
  const body = nudge
    ? interpolateTemplate(t(`nudges.${nudge.code}.body`), nudge.params ?? {})
    : "";

  const collapseNudge = () => {
    if (!nudgeId) return;
    setCollapsedId(nudgeId);
    setForceOpenId(null);
  };

  const onFabPress = () => {
    markInteracted();
    if (visible && nudge && nudgeId) {
      if (expanded) {
        collapseNudge();
      } else {
        setCollapsedId(null);
        setForceOpenId(nudgeId);
      }
    } else {
      router.push("/private/ai-coach" as never);
    }
  };

  const handleOpen = async () => {
    markInteracted();
    const deepLink = nudge?.deepLink;
    if (nudge) await act();
    collapseNudge();
    if (deepLink) router.push(deepLink as never);
  };
  const handleDismiss = async () => {
    markInteracted();
    collapseNudge();
    await dismiss();
  };
  const handleReduce = async () => {
    markInteracted();
    collapseNudge();
    await dismiss();
  };

  return (
    <View pointerEvents="box-none" style={styles.root}>
      {expanded && visible && nudge ? (
        <Animated.View
          style={[styles.cardWrap, cardStyle]}
          onTouchStart={markInteracted}
        >
          <AiCoachBubble
            title={title}
            body={body}
            ctaLabel={t("nudges.cta.open")}
            laterLabel={t("nudges.cta.later")}
            reduceLabel={t("nudges.cta.reduce")}
            onOpen={handleOpen}
            onDismiss={handleDismiss}
            onReduce={handleReduce}
          />
        </Animated.View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("nav.aiCoach")}
        onPress={onFabPress}
        style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.85 : 1 }]}
      >
        <View style={styles.fabInner}>
          {hasAttention ? (
            <Animated.View style={[styles.pulseDot, pulseStyle]} />
          ) : null}
          <RobotFace
            mood={mood}
            size={34}
            color={theme.onPrimary}
            bg={theme.primary}
            accessibilityLabel={t(`robotFace.mood.${mood}`)}
          />
        </View>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: {
      position: "absolute",
      right: spacing.md,
      bottom: 100,
      alignItems: "flex-end",
      zIndex: 999,
    },
    cardWrap: { marginBottom: spacing.sm },
    fab: {
      width: BUBBLE_SIZE,
      height: BUBBLE_SIZE,
      borderRadius: BUBBLE_SIZE / 2,
    },
    fabInner: {
      width: BUBBLE_SIZE,
      height: BUBBLE_SIZE,
      borderRadius: BUBBLE_SIZE / 2,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    pulseDot: {
      position: "absolute",
      top: 6,
      right: 6,
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: theme.primaryLabel,
    },
  });
