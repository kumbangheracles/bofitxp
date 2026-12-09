import {
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useWorkoutHistory } from "@/hooks/use-workouts";

export default function WorkoutHistoryScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const history = useWorkoutHistory();
  const sessions = history.data?.pages.flatMap((page) => page.sessions) ?? [];

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <View style={styles.header}>
        <Pressable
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
        <Text style={[styles.title, { color: theme.text }]}>
          {t("exercise.history")}
        </Text>
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onEndReached={() => {
          if (history.hasNextPage) void history.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <View style={[styles.empty, { borderColor: theme.border }]}>
            <Text style={[styles.emptyText, { color: theme.textHint }]}>
              {t("workout.historyEmpty")}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              (router.push as (href: string) => void)(
                `/private/workout/detail/${item.id}`,
              )
            }
            style={[
              styles.row,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.rowMain}>
              <Text style={[styles.date, { color: theme.text }]}>
                {new Date(item.endedAt).toLocaleDateString()}
              </Text>
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                {item.entries.length} exercises ·{" "}
                {Math.floor(item.durationSec / 60)} min ·{" "}
                {item.totalVolumeKg.toFixed(1)} kg · +{item.xpEarned} XP
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={theme.textHint}
            />
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: 50,
    paddingBottom: spacing.sm,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.semibold },
  list: { paddingHorizontal: spacing.md, paddingBottom: 120, gap: spacing.sm },
  empty: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  emptyText: { fontSize: fontSize.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  rowMain: { flex: 1, gap: spacing.xs },
  date: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  meta: {
    fontSize: fontSize.sm,
    fontVariant: ["tabular-nums"],
  },
});
