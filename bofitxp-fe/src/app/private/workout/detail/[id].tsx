import { useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import AppModal from "@/components/app-modal";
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
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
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
            {new Date(session.data.endedAt).toLocaleString()}
          </Text>
        </View>

        <View style={styles.entries}>
          {session.data.entries.map((entry) => (
            <View
              key={entry.exerciseId}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Pressable
                onPress={() =>
                  (router.push as (href: string) => void)(
                    `/private/workout/progress/${entry.exerciseId}?name=${encodeURIComponent(entry.exerciseName)}`,
                  )
                }
                style={styles.entryHeader}
              >
                <Text style={[styles.entryName, { color: theme.text }]}>
                  {entry.exerciseName}
                </Text>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={18}
                  color={theme.textHint}
                />
              </Pressable>
              {entry.sets.map((set) => (
                <Text
                  key={set.setNumber}
                  style={[
                    styles.setLine,
                    {
                      color: set.completed
                        ? theme.textSecondary
                        : theme.textHint,
                    },
                  ]}
                >
                  {set.setNumber} · {set.reps} reps · {set.weightKg} kg
                </Text>
              ))}
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => setConfirm(true)}
          style={[styles.dangerButton, { borderColor: theme.danger }]}
        >
          <Text style={[styles.dangerText, { color: theme.danger }]}>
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

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: 100, gap: spacing.md },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingTop: 50,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { flex: 1, fontSize: fontSize.xl, fontWeight: fontWeight.semibold },
  entries: { gap: spacing.sm },
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  entryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 32,
  },
  entryName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  setLine: {
    fontSize: fontSize.sm,
    fontVariant: ["tabular-nums"],
  },
  dangerButton: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dangerText: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
});
