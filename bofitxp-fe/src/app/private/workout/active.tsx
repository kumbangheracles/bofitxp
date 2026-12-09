import { useEffect, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useActiveWorkout } from "@/hooks/use-active-workout";
import { useCreateWorkout } from "@/hooks/use-workouts";
import AppGradButton from "@/components/app-gradient-btn";
import AppModal from "@/components/app-modal";
import { showError, showSuccess } from "@/utils/toast";

const CATALOG = [
  ["barbell-squat", "Barbell Squat"],
  ["bench-press", "Bench Press"],
  ["deadlift", "Deadlift"],
  ["pull-up", "Pull Up"],
  ["dumbbell-row", "Dumbbell Row"],
  ["plank", "Plank"],
  ["push-up", "Push Up"],
  ["lunges", "Lunges"],
  ["mountain-climber", "Mountain Climber"],
  ["reverse-crunch", "Reverse Crunch"],
  ["shoulder-press", "Shoulder Press"],
  ["bent-over-row", "Bent-Over Row"],
] as const;

export default function ActiveWorkoutScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const workout = useActiveWorkout();
  const createWorkout = useCreateWorkout();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;

  useEffect(() => {
    if (!workout.draft) return;
    const update = () =>
      setElapsed(
        Math.max(
          0,
          Math.floor(
            (Date.now() -
              new Date(workout.draft?.startedAt ?? Date.now()).getTime()) /
              1000,
          ),
        ),
      );
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [workout.draft?.startedAt]);

  if (!workout.hydrated)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} />
    );

  if (!workout.draft) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.background, padding: 16 }}
      >
        <Text
          style={{
            color: theme.text,
            fontSize: 24,
            fontWeight: "800",
            marginBottom: 16,
          }}
        >
          {t("workout.start")}
        </Text>
        <AppGradButton
          isGrad
          variantGrad="primary"
          label={t("workout.emptyWorkout")}
          onPress={() => workout.start(null)}
        />
        <AppGradButton
          isGrad
          variantGrad="success"
          label={t("workout.fromMyRoutine")}
          onPress={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const finish = () => {
    const payload = workout.finish();
    if (!payload) return;
    if (!payload.entries.length) {
      showError(t("workout.selectExerciseRequired"));
      return;
    }
    if (
      !payload.entries.some((entry) => entry.sets.some((set) => set.completed))
    ) {
      showError(t("workout.completedSetRequired"));
      return;
    }

    createWorkout.mutate(payload, {
      onSuccess: (data) => {
        workout.discard();
        showSuccess(t("workout.saved"));
        (router.replace as (href: string) => void)(
          `/private/workout/summary?result=${encodeURIComponent(JSON.stringify(data))}`,
        );
      },
      onError: () => showError(t("workout.saveFailed")),
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ minWidth: 44, minHeight: 44, justifyContent: "center" }}
        >
          <Text style={{ color: theme.text }}>‹</Text>
        </Pressable>
        <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800" }}>
          {t("workout.active")}
        </Text>
        <Text style={{ color: theme.primary, fontVariant: ["tabular-nums"] }}>
          {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        {workout.draft.entries.map((entry) => (
          <View
            key={entry.exerciseId}
            style={{
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
              borderRadius: 16,
              padding: 12,
              marginBottom: 12,
            }}
          >
            <Text
              style={{
                color: theme.text,
                fontSize: 16,
                fontWeight: "800",
                marginBottom: 10,
              }}
            >
              {entry.exerciseName}
            </Text>
            {entry.sets.map((set) => (
              <View
                key={set.setNumber}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <Text style={{ color: theme.textSecondary, width: 24 }}>
                  {set.setNumber}
                </Text>
                <TextInput
                  value={String(set.reps)}
                  onChangeText={(value) =>
                    workout.updateSet(entry.exerciseId, set.setNumber, {
                      reps: Number(value) || 0,
                    })
                  }
                  keyboardType="number-pad"
                  style={{
                    flex: 1,
                    minHeight: 44,
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderRadius: 10,
                    paddingHorizontal: 10,
                  }}
                />
                <TextInput
                  value={String(set.weightKg)}
                  onChangeText={(value) =>
                    workout.updateSet(entry.exerciseId, set.setNumber, {
                      weightKg: Number(value) || 0,
                    })
                  }
                  keyboardType="decimal-pad"
                  style={{
                    flex: 1,
                    minHeight: 44,
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderRadius: 10,
                    paddingHorizontal: 10,
                  }}
                />
                <Pressable
                  onPress={() =>
                    workout.toggleSetComplete(entry.exerciseId, set.setNumber)
                  }
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: set.completed
                      ? theme.xp
                      : theme.backgroundElement,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      color: set.completed ? theme.textInverse : theme.textHint,
                    }}
                  >
                    ✓
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    workout.removeSet(entry.exerciseId, set.setNumber)
                  }
                  style={{
                    width: 44,
                    height: 44,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: theme.danger }}>×</Text>
                </Pressable>
              </View>
            ))}
            <AppGradButton
              isGrad
              variantGrad="secondary"
              label={t("workout.addSet")}
              onPress={() => workout.addSet(entry.exerciseId)}
            />
          </View>
        ))}
        <AppGradButton
          isGrad
          variantGrad="primary"
          label={t("workout.addExercise")}
          onPress={() => setPickerOpen(true)}
        />
      </ScrollView>

      <View
        style={{
          position: "absolute",
          bottom: 12,
          left: 16,
          right: 16,
          flexDirection: "row",
          gap: 8,
        }}
      >
        <View style={{ flex: 1 }}>
          <AppGradButton
            isGrad
            variantGrad="danger"
            label={t("workout.discard")}
            onPress={workout.discard}
          />
        </View>
        <View style={{ flex: 2 }}>
          <AppGradButton
            isGrad
            variantGrad="success"
            label={t("workout.finish")}
            isLoading={createWorkout.isPending}
            disabled={createWorkout.isPending}
            onPress={finish}
          />
        </View>
      </View>

      <AppModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={t("workout.addExercise")}
      >
        <ScrollView style={{ maxHeight: 420 }}>
          {CATALOG.map(([id, name]) => (
            <Pressable
              key={id}
              onPress={() => {
                workout.addExercise(id, name);
                setPickerOpen(false);
              }}
              style={{
                minHeight: 44,
                justifyContent: "center",
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              }}
            >
              <Text
                style={{
                  color: theme.text,
                  fontWeight: "700",
                  paddingVertical: 12,
                }}
              >
                {name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </AppModal>
    </SafeAreaView>
  );
}
