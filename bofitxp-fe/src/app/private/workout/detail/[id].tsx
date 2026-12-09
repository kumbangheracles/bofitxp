import { Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import AppModal from "@/components/app-modal";
import { useState } from "react";
import { useDeleteWorkout, useWorkoutSession } from "@/hooks/use-workouts";

export default function WorkoutDetailScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useWorkoutSession(id ?? "");
  const remove = useDeleteWorkout();
  const [confirm, setConfirm] = useState(false);

  if (!session.data)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} />
    );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <Pressable
          onPress={() => router.back()}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Text style={{ color: theme.text }}>‹</Text>
        </Pressable>
        <Text
          style={{
            color: theme.text,
            fontSize: 24,
            fontWeight: "900",
            marginBottom: 12,
          }}
        >
          {new Date(session.data.endedAt).toLocaleString()}
        </Text>
        {session.data.entries.map((entry) => (
          <View
            key={entry.exerciseId}
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderWidth: 1,
              borderRadius: 16,
              padding: 14,
              marginBottom: 10,
            }}
          >
            <Text style={{ color: theme.text, fontWeight: "800" }}>
              {entry.exerciseName}
            </Text>
            {entry.sets.map((set) => (
              <Text
                key={set.setNumber}
                style={{
                  color: set.completed ? theme.text : theme.textHint,
                  marginTop: 6,
                }}
              >
                {set.setNumber} · {set.reps} reps · {set.weightKg} kg
              </Text>
            ))}
          </View>
        ))}
        <Pressable
          onPress={() => setConfirm(true)}
          style={{
            minHeight: 44,
            borderRadius: 12,
            backgroundColor: theme.danger,
            alignItems: "center",
            justifyContent: "center",
            marginTop: 12,
          }}
        >
          <Text style={{ color: theme.textInverse, fontWeight: "800" }}>
            {t("workout.delete")}
          </Text>
        </Pressable>
      </ScrollView>
      <AppModal
        visible={confirm}
        onClose={() => setConfirm(false)}
        title={t("workout.deleteConfirm")}
        onCancel={() => setConfirm(false)}
        cancelText={t("common.cancel")}
        onConfirm={() =>
          remove.mutate(id ?? "", {
            onSuccess: () => {
              setConfirm(false);
              router.back();
            },
          })
        }
        confirmText={t("workout.delete")}
        confirmVariant="danger"
        isConfirmLoading={remove.isPending}
      >
        <Text style={{ color: theme.textSecondary }}>
          {t("workout.deleteConfirm")}
        </Text>
      </AppModal>
    </SafeAreaView>
  );
}
