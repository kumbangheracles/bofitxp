import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Animated, {
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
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
const EDGE_MARGIN = spacing.md;
const AUTO_COLLAPSE_MS = 6000;
const POSITION_KEY = "coach-widget-position";
const SPRING = { damping: 18, stiffness: 220, mass: 0.4 };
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

type Side = "left" | "right";
type SavedPosition = { side: Side; y: number };

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function clamp(value: number, min: number, max: number) {
  "worklet";
  return Math.min(max, Math.max(min, value));
}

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
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { data: prefs } = useNotificationPreferences();
  const { nudge, visible, dismiss, act, reduce } = useCoachNudge();

  const minX = EDGE_MARGIN;
  const maxX = Math.max(minX, width - EDGE_MARGIN - BUBBLE_SIZE);
  const minY = insets.top + EDGE_MARGIN;
  const maxY = Math.max(
    minY,
    height - insets.bottom - BUBBLE_SIZE - EDGE_MARGIN,
  );
  const defaultY = clamp(
    height - insets.bottom - 100 - BUBBLE_SIZE,
    minY,
    maxY,
  );

  const [collapsedId, setCollapsedId] = useState<string | null>(null);
  const [forceOpenId, setForceOpenId] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [side, setSide] = useState<Side>("right");
  const expandProgress = useSharedValue(0);
  const pulse = useSharedValue(0);
  const posX = useSharedValue(maxX);
  const posY = useSharedValue(defaultY);
  const dragStartX = useSharedValue(maxX);
  const dragStartY = useSharedValue(defaultY);
  const autoCollapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interactedRef = useRef(false);
  const positionLoadedRef = useRef(false);

  const handleSnap = useCallback((nextSide: Side, y: number) => {
    setSide(nextSide);
    const payload: SavedPosition = { side: nextSide, y };
    void AsyncStorage.setItem(POSITION_KEY, JSON.stringify(payload)).catch(
      () => undefined,
    );
  }, []);

  const windX = useSharedValue(0);
  const windY = useSharedValue(0);
  const prevX = useSharedValue(0);
  const prevY = useSharedValue(0);

  useFrameCallback(({ timeSincePreviousFrame: dt }) => {
    const x = posX.value;
    const y = posY.value;
    if (dt) {
      const k = Math.min(1, dt / 100); // penghalus
      windX.value += (((x - prevX.value) / dt) * 1000 - windX.value) * k;
      windY.value += (((y - prevY.value) / dt) * 1000 - windY.value) * k;
    }
    prevX.value = x;
    prevY.value = y;
  });

  const wind = useMemo(() => ({ x: windX, y: windY }), [windX, windY]);

  const panGesture = Gesture.Pan()
    .minDistance(8)
    .onBegin(() => {
      cancelAnimation(posX);
      cancelAnimation(posY);
      dragStartX.value = posX.value;
      dragStartY.value = posY.value;
    })
    .onUpdate((event) => {
      posX.value = clamp(dragStartX.value + event.translationX, minX, maxX);
      posY.value = clamp(dragStartY.value + event.translationY, minY, maxY);
    })
    .onEnd(() => {
      const nextSide: Side =
        posX.value + BUBBLE_SIZE / 2 < width / 2 ? "left" : "right";
      const targetX = nextSide === "left" ? minX : maxX;
      const targetY = clamp(posY.value, minY, maxY);
      posX.value = withSpring(targetX, SPRING);
      posY.value = withSpring(targetY, SPRING);
      dragStartX.value = targetX;
      dragStartY.value = targetY;
      runOnJS(handleSnap)(nextSide, targetY);
    });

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

  useEffect(() => {
    if (positionLoadedRef.current || !width || !height) return;
    positionLoadedRef.current = true;

    void AsyncStorage.getItem(POSITION_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as SavedPosition;
        if (parsed.side !== "left" && parsed.side !== "right") return;
        setSide(parsed.side);
        posX.value = parsed.side === "left" ? minX : maxX;
        posY.value = clamp(Number(parsed.y) || defaultY, minY, maxY);
      })
      .catch(() => undefined);
  }, [defaultY, height, maxX, maxY, minX, minY, posX, posY, width]);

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

  const anchorStyle = useAnimatedStyle(() => ({
    left: posX.value,
    top: posY.value,
  }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: expandProgress.value,
    transform: [
      {
        translateY: interpolate(expandProgress.value, [0, 1], [8, 0]),
      },
    ],
  }));
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.4, 1]),
  }));

  const allowed = isAllowed(pathname);
  const bubbleEnabled = prefs?.bubbleEnabled !== false;
  if (!allowed || !bubbleEnabled || keyboardVisible) return null;

  const mood: Mood = nudge
    ? ((nudge.mood as Mood | undefined) ?? MOOD_BY_CODE[nudge.code] ?? "idle")
    : "idle";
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
    await reduce(nudge?.category);
  };

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <Animated.View style={[styles.anchor, anchorStyle]}>
        {expanded && visible && nudge ? (
          <Animated.View
            style={[
              styles.cardWrap,
              side === "left" ? styles.cardLeft : styles.cardRight,
              cardStyle,
            ]}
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

        <GestureDetector gesture={panGesture}>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t("nav.aiCoach")}
            onPress={onFabPress}
            style={styles.fab}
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
                wind={wind}
                accessibilityLabel={t(`robotFace.mood.${mood}`)}
              />
            </View>
          </AnimatedPressable>
        </GestureDetector>
      </Animated.View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: {
      ...StyleSheet.absoluteFill,
      zIndex: 999,
    },
    anchor: {
      position: "absolute",
      width: BUBBLE_SIZE,
      height: BUBBLE_SIZE,
      zIndex: 999,
    },
    cardWrap: {
      position: "absolute",
      bottom: BUBBLE_SIZE + spacing.sm,
      width: 300,
    },
    cardLeft: { left: 0 },
    cardRight: { right: 0 },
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
