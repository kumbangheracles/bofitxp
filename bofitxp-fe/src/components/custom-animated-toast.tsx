import React, { useEffect } from "react";
import { StyleSheet, View, ViewStyle, TextStyle } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInUp,
  FadeOutUp,
} from "react-native-reanimated";
import { fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";

export interface ToastProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  icons?: React.ReactNode[];
  colors?: readonly [string, string, ...string[]];
  containerStyle?: ViewStyle;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
}

export const AnimatedToast: React.FC<ToastProps> = ({
  visible,
  title,
  subtitle,
  icons = [],
  colors,
  containerStyle,
  titleStyle,
  subtitleStyle,
}) => {
  const theme = useAppTheme();
  const accent = colors?.[0] ?? theme.combo;
  const badgeScale = useSharedValue(0.7);

  useEffect(() => {
    if (visible) {
      badgeScale.value = 0.7;
      badgeScale.value = withSpring(1, { damping: 12, stiffness: 180 });
    } else {
      badgeScale.value = 0.7;
    }
  }, [visible, badgeScale]);

  const animatedBadgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeInUp.duration(260)}
      exiting={FadeOutUp.duration(180)}
      style={[styles.wrapper, containerStyle]}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        {icons.length > 0 && (
          <Animated.View
            style={[
              styles.badge,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: accent,
              },
              animatedBadgeStyle,
            ]}
          >
            {icons[0]}
          </Animated.View>
        )}

        <View style={styles.textCol}>
          <Animated.Text
            entering={FadeInUp.delay(60).duration(220)}
            style={[styles.title, { color: theme.text }, titleStyle]}
          >
            {title}
          </Animated.Text>
          {subtitle ? (
            <Animated.Text
              entering={FadeInUp.delay(110).duration(220)}
              style={[styles.subtitle, { color: theme.textSecondary }, subtitleStyle]}
            >
              {subtitle}
            </Animated.Text>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: "18%",
    alignSelf: "center",
    alignItems: "center",
    zIndex: 9999,
    pointerEvents: "none",
    paddingHorizontal: spacing.md,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  textCol: { flexShrink: 1, gap: 2 },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  subtitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.regular,
  },
});
