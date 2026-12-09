import { SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import AppGradButton from "@/components/app-gradient-btn";
import { WorkoutCreateResponse } from "@/types/workout.type";

export default function WorkoutSummaryScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ result?: string }>();
  let result: WorkoutCreateResponse | null = null;
  try {
    if (params.result)
      result = JSON.parse(params.result) as WorkoutCreateResponse;
  } catch {
    result = null;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <Text
          style={{
            color: theme.text,
            fontSize: 28,
            fontWeight: "900",
            marginBottom: 16,
          }}
        >
          {t("workout.saved")}
        </Text>
        {result ? (
          <View style={{ gap: 10 }}>
            <View
              style={{
                backgroundColor: theme.surface,
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Text style={{ color: theme.textSecondary }}>
                {Math.floor(result.session.durationSec / 60)} min ·{" "}
                {result.session.totalVolumeKg.toFixed(1)} kg
              </Text>
              <Text
                style={{
                  color: theme.xp,
                  fontSize: 24,
                  fontWeight: "900",
                  marginTop: 8,
                }}
              >
                +{result.xpEarned} XP
              </Text>
              {result.levelUp ? (
                <Text style={{ color: theme.achievement, marginTop: 8 }}>
                  Level up
                </Text>
              ) : null}
              {result.newPRs.map((pr) => (
                <Text
                  key={`${pr.exerciseId}-${pr.type}`}
                  style={{ color: theme.achievement, marginTop: 6 }}
                >
                  {pr.exerciseId}: {pr.type} · {pr.value}
                </Text>
              ))}
            </View>
          </View>
        ) : null}
        <AppGradButton
          isGrad
          variantGrad="primary"
          label={t("workout.finish")}
          onPress={() => router.replace("/private/(tabs)/exercise")}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
