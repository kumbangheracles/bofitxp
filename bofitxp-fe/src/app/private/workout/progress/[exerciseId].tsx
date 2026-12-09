import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useExerciseProgress } from "@/hooks/use-workouts";
import ProgressChart from "@/components/workout/progress-chart";

type ProgressRange = "30d" | "90d" | "all";

const RANGES: ProgressRange[] = ["30d", "90d", "all"];

export default function ExerciseProgressScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { exerciseId, name } = useLocalSearchParams<{
    exerciseId: string;
    name?: string;
  }>();
  const [range, setRange] = useState<ProgressRange>("30d");
  const progress = useExerciseProgress(exerciseId ?? "", range);

  const points = progress.data?.points ?? [];
  const prs = progress.data?.prs;

  const rangeLabel: Record<ProgressRange, string> = {
    "30d": t("workout.progress.range30d"),
    "90d": t("workout.progress.range90d"),
    all: t("workout.progress.rangeAll"),
  };

  const prCards = [
    {
      key: "weight",
      label: t("workout.progress.bestWeight"),
      value: prs?.maxWeight,
      unit: "kg",
    },
    {
      key: "e1rm",
      label: t("workout.progress.bestE1rm"),
      value: prs?.maxE1rm,
      unit: "kg",
    },
    {
      key: "volume",
      label: t("workout.progress.bestVolume"),
      value: prs?.maxVolume,
      unit: "kg",
    },
  ];

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={t("common.back")}
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={26}
            color={theme.text}
          />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>
          {name || t("workout.progress.title")}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t("workout.progress.chartTitle")}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.rangeRow}>
          {RANGES.map((option) => {
            const active = range === option;
            return (
              <Pressable
                key={option}
                onPress={() => setRange(option)}
                style={[
                  styles.rangeChip,
                  {
                    backgroundColor: active
                      ? theme.primarySoft
                      : theme.surfaceAlt,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rangeChipText,
                    {
                      color: active ? theme.primaryLabel : theme.textSecondary,
                    },
                  ]}
                >
                  {rangeLabel[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.prRow}>
          {prCards.map((card) => (
            <View
              key={card.key}
              style={[
                styles.prCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.prLabel, { color: theme.textHint }]}>
                {card.label}
              </Text>
              <Text style={[styles.prValue, { color: theme.text }]}>
                {card.value != null
                  ? `${Math.round(card.value)} ${card.unit}`
                  : "–"}
              </Text>
            </View>
          ))}
        </View>

        <View
          style={[
            styles.chartCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {progress.isLoading ? (
            <View style={styles.stateBox}>
              <ActivityIndicator color={theme.primary} />
              <Text style={[styles.stateText, { color: theme.textHint }]}>
                {t("workout.progress.loading")}
              </Text>
            </View>
          ) : progress.isError ? (
            <View style={styles.stateBox}>
              <Text style={[styles.stateText, { color: theme.danger }]}>
                {t("workout.progress.error")}
              </Text>
            </View>
          ) : points.length === 0 ? (
            <View style={styles.stateBox}>
              <Text
                style={[
                  styles.stateText,
                  { color: theme.textHint, textAlign: "center" },
                ]}
              >
                {t("workout.progress.noData")}
              </Text>
            </View>
          ) : (
            <ProgressChart points={points} metric="bestE1rm" />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: 50,
    paddingBottom: spacing.sm,
  },
  backButton: { width: 44, height: 44, justifyContent: "center" },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.semibold },
  subtitle: { fontSize: fontSize.md, marginTop: spacing.xs },
  content: { padding: spacing.md, paddingBottom: 100 },
  rangeRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  rangeChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: "center",
    borderWidth: 1,
  },
  rangeChipText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  prRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  prCard: {
    flex: 1,
    minWidth: 96,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  prLabel: { fontSize: fontSize.xs },
  prValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    fontVariant: ["tabular-nums"],
    marginTop: spacing.xs,
  },
  chartCard: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
  },
  stateBox: {
    height: 190,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  stateText: { fontSize: fontSize.md },
});
