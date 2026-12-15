import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useMemo } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  AppTheme,
  Fonts,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { WorkoutCreateResponse } from "@/types/workout.type";

// "barbell-squat" -> "Barbell Squat"
const formatExerciseId = (id: string) =>
  id
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export default function WorkoutSummaryScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const params = useLocalSearchParams<{ result?: string }>();

  let result: WorkoutCreateResponse | null = null;
  try {
    if (params.result)
      result = JSON.parse(params.result) as WorkoutCreateResponse;
  } catch {
    result = null;
  }

  const minutes = result ? Math.floor(result.session.durationSec / 60) : 0;

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          onPress={() => router.back()}
          style={styles.iconButton}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={26}
            color={theme.text}
          />
        </Pressable>
        <Text style={styles.title}>{t("workout.saved")}</Text>
        <View style={styles.iconButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {result ? (
          <>
            {/* Momen utama: XP yang didapat */}
            <View style={styles.hero}>
              <Text style={styles.xp}>+{result.xpEarned} XP</Text>
              <Text style={styles.meta}>
                {minutes} min · {result.session.totalVolumeKg.toFixed(1)} kg
              </Text>
            </View>

            {result.levelUp ? (
              <View style={styles.section}>
                <View style={styles.inlineRow}>
                  <MaterialCommunityIcons
                    name="arrow-up-bold-circle-outline"
                    size={20}
                    color={theme.achievement}
                  />
                  <Text style={styles.levelUp}>{t("workout.levelUp")}</Text>
                </View>
              </View>
            ) : null}

            {result.newPRs.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.inlineRow}>
                  <MaterialCommunityIcons name="trophy-outline" size={20} color={theme.achievement} />
                  <Text style={styles.levelUp}>{t("nudges.NEW_PR_CELEBRATE.title")}</Text>
                </View>
                <Text style={styles.prType}>{t("nudges.NEW_PR_CELEBRATE.body")}</Text>
              </View>
            ) : null}

            {result.newPRs.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>PR</Text>
                {result.newPRs.map((pr, index) => (
                  <View
                    key={`${pr.exerciseId}-${pr.type}`}
                    style={[styles.prRow, index > 0 && styles.prDivider]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.prName} numberOfLines={1}>
                        {formatExerciseId(pr.exerciseId)}
                      </Text>
                      <Text style={styles.prType}>{pr.type}</Text>
                    </View>
                    <Text style={styles.prValue}>{pr.value}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : (
          <Text style={styles.empty}>{t("workout.summaryUnavailable")}</Text>
        )}
      </ScrollView>

      {/* Satu-satunya violet solid di layar ini */}
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace("/private/(tabs)/exercise")}
          style={({ pressed }) => [
            styles.primaryButton,
            { opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Text style={styles.primaryButtonText}>{t("workout.finish")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
    },
    iconButton: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      flex: 1,
      textAlign: "center",
      color: theme.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
    },

    content: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.xl,
    },
    hero: {
      paddingTop: spacing.lg,
      paddingBottom: spacing.md,
    },
    xp: {
      color: theme.xp,
      fontFamily: Fonts.mono,
      fontSize: fontSize.display,
      fontWeight: fontWeight.semibold,
      fontVariant: ["tabular-nums"],
    },
    meta: {
      marginTop: spacing.xs,
      color: theme.textSecondary,
      fontFamily: Fonts.mono,
      fontSize: fontSize.md,
      fontVariant: ["tabular-nums"],
    },

    section: {
      marginTop: spacing.lg,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    sectionTitle: {
      color: theme.achievement,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      letterSpacing: 0.5,
    },
    inlineRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    levelUp: {
      color: theme.achievement,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },

    prRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: spacing.sm + 2,
    },
    prDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    prName: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
    prType: {
      color: theme.textHint,
      fontSize: fontSize.xs,
    },
    prValue: {
      color: theme.textSecondary,
      fontFamily: Fonts.mono,
      fontSize: fontSize.sm,
      fontVariant: ["tabular-nums"],
    },

    empty: {
      paddingVertical: spacing.xl,
      textAlign: "center",
      color: theme.textHint,
      fontSize: fontSize.sm,
    },

    footer: {
      paddingHorizontal: spacing.md,
      paddingTop: spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.background,
    },
    primaryButton: {
      height: 48,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.primary,
    },
    primaryButtonText: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
  });
