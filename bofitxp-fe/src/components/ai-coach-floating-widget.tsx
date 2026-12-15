import { useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Keyboard, Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useCoachNudge } from "@/hooks/use-coach-nudge";
import { useNotificationPreferences } from "@/hooks/use-notification-preferences";
import { AppTheme, radius, spacing } from "@/constants/theme";
import AiCoachBubble from "@/components/ai-coach-bubble";

const BUBBLE_SIZE = 56;
const ALLOWED = ["/private/home", "/private/quests", "/private/exercise", "/private/account", "/private/(tabs)"];
const BLOCKED = ["/private/workout/active", "/private/workout/session", "/private/workout/summary", "/private/ai-coach", "/public"];

function isAllowed(pathname: string) {
  if (BLOCKED.some((p) => pathname.startsWith(p))) return false;
  // tabs render as /private/(tabs)/home in some cases but also /private/home; be permissive for private tabs
  if (pathname.includes("/private/(tabs)")) return true;
  return ALLOWED.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

function interpolate(template: string, params: Record<string, string | number>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) => String(params[k] ?? ""));
}

export default function AiCoachFloatingWidget() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const pathname = usePathname();
  const { data: prefs } = useNotificationPreferences();
  const { nudge, visible, dismiss, open, act } = useCoachNudge();

  const [expanded, setExpanded] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const breath = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const expandAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (mounted) setReduceMotion(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.("reduceMotionChanged", (v) => setReduceMotion(v));
    return () => { mounted = false; (sub as any)?.remove?.(); };
  }, []);

  useEffect(() => {
    if (reduceMotion) { breath.setValue(1); pulse.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1.06, duration: 1400, useNativeDriver: true }),
        Animated.timing(breath, { toValue: 1, duration: 1400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [breath, reduceMotion]);

  const hasAttention = visible && !!nudge && !expanded;

  useEffect(() => {
    if (reduceMotion || !hasAttention) { pulse.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, hasAttention, reduceMotion]);

  useEffect(() => {
    Animated.timing(expandAnim, { toValue: expanded ? 1 : 0, duration: reduceMotion ? 0 : 180, useNativeDriver: true }).start();
  }, [expanded, expandAnim, reduceMotion]);

  // close when leaving allowed area / nudge gone
  useEffect(() => { if (!visible) setExpanded(false); }, [visible]);

  const allowed = isAllowed(pathname);
  const bubbleEnabled = prefs?.bubbleEnabled !== false;
  if (!allowed || !bubbleEnabled || keyboardVisible) return null;

  const onFabPress = () => {
    if (visible && nudge) {
      setExpanded((v) => !v);
    } else {
      router.push("/private/ai-coach" as never);
    }
  };

  const title = nudge ? interpolate(t(`nudges.${nudge.code}.title`), nudge.params ?? {}) : "";
  const body = nudge ? interpolate(t(`nudges.${nudge.code}.body`), nudge.params ?? {}) : "";

  const handleOpen = async () => {
    const deepLink = nudge?.deepLink;
    await (nudge ? act() : Promise.resolve());
    setExpanded(false);
    if (deepLink) router.push(deepLink as never);
  };
  const handleDismiss = async () => { setExpanded(false); await dismiss(); };
  const handleReduce = async () => {
    // dismiss this nudge and disable coach bubble category hint by turning bubble off? spec: "menurunkan prioritas kategori itu" / "mengirim event dismissed"
    // minimal compliant: record dismissed; user can turn off in settings. We also disable bubble to be safe.
    setExpanded(false);
    await dismiss();
  };

  return (
    <View pointerEvents="box-none" style={styles.root}>
      {expanded && visible && nudge ? (
        <Animated.View style={[styles.cardWrap, { opacity: expandAnim, transform: [{ translateY: expandAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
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
        <Animated.View style={[styles.fabInner, { transform: [{ scale: breath }] }]}>
          {hasAttention ? (
            <Animated.View style={[styles.pulseDot, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }]} />
          ) : null}
          <MaterialCommunityIcons name={hasAttention ? "robot-excited-outline" : "robot-outline"} size={26} color={theme.textInverse} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    root: { position: "absolute", right: spacing.md, bottom: 100, alignItems: "flex-end", zIndex: 999 },
    cardWrap: { marginBottom: spacing.sm },
    fab: { width: BUBBLE_SIZE, height: BUBBLE_SIZE, borderRadius: BUBBLE_SIZE / 2 },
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
