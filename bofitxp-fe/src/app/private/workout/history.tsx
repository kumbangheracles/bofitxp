import { FlatList, Pressable, SafeAreaView, Text, View } from "react-native";
import { router } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useWorkoutHistory } from "@/hooks/use-workouts";

export default function WorkoutHistoryScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const history = useWorkoutHistory();
  const sessions = history.data?.pages.flatMap((page) => page.sessions) ?? [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ padding: 16 }}>
        <Pressable
          onPress={() => router.back()}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Text style={{ color: theme.text }}>‹</Text>
        </Pressable>
        <Text style={{ color: theme.text, fontSize: 26, fontWeight: "900" }}>
          {t("exercise.history")}
        </Text>
      </View>
      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 10 }}
        onEndReached={() => {
          if (history.hasNextPage) void history.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <View
            style={{
              borderWidth: 1,
              borderColor: theme.border,
              borderRadius: 16,
              padding: 24,
            }}
          >
            <Text style={{ color: theme.textHint }}>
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
            style={{
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
              borderRadius: 16,
              padding: 16,
            }}
          >
            <Text style={{ color: theme.text, fontWeight: "800" }}>
              {new Date(item.endedAt).toLocaleDateString()}
            </Text>
            <Text style={{ color: theme.textSecondary, marginTop: 6 }}>
              {item.entries.length} · {(item.durationSec / 60) | 0} min ·{" "}
              {item.totalVolumeKg.toFixed(1)} kg · +{item.xpEarned} XP
            </Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
