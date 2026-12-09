import {
  Appearance,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { useState } from "react";
import { router } from "expo-router";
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
import { useAuth } from "@/context/AuthContext";
import { useCustomToast } from "@/context/CostumToastProvider";
import useUserQuests from "@/hooks/use-user-quests";
import { useStreak } from "@/hooks/use-streak";
import { useWeeklySummary } from "@/hooks/use-weekly-summary";
import { QuestCategory, QuestsProperties } from "@/types/quests.type";
import { getLevelThreshold } from "@/helpers/xp";
import ListTodayQuests from "@/components/Home/ListTodayQuests";
import AppModal from "@/components/app-modal";

const DAY_MS = 86400000;

// Senin-Minggu minggu ini, berdasarkan timezone device
function getWeek() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const today = `${get("year")}-${get("month")}-${get("day")}`;
  const todayUtc = Date.UTC(
    Number(get("year")),
    Number(get("month")) - 1,
    Number(get("day")),
  );
  const dow = new Date(todayUtc).getUTCDay();
  const mondayUtc = todayUtc + (dow === 0 ? -6 : 1 - dow) * DAY_MS;

  const weekdayFmt = new Intl.DateTimeFormat(undefined, {
    weekday: "narrow",
    timeZone: "UTC",
  });
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mondayUtc + i * DAY_MS);
    return { key: d.toISOString().slice(0, 10), label: weekdayFmt.format(d) };
  });

  return { today, days };
}

type IconButtonProps = {
  name: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  color: string;
  onPress: () => void;
};

function IconButton({ name, label, color, onPress }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <MaterialCommunityIcons name={name} size={22} color={color} />
    </Pressable>
  );
}

export default function HomeScreen() {
  const { authUser } = useAuth();
  const theme = useAppTheme();
  const styles = makeStyles(theme);
  const { t } = useTranslation();
  const { showToast } = useCustomToast();
  const isDarkMode = useColorScheme() === "dark";
  const [streakModalVisible, setStreakModalVisible] = useState(false);

  const { data: listDailyQuest } = useUserQuests({
    questCategory: QuestCategory?.DAILY,
  });
  const { data: streakStatus } = useStreak();

  const { today, days } = getWeek();
  const { data: weeklySummary } = useWeeklySummary(days[0].key);

  // Level & XP
  const level = authUser?.level ?? 0;
  const xp = authUser?.xp ?? 0;
  const currentLevelXp = getLevelThreshold(level);
  const nextLevelXp = getLevelThreshold(level + 1);
  const span = nextLevelXp - currentLevelXp;
  const progress =
    span > 0 ? Math.min(1, Math.max(0, (xp - currentLevelXp) / span)) : 0;
  const xpLeft = Math.max(0, nextLevelXp - xp);

  // Daily quest
  const dailyTotal = listDailyQuest?.length ?? 0;
  const dailyDone =
    listDailyQuest?.filter((q: QuestsProperties) => q.is_finished === true)
      .length ?? 0;
  const dailyPct =
    dailyTotal === 0 ? 0 : Math.round((dailyDone / dailyTotal) * 100);

  // Weekly summary
  const delta = weeklySummary?.vsPreviousWeek;
  const deltaText = delta
    ? `${delta.sessionsDelta > 0 ? "+" : ""}${delta.sessionsDelta} ${t("summary.sessions")}` +
      (delta.volumeDeltaPct != null
        ? ` · ${delta.volumeDeltaPct > 0 ? "+" : ""}${delta.volumeDeltaPct.toFixed(0)}% ${t("summary.volume")}`
        : ` · ${t("summary.noPreviousData")}`)
    : "";

  const actions = [
    {
      key: "quest",
      icon: "generator-mobile",
      title: t("home.generateQuest"),
      hint: t("home.generateQuestHint"),
      href: "/private/quests",
    },
    {
      key: "coach",
      icon: "badge-account-horizontal",
      title: t("home.openAiCoach"),
      hint: t("home.getAdvice"),
      href: "/private/ai-coach",
    },
  ] as const;

  return (
    <>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.content}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{t("home.welcomeBack")}</Text>
            <Text style={styles.hint}>{t("home.readyToLevelUp")}</Text>
          </View>
          <View style={{ flexDirection: "row" }}>
            <IconButton
              name={isDarkMode ? "weather-sunny" : "weather-night"}
              label={
                isDarkMode
                  ? t("account.switchToLight")
                  : t("account.switchToDark")
              }
              color={theme.textSecondary}
              onPress={() =>
                Appearance.setColorScheme(isDarkMode ? "light" : "dark")
              }
            />
            <IconButton
              name="bell-outline"
              label="Notifications"
              color={theme.textSecondary}
              onPress={() =>
                showToast(t("home.greatJob"), t("home.keepItUp"), "success")
              }
            />
            <IconButton
              name="cog-outline"
              label="Settings"
              color={theme.textSecondary}
              onPress={() => router.push("/private/(tabs)/account")}
            />
          </View>
        </View>

        {/* Level: angka besar, tanpa kartu */}
        <View style={styles.levelBlock}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.eyebrow}>{t("home.currentLevel")}</Text>
              <Text style={styles.levelNumber}>{level}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.xpText}>
                {xp.toLocaleString("id-ID")} /{" "}
                {nextLevelXp.toLocaleString("id-ID")} XP
              </Text>
              <Text style={styles.hint}>
                {t("home.toNextLevel")} {xpLeft.toLocaleString("id-ID")} XP
              </Text>
            </View>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${progress * 100}%`,
                  backgroundColor: theme.xpProgress,
                },
              ]}
            />
          </View>
        </View>

        {/* Streak + strip 7 hari */}
        <Pressable
          onPress={() => setStreakModalVisible(true)}
          style={styles.section}
        >
          <View style={styles.rowBetween}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <MaterialCommunityIcons
                name="fire"
                size={22}
                color={theme.combo}
              />
              <View>
                <Text style={styles.eyebrow}>{t("quests.streak")}</Text>
                <Text style={styles.statValue}>
                  {t("common.days", { count: streakStatus?.current ?? 0 })}
                </Text>
              </View>
            </View>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <MaterialCommunityIcons
                name="snowflake"
                size={14}
                color={theme.textHint}
              />
              <Text style={styles.xpText}>{streakStatus?.freezes ?? 0}</Text>
            </View>
          </View>

          <View style={[styles.rowBetween, { marginTop: spacing.md }]}>
            {days.map(({ key, label }) => {
              const active = streakStatus?.activeDates.includes(key) ?? false;
              const isToday = key === today;
              return (
                <View key={key} style={{ alignItems: "center", gap: 6 }}>
                  <Text style={styles.dayLabel}>{label}</Text>
                  <View
                    style={[
                      styles.dot,
                      active && { backgroundColor: theme.combo },
                      isToday && {
                        borderWidth: 2,
                        borderColor: theme.textSecondary,
                      },
                    ]}
                  >
                    {active ? (
                      <MaterialCommunityIcons
                        name="check"
                        size={14}
                        color={theme.textInverse}
                      />
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          {streakStatus?.atRisk ? (
            <Text style={[styles.hint, { color: theme.danger, marginTop: 12 }]}>
              {t("streak.atRiskToday")}
            </Text>
          ) : null}
        </Pressable>

        {/* Weekly summary: baris data, bukan kartu */}
        {weeklySummary ? (
          <Pressable
            onPress={() => router.push("/private/summary/weekly")}
            style={styles.section}
          >
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.sectionTitle}>
                  {t("summary.cardTitle")}
                </Text>
                <Text style={styles.hint}>
                  {weeklySummary.weekStart} - {weeklySummary.weekEnd}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={theme.textHint}
              />
            </View>
            <View style={[styles.rowBetween, { marginTop: spacing.md }]}>
              {[
                {
                  label: t("summary.sessionsCount"),
                  value: String(weeklySummary.sessions),
                },
                {
                  label: t("summary.activeDays"),
                  value: String(weeklySummary.activeDays),
                },
                {
                  label: t("summary.volume"),
                  value: `${weeklySummary.totalVolumeKg.toFixed(0)} kg`,
                },
                {
                  label: t("summary.xpEarned"),
                  value: String(weeklySummary.xpEarned),
                },
              ].map((item) => (
                <View key={item.label} style={{ flex: 1 }}>
                  <Text style={styles.eyebrow} numberOfLines={1}>
                    {item.label}
                  </Text>
                  <Text style={styles.statValue}>{item.value}</Text>
                </View>
              ))}
            </View>
            <Text style={[styles.hint, { marginTop: spacing.sm }]}>
              {deltaText}
            </Text>
          </Pressable>
        ) : null}

        {/* Daily progress */}
        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.sectionTitle}>{t("home.dailyProgress")}</Text>
              <Text style={styles.hint}>
                {t("home.questsCompleted", {
                  completed: dailyDone,
                  total: dailyTotal,
                })}
              </Text>
            </View>
            <Text style={styles.statValue}>{dailyPct}%</Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${dailyPct}%`,
                  backgroundColor: theme.textSecondary,
                },
              ]}
            />
          </View>
        </View>

        {/* Aksi: baris daftar, bukan dua kartu */}
        <View style={styles.section}>
          {actions.map((item, index) => (
            <Pressable
              key={item.key}
              onPress={() => router.push(item.href)}
              style={({ pressed }) => [
                styles.actionRow,
                index > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderColor: theme.border,
                },
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={20}
                color={theme.textSecondary}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.actionTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.hint} numberOfLines={2}>
                  {item.hint}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={18}
                color={theme.textHint}
              />
            </Pressable>
          ))}
        </View>

        {/* List Quests (tidak diubah) */}
        <View style={{ marginTop: spacing.lg }}>
          <ListTodayQuests />
        </View>
      </ScrollView>

      <AppModal
        visible={streakModalVisible}
        onClose={() => setStreakModalVisible(false)}
        title={t("streak.title")}
        showCloseIcon
      >
        <View style={{ gap: 12 }}>
          <Text
            style={{
              color: theme.textSecondary,
              fontWeight: fontWeight.medium,
              fontSize: fontSize.md,
              fontVariant: ["tabular-nums"],
            }}
          >
            {t("streak.summary", {
              current: streakStatus?.current ?? 0,
              longest: streakStatus?.longest ?? 0,
              freezes: streakStatus?.freezes ?? 0,
            })}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {Array.from({ length: 28 }, (_, index) => {
              const date = new Date();
              date.setDate(date.getDate() - (27 - index));
              const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              const active = streakStatus?.activeDates.includes(key) ?? false;
              return (
                <View
                  key={key}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: active
                      ? theme.combo
                      : theme.backgroundElement,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      color: active ? theme.textInverse : theme.textHint,
                      fontSize: 10,
                    }}
                  >
                    {index + 1}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text
            style={{
              color: streakStatus?.atRisk ? theme.danger : theme.textSecondary,
            }}
          >
            {streakStatus?.atRisk ? t("streak.atRiskToday") : t("streak.rules")}
          </Text>
        </View>
      </AppModal>
    </>
  );
}

const makeStyles = (theme: AppTheme) =>
  StyleSheet.create({
    content: {
      paddingTop: 50,
      paddingBottom: spacing.xl,
      paddingHorizontal: spacing.md,
    },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    rowBetween: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    greeting: {
      color: theme.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
    },
    hint: {
      color: theme.textHint,
      fontSize: fontSize.sm,
    },
    eyebrow: {
      color: theme.textHint,
      fontSize: fontSize.xs,
    },
    levelBlock: {
      marginTop: spacing.lg,
    },
    levelNumber: {
      color: theme.text,
      fontFamily: Fonts.mono,
      fontSize: fontSize.display,
      fontWeight: fontWeight.semibold,
      fontVariant: ["tabular-nums"],
      lineHeight: 42,
    },
    xpText: {
      color: theme.textSecondary,
      fontFamily: Fonts.mono,
      fontSize: fontSize.sm,
      fontVariant: ["tabular-nums"],
    },
    track: {
      marginTop: spacing.sm,
      height: 4,
      borderRadius: radius.full,
      overflow: "hidden",
      backgroundColor: theme.backgroundSelected,
    },
    fill: {
      height: "100%",
      borderRadius: radius.full,
    },
    section: {
      marginTop: spacing.lg,
      paddingTop: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    sectionTitle: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    statValue: {
      color: theme.text,
      fontFamily: Fonts.mono,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
      fontVariant: ["tabular-nums"],
    },
    dayLabel: {
      color: theme.textHint,
      fontSize: fontSize.xs,
    },
    dot: {
      width: 30,
      height: 30,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.backgroundSelected,
    },
    actionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: spacing.sm + 2,
    },
    actionTitle: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
  });
