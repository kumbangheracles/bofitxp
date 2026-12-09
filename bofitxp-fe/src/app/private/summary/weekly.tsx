import { useMemo, useState } from "react";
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
import { router } from "expo-router";
import AppGradButton from "@/components/app-gradient-btn";
import { fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useWeeklySummary } from "@/hooks/use-weekly-summary";

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const result = new Date(Date.UTC(y, m - 1, d + days));
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(result);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function WeeklySummaryScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const [weekStart, setWeekStart] = useState(() => {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const get = (type: string) =>
      parts.find((part) => part.type === type)?.value ?? "";
    const date = new Date(
      Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day"))),
    );
    const day = date.getUTCDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(date.getTime() + mondayOffset * 86400000);
    const mParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(monday);
    const mGet = (type: string) =>
      mParts.find((part) => part.type === type)?.value ?? "";
    return `${mGet("year")}-${mGet("month")}-${mGet("day")}`;
  });

  const weekEnd = addDays(weekStart, 6);
  const prevWeek = addDays(weekStart, -7);
  const nextWeek = addDays(weekStart, 7);

  const todayParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const todayGet = (type: string) =>
    todayParts.find((part) => part.type === type)?.value ?? "";
  const today = `${todayGet("year")}-${todayGet("month")}-${todayGet("day")}`;
  const canNext = nextWeek <= today;

  const { data: summary, isLoading, error } = useWeeklySummary(weekStart);

  const deltaLabel = useMemo(() => {
    if (!summary) return "";
    const { sessionsDelta, volumeDeltaPct } = summary.vsPreviousWeek;
    const sessionsText =
      sessionsDelta > 0
        ? `+${sessionsDelta} ${t("summary.sessions")}`
        : `${sessionsDelta} ${t("summary.sessions")}`;
    const volumeText =
      volumeDeltaPct != null
        ? `${volumeDeltaPct > 0 ? "+" : ""}${volumeDeltaPct.toFixed(0)}% ${t("summary.volume")}`
        : t("summary.noPreviousData");
    return `${sessionsText} · ${volumeText}`;
  }, [summary, t]);

  const isEmpty = summary && summary.sessions === 0 && summary.questsCompleted === 0;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back"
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
          {t("summary.cardTitle")}
        </Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.weekNav,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable onPress={() => setWeekStart(prevWeek)} style={styles.navButton}>
            <MaterialCommunityIcons
              name="chevron-left"
              size={22}
              color={theme.textSecondary}
            />
          </Pressable>
          <View style={styles.weekTitleContainer}>
            <Text style={[styles.weekTitle, { color: theme.text }]}>
              {t("summary.weekOf", {
                start: formatDateLabel(weekStart),
                end: formatDateLabel(weekEnd),
              })}
            </Text>
          </View>
          <Pressable
            onPress={() => canNext && setWeekStart(nextWeek)}
            disabled={!canNext}
            style={[styles.navButton, { opacity: canNext ? 1 : 0.4 }]}
          >
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={theme.textSecondary}
            />
          </Pressable>
        </View>

        {isLoading ? (
          <View
            style={[
              styles.stateCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <ActivityIndicator color={theme.primary} />
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              {t("summary.loading")}
            </Text>
          </View>
        ) : error ? (
          <View
            style={[
              styles.stateCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.stateText, { color: theme.danger }]}>
              {t("summary.error")}
            </Text>
          </View>
        ) : summary ? (
          <>
            <View style={styles.statsRow}>
              {[
                { label: t("summary.sessionsCount"), value: String(summary.sessions), color: theme.text },
                { label: t("summary.activeDays"), value: String(summary.activeDays), color: theme.text },
                { label: t("summary.volume"), value: `${summary.totalVolumeKg.toFixed(0)} kg`, color: theme.text },
                { label: t("summary.xpEarned"), value: `${summary.xpEarned}`, color: theme.xp },
              ].map((item) => (
                <View
                  key={item.label}
                  style={[
                    styles.statCard,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.statLabel, { color: theme.textHint }]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.statValue, { color: item.color }]}>
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.infoRow,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>
                {t("summary.vsLastWeek")}
              </Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>
                {deltaLabel}
              </Text>
            </View>

            <View
              style={[
                styles.infoRow,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>
                {t("summary.currentStreak")}
              </Text>
              <Text style={[styles.infoValue, { color: theme.combo }]}>
                {summary.streak.current} {t("summary.days")}
              </Text>
            </View>

            {summary.newPRs.length > 0 && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {t("summary.newPRs")}
                </Text>
                {summary.newPRs.map((pr, idx) => (
                  <View
                    key={`${pr.exerciseId}-${pr.type}-${idx}`}
                    style={[
                      styles.prItem,
                      idx < summary.newPRs.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.prType, { color: theme.textSecondary }]}>
                      {pr.type}
                    </Text>
                    <Text style={[styles.prValue, { color: theme.achievement }]}>
                      {pr.value}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {isEmpty && (
              <View
                style={[
                  styles.emptyState,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={48}
                  color={theme.textHint}
                />
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  {t("summary.emptyTitle")}
                </Text>
                <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                  {t("summary.emptySubtitle")}
                </Text>
                <View style={styles.ctaButton}>
                  <AppGradButton
                    isGrad
                    variantGrad="primary"
                    label={t("summary.startWorkout")}
                    onPress={() => router.push("/private/(tabs)/exercise")}
                  />
                </View>
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
  },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  content: { padding: spacing.md, paddingBottom: 100, gap: spacing.md },
  weekNav: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.sm,
  },
  navButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  weekTitleContainer: { flex: 1, alignItems: "center" },
  weekTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    textAlign: "center",
  },
  stateCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  stateText: { fontSize: fontSize.md },
  statsRow: { flexDirection: "row", gap: spacing.sm },
  statCard: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.sm,
    alignItems: "center",
  },
  statLabel: { fontSize: fontSize.xs, marginBottom: spacing.xs },
  statValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    fontVariant: ["tabular-nums"],
  },
  infoRow: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  infoLabel: { fontSize: fontSize.sm },
  infoValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    fontVariant: ["tabular-nums"],
    flexShrink: 1,
    textAlign: "right",
  },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.sm,
  },
  prItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  prType: { fontSize: fontSize.sm },
  prValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    fontVariant: ["tabular-nums"],
  },
  emptyState: {
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: "center",
    padding: spacing.xl,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: fontSize.md,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  ctaButton: { width: "100%" },
});
