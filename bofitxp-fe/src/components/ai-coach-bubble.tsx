import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useAppTheme } from "@/hooks/use-app-theme";
import {
  AppTheme,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";

export const COACH_FAB_SIZE = 56;
const ARROW_W = 18;
const ARROW_H = 10;

type Side = "left" | "right";
type Placement = "top" | "bottom";

type Props = {
  title: string;
  body: string;
  ctaLabel: string;
  laterLabel: string;
  reduceLabel: string;
  side?: Side;
  placement?: Placement;
  onOpen: () => void;
  onDismiss: () => void;
  onReduce: () => void;
};

function Arrow({
  side,
  placement,
  fill,
  stroke,
}: {
  side: Side;
  placement: Placement;
  fill: string;
  stroke: string;
}) {
  const up = placement === "bottom"; // kartu di bawah FAB → arrow menunjuk ke atas
  const mid = ARROW_W / 2;
  const tip = ARROW_H - 0.5;
  const line = up
    ? `M0 ${ARROW_H} L${mid} 0.5 L${ARROW_W} ${ARROW_H}`
    : `M0 0 L${mid} ${tip} L${ARROW_W} 0`;

  return (
    <View
      pointerEvents="none"
      style={{
        alignSelf: side === "right" ? "flex-end" : "flex-start",
        [side === "right" ? "marginRight" : "marginLeft"]:
          COACH_FAB_SIZE / 2 - ARROW_W / 2,
        // tumpuk 1px ke kartu supaya border kartu tertutup fill arrow
        [up ? "marginBottom" : "marginTop"]: -1,
        width: ARROW_W,
        height: ARROW_H,
      }}
    >
      <Svg width={ARROW_W} height={ARROW_H}>
        <Path d={`${line} Z`} fill={fill} />
        <Path
          d={line}
          stroke={stroke}
          strokeWidth={1}
          fill="none"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

export default function AiCoachBubble({
  title,
  body,
  ctaLabel,
  laterLabel,
  reduceLabel,
  side = "right",
  placement = "top",
  onOpen,
  onDismiss,
  onReduce,
}: Props) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const arrow = (
    <Arrow
      side={side}
      placement={placement}
      fill={theme.surface}
      stroke={theme.border}
    />
  );

  return (
    <View>
      {placement === "bottom" ? arrow : null}

      <View
        style={styles.card}
        accessibilityRole="summary"
        accessibilityLabel={title}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons
              name="robot-outline"
              size={18}
              color={theme.primaryLabel}
            />
            <Text style={styles.title} numberOfLines={2}>
              {title}
            </Text>
          </View>
          <Pressable
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={laterLabel}
            hitSlop={8}
            style={styles.closeBtn}
          >
            <MaterialCommunityIcons
              name="close"
              size={18}
              color={theme.textSecondary}
            />
          </Pressable>
        </View>

        <Text style={styles.body}>{body}</Text>

        <View style={styles.actions}>
          <Pressable
            onPress={onOpen}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryBtn,
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={styles.primaryText}>{ctaLabel}</Text>
          </Pressable>
          <Pressable
            onPress={onDismiss}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.secondaryBtn,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Text style={styles.secondaryText}>{laterLabel}</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={onReduce}
          accessibilityRole="button"
          style={styles.reduceBtn}
        >
          <Text style={styles.reduceText}>{reduceLabel}</Text>
        </Pressable>
      </View>

      {placement === "top" ? arrow : null}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.sm,
    },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      flex: 1,
    },
    title: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      flex: 1,
    },
    closeBtn: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      marginTop: -10,
      marginRight: -10,
    },
    body: { color: theme.textSecondary, fontSize: fontSize.sm, lineHeight: 20 },
    actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
    primaryBtn: {
      minHeight: 44,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryText: {
      color: theme.onPrimary,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
    },
    secondaryBtn: {
      minHeight: 44,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: theme.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryText: { color: theme.textSecondary, fontSize: fontSize.sm },
    reduceBtn: {
      alignSelf: "flex-start",
      paddingVertical: spacing.xs,
      minHeight: 44,
      justifyContent: "center",
    },
    reduceText: { color: theme.textHint, fontSize: fontSize.xs },
  });
