import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  LayoutChangeEvent,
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
  Extrapolation,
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
import AiCoachBubble, { COACH_FAB_SIZE } from "@/components/ai-coach-bubble";
import { RobotFace, Mood } from "@/components/robot-face";

const BUBBLE_SIZE = COACH_FAB_SIZE;
const CARD_W = 300;
const TOOLTIP_GAP = 12;
const EDGE_MARGIN = spacing.md;
const AUTO_COLLAPSE_MS = 6000;
const POSITION_KEY = "coach-widget-position";
const SPRING = { damping: 18, stiffness: 220, mass: 0.4 };
const POP_SPRING = { damping: 13, stiffness: 190, mass: 0.6 };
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
type Placement = "top" | "bottom";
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
  const cardWidth = Math.max(0, Math.min(CARD_W, width - EDGE_MARGIN * 2));

  const [collapsedId, setCollapsedId] = useState<string | null>(null);
  const [forceOpenId, setForceOpenId] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [side, setSide] = useState<Side>("right");
  const [placement, setPlacement] = useState<Placement>("top");
  const expandProgress = useSharedValue(0);
  const cardH = useSharedValue(0);
  const pulse = useSharedValue(0);
  const posX = useSharedValue(maxX);
  const posY = useSharedValue(defaultY);
  const dragStartX = useSharedValue(maxX);
  const dragStartY = useSharedValue(defaultY);
  const autoCollapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interactedRef = useRef(false);
  const positionLoadedRef = useRef(false);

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
    cardH.set(0);
  }, [cardH, nudgeId]);

  const syncPlacement = useCallback(
    (nextY: number, nextCardH: number) => {
      const nextPlacement: Placement =
        nextY < nextCardH + TOOLTIP_GAP + insets.top ? "bottom" : "top";
      setPlacement((current) => (current === nextPlacement ? current : nextPlacement));
    },
    [insets.top],
  );

  const collapseNudge = useCallback(() => {
    if (!nudgeId) return;
    setCollapsedId(nudgeId);
    setForceOpenId(null);
  }, [nudgeId]);

  const markInteracted = useCallback(() => {
    interactedRef.current = true;
    if (autoCollapseTimer.current) clearTimeout(autoCollapseTimer.current);
    autoCollapseTimer.current = null;
  }, []);

  const handleSnap = useCallback(
    (nextSide: Side, y: number) => {
      setSide(nextSide);
      syncPlacement(y, cardH.get());
      const payload: SavedPosition = { side: nextSide, y };
      void AsyncStorage.setItem(POSITION_KEY, JSON.stringify(payload)).catch(
        () => undefined,
      );
    },
    [cardH, syncPlacement],
  );

  const collapseFromGesture = useCallback(() => {
    collapseNudge();
  }, [collapseNudge]);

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
      dragStartX.set(posX.get());
      dragStartY.set(posY.get());
      runOnJS(collapseFromGesture)();
    })
    .onUpdate((event) => {
      posX.set(clamp(dragStartX.get() + event.translationX, minX, maxX));
      posY.set(clamp(dragStartY.get() + event.translationY, minY, maxY));
    })
    .onEnd(() => {
      const nextSide: Side =
        posX.get() + BUBBLE_SIZE / 2 < width / 2 ? "left" : "right";
      const targetX = nextSide === "left" ? minX : maxX;
      const targetY = clamp(posY.get(), minY, maxY);
      posX.set(withSpring(targetX, SPRING));
      posY.set(withSpring(targetY, SPRING));
      dragStartX.set(targetX);
      dragStartY.set(targetY);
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
        posX.set(parsed.side === "left" ? minX : maxX);
        posY.set(clamp(Number(parsed.y) || defaultY, minY, maxY));
        syncPlacement(posY.get(), cardH.get());
      })
      .catch(() => undefined);
  }, [cardH, defaultY, height, maxX, maxY, minX, minY, posX, posY, syncPlacement, width]);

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

  const runExpandAnimation = useCallback(
    (nextExpanded: boolean) => {
      cancelAnimation(expandProgress);
      if (reduceMotion) {
        expandProgress.set(nextExpanded ? 1 : 0);
        return;
      }
      expandProgress.set(
        nextExpanded
          ? withSpring(1, POP_SPRING)
          : withTiming(0, { duration: 140 }),
      );
    },
    [expandProgress, reduceMotion],
  );

  useEffect(() => {
    if (cardH.get() === 0) {
      cancelAnimation(expandProgress);
      expandProgress.set(0);
      return;
    }
    runExpandAnimation(expanded);
    return () => cancelAnimation(expandProgress);
  }, [cardH, expandProgress, expanded, runExpandAnimation]);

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
  const cardStyle = useAnimatedStyle(() => {
    const originX =
      (side === "right" ? 1 : -1) * (cardWidth / 2 - BUBBLE_SIZE / 2);
    const oy =
      placement === "top" ? cardH.value / 2 : -cardH.value / 2;
    const progress = expandProgress.value;
    const measured = cardH.value > 0;

    return {
      opacity: measured
        ? interpolate(progress, [0, 0.5], [0, 1], Extrapolation.CLAMP)
        : 0,
      transform: [
        { translateX: originX },
        { translateY: oy },
        { scale: interpolate(progress, [0, 1], [0.3, 1], Extrapolation.CLAMP) },
        { translateX: -originX },
        { translateY: -oy },
      ],
    };
  });
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.4, 1]),
  }));

  const handleCardLayout = (event: LayoutChangeEvent) => {
    const nextH = event.nativeEvent.layout.height;
    if (nextH <= 0) return;
    const firstMeasure = cardH.get() === 0;
    cardH.set(nextH);
    if (firstMeasure) runExpandAnimation(expanded);
    syncPlacement(posY.get(), nextH);
  };

  const allowed = isAllowed(pathname);
  const bubbleEnabled = prefs?.bubbleEnabled !== false;
  if (!allowed || (!bubbleEnabled && !nudge?.forced) || keyboardVisible) return null;

  const mood: Mood = nudge
    ? ((nudge.mood as Mood | undefined) ?? MOOD_BY_CODE[nudge.code] ?? "idle")
    : "idle";
  const title = nudge
    ? interpolateTemplate(t(`nudges.${nudge.code}.title`), nudge.params ?? {})
    : "";
  const body = nudge
    ? interpolateTemplate(t(`nudges.${nudge.code}.body`), nudge.params ?? {})
    : "";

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

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <Animated.View style={[styles.anchor, anchorStyle]}>
        {visible && nudge ? (
          <Animated.View
            pointerEvents={expanded ? "auto" : "none"}
            accessibilityElementsHidden={!expanded}
            importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
            style={[
              styles.cardWrap,
              side === "left" ? styles.cardLeft : styles.cardRight,
              placement === "bottom" ? styles.cardBelow : styles.cardAbove,
              { width: cardWidth },
              cardStyle,
            ]}
            onLayout={handleCardLayout}
            onTouchStart={markInteracted}
          >
            <AiCoachBubble
              side={side}
              placement={placement}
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
    },
    cardAbove: {
      bottom: BUBBLE_SIZE + TOOLTIP_GAP,
    },
    cardBelow: {
      top: BUBBLE_SIZE + TOOLTIP_GAP,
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
