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
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { showSuccess } from "@/utils/toast";
import {
  CustomRoutine,
  RoutineExercise,
  getSelectedDailyRoutineId,
  getStoredCustomRoutines,
  saveCustomRoutines,
  setSelectedDailyRoutineId,
} from "@/utils/custom-routine";
import { router, useFocusEffect } from "expo-router";
import { useActiveWorkout } from "@/hooks/use-active-workout";
import { useWorkoutHistory } from "@/hooks/use-workouts";
import { useAuth } from "@/context/AuthContext";
import customRoutineExerciseService, {
  type RoutineExerciseInput,
} from "@/services/customRoutineExercise.service";
import { showError } from "@/utils/toast";
import CustomRoutineExercisePicker from "@/components/CustomRoutineExercisePicker";
import RoutineTab from "@/components/Exercise/Routine";
import Toast from "react-native-toast-message";
import { useAppAlert } from "@/context/AppAlertContext";

type EquipmentType = "equipment" | "bodyweight";
type Difficulty = "beginner" | "intermediate" | "advanced";
type MuscleGroup =
  | "Otot kaki"
  | "Otot punggung"
  | "Otot dada"
  | "Otot perut"
  | "Otot tangan"
  | "Otot bahu"
  | "Glutes"
  | "Otot paha"
  | "Core";

type ExerciseItem = {
  id: string;
  name: string;
  category: EquipmentType;
  muscleGroups: MuscleGroup[];
  difficulty: Difficulty;
  description: string;
  defaultSets: number;
  defaultReps: string;
};

export const exerciseCatalog: ExerciseItem[] = [
  {
    id: "barbell-squat",
    name: "Barbell Squat",
    category: "equipment",
    muscleGroups: ["Otot kaki", "Glutes", "Otot paha"],
    difficulty: "intermediate",
    description:
      "Squat compound yang menargetkan kaki, glutes, dan stabilitas inti.",
    defaultSets: 4,
    defaultReps: "8-12 reps",
  },
  {
    id: "bench-press",
    name: "Bench Press",
    category: "equipment",
    muscleGroups: ["Otot dada", "Otot tangan", "Otot bahu"],
    difficulty: "intermediate",
    description:
      "Latihan push utama untuk dada, bahu, dan triceps dengan kontrol penuh.",
    defaultSets: 4,
    defaultReps: "6-10 reps",
  },
  {
    id: "deadlift",
    name: "Deadlift",
    category: "equipment",
    muscleGroups: ["Otot punggung", "Glutes", "Otot kaki"],
    difficulty: "advanced",
    description:
      "Power lift lengkap untuk posterior chain, hamstring, dan kestabilan tulang belakang.",
    defaultSets: 5,
    defaultReps: "5-8 reps",
  },
  {
    id: "pull-up",
    name: "Pull Up",
    category: "equipment",
    muscleGroups: ["Otot punggung", "Otot tangan", "Otot bahu"],
    difficulty: "advanced",
    description:
      "Pull-up fokus pada back strength, grip, dan penguatan lengan atas.",
    defaultSets: 4,
    defaultReps: "6-12 reps",
  },
  {
    id: "dumbbell-row",
    name: "Dumbbell Row",
    category: "equipment",
    muscleGroups: ["Otot punggung", "Otot tangan", "Otot bahu"],
    difficulty: "beginner",
    description:
      "Row unilateral untuk memperkuat punggung dan menstabilkan torso.",
    defaultSets: 3,
    defaultReps: "10-15 reps",
  },
  {
    id: "plank",
    name: "Plank",
    category: "bodyweight",
    muscleGroups: ["Otot perut", "Core", "Otot punggung"],
    difficulty: "beginner",
    description:
      "Isometric core drill untuk stabilitas, postur, dan daya tahan inti.",
    defaultSets: 3,
    defaultReps: "30-60 detik",
  },
  {
    id: "push-up",
    name: "Push Up",
    category: "bodyweight",
    muscleGroups: ["Otot dada", "Otot tangan", "Otot bahu"],
    difficulty: "intermediate",
    description:
      "Variasi bodyweight untuk dada, bahu, dan triceps dengan kontrol tubuh.",
    defaultSets: 4,
    defaultReps: "10-20 reps",
  },
  {
    id: "lunges",
    name: "Lunges",
    category: "bodyweight",
    muscleGroups: ["Otot kaki", "Glutes", "Otot paha"],
    difficulty: "beginner",
    description:
      "Latihan unilateral untuk kaki dan glute serta keseimbangan tubuh.",
    defaultSets: 3,
    defaultReps: "12 reps / sisi",
  },
  {
    id: "mountain-climber",
    name: "Mountain Climber",
    category: "bodyweight",
    muscleGroups: ["Otot perut", "Core", "Otot kaki"],
    difficulty: "intermediate",
    description:
      "Kombinasi kardio dan core untuk burn kalori dan stabilitas tubuh.",
    defaultSets: 3,
    defaultReps: "20-30 detik",
  },
  {
    id: "reverse-crunch",
    name: "Reverse Crunch",
    category: "bodyweight",
    muscleGroups: ["Otot perut", "Core"],
    difficulty: "beginner",
    description: "Target abs bawah dan kontrol tubuh saat menekuk pinggul.",
    defaultSets: 3,
    defaultReps: "12-15 reps",
  },
  {
    id: "shoulder-press",
    name: "Shoulder Press",
    category: "equipment",
    muscleGroups: ["Otot bahu", "Otot tangan", "Core"],
    difficulty: "intermediate",
    description:
      "Focus pada stabilitas bahu dan kekuatan lengan atas untuk performa overhead.",
    defaultSets: 4,
    defaultReps: "8-12 reps",
  },
  {
    id: "bent-over-row",
    name: "Bent-Over Row",
    category: "equipment",
    muscleGroups: ["Otot punggung", "Otot bahu", "Otot tangan"],
    difficulty: "intermediate",
    description:
      "Posterior chain strength builder untuk punggung dan grip yang lebih kuat.",
    defaultSets: 4,
    defaultReps: "8-10 reps",
  },
];

const getDifficultyBoost = (difficulty: Difficulty) => {
  switch (difficulty) {
    case "beginner":
      return 12;
    case "intermediate":
      return 22;
    default:
      return 34;
  }
};

export const getAiReward = (exercise: ExerciseItem) => {
  const base = exercise.category === "equipment" ? 45 : 32;
  const muscleBoost = exercise.muscleGroups.length * 6;
  const difficultyBoost = getDifficultyBoost(exercise.difficulty);
  const xp = base + muscleBoost + difficultyBoost;

  return {
    xp,
    label: `+${xp} XP`,
  };
};

export default function ExerciseScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { showAlert } = useAppAlert();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const muscleGroups: ("all" | MuscleGroup)[] = [
    "all",
    "Otot kaki",
    "Otot punggung",
    "Otot dada",
    "Otot perut",
    "Otot tangan",
    "Otot bahu",
    "Glutes",
    "Core",
  ];

  const muscleGroupLabels: Record<MuscleGroup, string> = {
    "Otot kaki": t("exercise.muscle.legs"),
    "Otot punggung": t("exercise.muscle.back"),
    "Otot dada": t("exercise.muscle.chest"),
    "Otot perut": t("exercise.muscle.abs"),
    "Otot tangan": t("exercise.muscle.arms"),
    "Otot bahu": t("exercise.muscle.shoulders"),
    Glutes: t("exercise.muscle.glutes"),
    "Otot paha": t("exercise.muscle.thighs"),
    Core: t("exercise.muscle.core"),
  };

  const categoryLabels: Record<"all" | EquipmentType, string> = {
    all: t("exercise.all"),
    equipment: t("exercise.withEquipment"),
    bodyweight: t("exercise.withoutEquipment"),
  };

  const difficultyLabels: Record<Difficulty, string> = {
    beginner: t("exercise.difficulty.beginner"),
    intermediate: t("exercise.difficulty.intermediate"),
    advanced: t("exercise.difficulty.advanced"),
  };

  const [selectedCategory, setSelectedCategory] = useState<
    "all" | EquipmentType
  >("all");
  const [selectedMuscle, setSelectedMuscle] = useState<"all" | MuscleGroup>(
    "all",
  );
  const [customName, setCustomName] = useState<string | null>(
    t("exercise.myWorkout"),
  );
  const [selectedForCustom, setSelectedForCustom] = useState<string[]>([]);
  const [customRoutines, setCustomRoutines] = useState<CustomRoutine[]>([]);
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [backendRoutineId, setBackendRoutineId] = useState<string | null>(null);
  const [tab, setTab] = useState<"katalog" | "routine">("katalog");
  const [showCreateRoutineModal, setShowCreateRoutineModal] = useState(false);

  const activeWorkout = useActiveWorkout();
  const history = useWorkoutHistory();
  const historySessions =
    history.data?.pages.flatMap((page) => page.sessions) ?? [];

  useEffect(() => {
    const loadPersistedData = async () => {
      const storedRoutines = await getStoredCustomRoutines();
      const storedActiveId = await getSelectedDailyRoutineId();

      // Ambil custom routine dari backend (1 routine per user)
      let backendRoutine: CustomRoutine | null = null;
      try {
        const backend = await customRoutineExerciseService.getOrCreate();
        if (backend) {
          backendRoutine = {
            id: backend.id,
            name: backend.name,
            exercises: backend.exercises,
            xpReward: backend.exercises.reduce((sum, ex) => {
              const exercise = exerciseCatalog.find(
                (entry) => entry.id === ex.exerciseId,
              );
              if (!exercise) return sum;
              return sum + getAiReward(exercise).xp;
            }, 0),
            createdAt: backend.createdAt,
            completedAt: backend.completedAt,
          };
          setBackendRoutineId(backend.id);
        }
      } catch (error) {
        console.warn("Failed to fetch custom routine from backend:", error);
      }

      const routineKey = (routine: {
        name: string;
        exercises: RoutineExercise[];
      }) => JSON.stringify([routine.name, routine.exercises]);

      const normalizedRoutines: CustomRoutine[] = [];
      const seenIds = new Set<string>();
      let resolvedActiveId = storedActiveId;

      storedRoutines.forEach((routine, index) => {
        const isLegacyBackendId = backendRoutine?.id === routine.id;
        const id = isLegacyBackendId
          ? `routine-${routine.createdAt}-${index}`
          : routine.id;
        if (seenIds.has(id)) return;
        if (isLegacyBackendId && resolvedActiveId === routine.id) {
          resolvedActiveId = id;
        }
        seenIds.add(id);
        normalizedRoutines.push(
          isLegacyBackendId ? { ...routine, id } : routine,
        );
      });

      const syncedRoutine =
        backendRoutine && backendRoutine.exercises.length > 0
          ? (normalizedRoutines.find(
              (routine) => routineKey(routine) === routineKey(backendRoutine),
            ) ?? {
              ...backendRoutine,
              id: `routine-backend-${backendRoutine.id}`,
            })
          : null;

      if (
        syncedRoutine &&
        !normalizedRoutines.some((routine) => routine.id === syncedRoutine.id)
      ) {
        normalizedRoutines.unshift(syncedRoutine);
      }

      if (
        !normalizedRoutines.some(
          (routine) => routine.id === resolvedActiveId,
        ) &&
        syncedRoutine
      ) {
        resolvedActiveId = syncedRoutine.id;
      }

      setCustomRoutines(normalizedRoutines);
      setBackendRoutineId(backendRoutine?.id ?? null);
      setActiveRoutineId(
        normalizedRoutines.some((routine) => routine.id === resolvedActiveId)
          ? resolvedActiveId
          : null,
      );
      setHasHydrated(true);
    };

    void loadPersistedData();
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    void saveCustomRoutines(customRoutines);
  }, [customRoutines, hasHydrated]);

  useEffect(() => {
    if (!hasHydrated) return;
    void setSelectedDailyRoutineId(activeRoutineId);
  }, [activeRoutineId, hasHydrated]);

  const { reload: reloadActiveWorkout } = activeWorkout;

  useFocusEffect(
    useCallback(() => {
      void reloadActiveWorkout();
    }, [reloadActiveWorkout]),
  );

  const handleToggleDailyRoutine = (routineId: string) => {
    if (routineId === activeRoutineId) {
      return;
    }

    const routine = customRoutines.find((item) => item.id === routineId);
    if (!routine) return;

    setActiveRoutineId(routineId);
    void customRoutineExerciseService
      .update({
        name: routine.name,
        exercises: routine.exercises as RoutineExerciseInput[],
      })
      .then((backendRoutine) => {
        if (backendRoutine) {
          setBackendRoutineId(backendRoutine.id);
        }
      })
      .catch((error) => {
        console.warn("Failed to sync custom routine to backend:", error);
        showError(t("exercise.syncError"), t("exercise.syncErrorMessage"));
      });
  };

  const handleDeleteCustomRoutine = (routineId: string) => {
    showAlert({
      title: t("exercise.deleteConfirm"),
      message: t("exercise.deleteConfirmMessage"),
      cancelText: t("common.cancel"),
      confirmText: t("exercise.delete"),
      confirmVariant: "danger",
      onConfirm: async () => {
        const wasActive = activeRoutineId === routineId;
        setCustomRoutines((current) =>
          current.filter((routine) => routine.id !== routineId),
        );
        if (wasActive) {
          setActiveRoutineId(null);
        }
        if (wasActive && backendRoutineId) {
          setBackendRoutineId(null);
          try {
            await customRoutineExerciseService.delete();
          } catch (error) {
            console.warn(
              "Failed to delete custom routine from backend:",
              error,
            );
            showError(t("exercise.syncError"), t("exercise.syncErrorMessage"));
          }
        }
      },
    });
  };

  const filteredExercises = useMemo(() => {
    return exerciseCatalog.filter((exercise) => {
      const matchesCategory =
        selectedCategory === "all" || exercise.category === selectedCategory;
      const matchesMuscle =
        selectedMuscle === "all" ||
        exercise.muscleGroups.includes(selectedMuscle as MuscleGroup);

      return matchesCategory && matchesMuscle;
    });
  }, [selectedCategory, selectedMuscle]);

  const handleCreateCustomRoutine = (items?: RoutineExercise[]) => {
    const exercises = (items ?? []).filter((item) =>
      exerciseCatalog.some((exercise) => exercise.id === item.exerciseId),
    );
    if (!exercises.length) {
      return false;
    }

    const routineReward = exercises.reduce((sum, item) => {
      const exercise = exerciseCatalog.find(
        (entry) => entry.id === item.exerciseId,
      );
      if (!exercise) return sum;
      return sum + getAiReward(exercise).xp;
    }, 0);

    const nextRoutine: CustomRoutine = {
      id: `routine-${Date.now()}`,
      name:
        customName?.trim() ||
        t("exercise.workoutNumber", { n: customRoutines.length + 1 }),
      exercises,
      xpReward: routineReward,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    setCustomRoutines((current) => [nextRoutine, ...current]);
    setSelectedForCustom([]);
    setCustomName(t("exercise.myWorkout"));
    setActiveRoutineId(nextRoutine.id);
    showSuccess(t("workout.saved"));

    // Sync ke backend (1 routine per user)
    void customRoutineExerciseService
      .update({
        name: nextRoutine.name,
        exercises: nextRoutine.exercises as RoutineExerciseInput[],
      })
      .then((backendRoutine) => {
        if (backendRoutine) {
          setBackendRoutineId(backendRoutine.id);
        }
      })
      .catch((error) => {
        console.warn("Failed to sync custom routine to backend:", error);
        showError(t("exercise.syncError"), t("exercise.syncErrorMessage"));
      });

    return true;
  };

  const handleRoutineFromModal = (items: RoutineExercise[]) => {
    if (handleCreateCustomRoutine(items)) {
      setShowCreateRoutineModal(false);
    }
  };

  const totalReward = filteredExercises.reduce(
    (sum, item) => sum + getAiReward(item).xp,
    0,
  );

  const goTo = (href: string) => (router.push as (href: string) => void)(href);

  const activeRoutine =
    customRoutines.find((routine) => routine.id === activeRoutineId) ?? null;

  const startDailyRoutine = async () => {
    if (!activeRoutine) return;

    if (activeRoutineId === null) {
      return;
    }

    if (customRoutines.length === 0) {
      Toast.show({
        type: "error",
        text1: t("exercise.createCustomRoutineFirst"),
        text2: t("exercise.createCustomRoutineFirst"),
      });
      return;
    }

    const initialEntries = activeRoutine.exercises.flatMap((item) => {
      const exercise = exerciseCatalog.find(
        (entry) => entry.id === item.exerciseId,
      );
      return exercise
        ? [
            {
              exerciseId: exercise.id,
              exerciseName: exercise.name,
              sets: item.sets,
              reps: item.reps,
              weightKg: item.weightKg,
            },
          ]
        : [];
    });
    await activeWorkout.start(activeRoutine.id, initialEntries);
    goTo("/private/workout/active");
  };

  const tabs = [
    { key: "katalog", label: t("exercise.tabKatalog") },
    { key: "routine", label: t("exercise.tabRoutine") },
    // { key: "riwayat", label: t("exercise.tabRiwayat") },
  ] as const;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View>
        <Text style={styles.title}>{t("exercise.title")}</Text>
        <Text style={styles.hint}>{t("exercise.subtitle")}</Text>
      </View>

      {/* Aksi utama: mulai daily routine */}
      <View style={styles.startBlock}>
        <Pressable
          onPress={
            activeWorkout.draft
              ? () => goTo("/private/workout/active")
              : startDailyRoutine
          }
          disabled={!activeWorkout.draft && !activeRoutine}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              opacity:
                !activeWorkout.draft && !activeRoutine
                  ? 0.4
                  : pressed
                    ? 0.7
                    : 1,
            },
          ]}
        >
          <Text style={styles.primaryButtonText}>
            {t("workout.startDailyRoutine")}
          </Text>
        </Pressable>
        {!activeWorkout.draft && !activeRoutine ? (
          <Text style={[styles.hint, { marginTop: spacing.xs }]}>
            {t("workout.dailyRoutineHint")}
          </Text>
        ) : null}
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {tabs.map(({ key, label }) => {
          const isActive = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={[styles.tab, isActive && styles.tabActive]}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* ───────── KATALOG ───────── */}
      {tab === "katalog" && (
        <>
          <View style={styles.filterBlock}>
            <Text style={styles.eyebrow}>{t("exercise.category")}</Text>
            <View style={styles.chipRow}>
              {(["all", "equipment", "bodyweight"] as const).map((option) => {
                const active = selectedCategory === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setSelectedCategory(option)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {categoryLabels[option]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.filterBlock}>
            <Text style={styles.eyebrow}>{t("exercise.targetMuscle")}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -spacing.md }}
              contentContainerStyle={[
                styles.chipRow,
                { paddingHorizontal: spacing.md },
              ]}
            >
              {muscleGroups.map((muscle) => {
                const active = selectedMuscle === muscle;
                return (
                  <Pressable
                    key={muscle}
                    onPress={() => setSelectedMuscle(muscle)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {muscle === "all"
                        ? t("exercise.all")
                        : muscleGroupLabels[muscle]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.section}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>
                {t("exercise.exerciseList")}
              </Text>
              <Text style={styles.mono}>{totalReward} XP</Text>
            </View>

            {filteredExercises.map((exercise, index) => {
              const reward = getAiReward(exercise);

              return (
                <View
                  key={exercise.id}
                  style={[styles.row, index > 0 && styles.rowDivider]}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.exerciseName}>{exercise.name}</Text>
                      <Text style={styles.eyebrow}>
                        {categoryLabels[exercise.category]} ·{" "}
                        {difficultyLabels[exercise.difficulty]}
                      </Text>
                    </View>
                    <Text style={styles.mono}>{reward.label}</Text>
                  </View>

                  <Text style={styles.description}>{exercise.description}</Text>

                  <Text style={[styles.eyebrow, { marginTop: spacing.sm }]}>
                    {exercise.muscleGroups
                      .map((muscle) => muscleGroupLabels[muscle])
                      .join(" · ")}
                  </Text>
                  <Text style={styles.eyebrow}>
                    {exercise.defaultSets} {t("exercise.sets")} ·{" "}
                    {exercise.defaultReps}
                  </Text>

                  <View style={[styles.rowBetween, { marginTop: spacing.sm }]}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("exercise.progress")}
                      onPress={() =>
                        goTo(
                          `/private/workout/progress/${exercise.id}?name=${encodeURIComponent(exercise.name)}`,
                        )
                      }
                      style={styles.iconButton}
                    >
                      <MaterialCommunityIcons
                        name="chart-line"
                        size={20}
                        color={theme.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}

      {/* ───────── ROUTINE ───────── */}
      {tab === "routine" && (
        <>
          <RoutineTab
            activeRoutineId={activeRoutineId}
            customName={customName}
            customRoutines={customRoutines}
            handleCreateCustomRoutine={handleCreateCustomRoutine}
            handleDeleteCustomRoutine={handleDeleteCustomRoutine}
            handleToggleDailyRoutine={handleToggleDailyRoutine}
            selectedForCustom={selectedForCustom}
            setCustomName={setCustomName}
            setShowCreateRoutineModal={setShowCreateRoutineModal}
            i18nIsDynamicList
          />
        </>
      )}

      {/* ───────── RIWAYAT ───────── */}
      {/* {tab === "riwayat" && (
        <View style={styles.section}>
          {history.isPending ? (
            <Text style={styles.hint}>{t("common.loading")}</Text>
          ) : historySessions.length === 0 ? (
            <Text style={[styles.hint, styles.empty]}>
              {t("workout.historyEmpty")}
            </Text>
          ) : (
            <>
              {historySessions.map((item) => (
                <Pressable
                  key={item?.id}
                  onPress={() => goTo(`/private/workout/detail/${item?.id}`)}
                  style={({ pressed }) => [
                    styles.historyRow,
                    { borderColor: theme.border, opacity: pressed ? 0.6 : 1 },
                  ]}
                >
                  <View style={styles.historyMain}>
                    <Text style={styles.historyDate}>
                      {new Date(item?.endedAt).toLocaleDateString()}
                    </Text>
                    <Text style={styles.historyMeta}>
                      {item?.entries?.length} exercises ·{" "}
                      {Math.floor(item?.durationSec / 60)} min ·{" "}
                      {item?.totalVolumeKg?.toFixed(1)} kg · +{item?.xpEarned}{" "}
                      XP
                    </Text>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={18}
                    color={theme.textHint}
                  />
                </Pressable>
              ))}
              {history.hasNextPage ? (
                <Pressable
                  onPress={() => void history.fetchNextPage()}
                  disabled={history.isFetchingNextPage}
                  style={({ pressed }) => [
                    styles.loadMore,
                    { opacity: pressed ? 0.6 : 1 },
                  ]}
                >
                  <Text style={styles.loadMoreText}>
                    {history.isFetchingNextPage
                      ? t("common.loading")
                      : t("common.loadMore")}
                  </Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      )} */}
      <CustomRoutineExercisePicker
        visible={showCreateRoutineModal}
        onClose={() => setShowCreateRoutineModal(false)}
        onSelectExercises={handleRoutineFromModal}
      />
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingTop: 50,
      paddingHorizontal: spacing.md,
      paddingBottom: 100,
    },
    rowBetween: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    title: {
      color: theme.text,
      fontSize: fontSize.xl,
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
    mono: {
      color: theme.textSecondary,
      fontFamily: Fonts.mono,
      fontSize: fontSize.sm,
      fontVariant: ["tabular-nums"],
    },

    startBlock: {
      marginTop: spacing.lg,
    },
    primaryButton: {
      height: 48,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.text,
    },
    primaryButtonText: {
      color: theme.textInverse,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    secondaryButton: {
      height: 48,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    secondaryButtonActive: {
      backgroundColor: theme.text,
      borderColor: theme.text,
    },
    secondaryButtonText: {
      color: theme.text,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
    },

    tabs: {
      flexDirection: "row",
      marginTop: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    tab: {
      flex: 1,
      alignItems: "center",
      paddingVertical: spacing.sm + 2,
      marginBottom: -StyleSheet.hairlineWidth,
      borderBottomWidth: 2,
      borderColor: "transparent",
    },
    tabActive: {
      borderColor: theme.text,
    },
    tabText: {
      fontSize: fontSize.md,
      fontWeight: fontWeight.regular,
      color: theme.textHint,
    },
    tabTextActive: {
      fontWeight: fontWeight.semibold,
      color: theme.text,
    },

    filterBlock: {
      marginTop: spacing.md,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: spacing.sm,
      marginTop: spacing.xs + 2,
    },
    chip: {
      height: 32,
      paddingHorizontal: spacing.md - 4,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
      justifyContent: "center",
    },
    chipActive: {
      borderColor: theme.text,
    },
    chipText: {
      fontSize: fontSize.sm,
      color: theme.textSecondary,
    },
    chipTextActive: {
      color: theme.text,
      fontWeight: fontWeight.semibold,
    },

    section: {
      marginTop: spacing.lg,
    },
    sectionTitle: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },

    row: {
      paddingVertical: spacing.md,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    historyRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      borderWidth: 1,
      borderRadius: radius.lg,
      padding: spacing.md,
      marginTop: spacing.sm,
    },
    historyMain: {
      flex: 1,
      gap: spacing.xs,
    },
    historyDate: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    historyMeta: {
      color: theme.textSecondary,
      fontSize: fontSize.sm,
      fontVariant: ["tabular-nums"],
    },
    loadMore: {
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      marginTop: spacing.sm,
    },
    loadMoreText: {
      color: theme.textSecondary,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
    },
    exerciseName: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
    description: {
      marginTop: spacing.xs + 2,
      color: theme.textSecondary,
      fontSize: fontSize.sm,
      lineHeight: 18,
    },
    smallButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      height: 32,
      paddingHorizontal: spacing.md - 4,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: theme.border,
    },
    smallButtonActive: {
      backgroundColor: theme.text,
      borderColor: theme.text,
    },
    smallButtonText: {
      color: theme.text,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
    },
    iconButton: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },

    input: {
      marginTop: spacing.sm,
      height: 48,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      paddingHorizontal: spacing.md,
      color: theme.text,
      fontSize: fontSize.md,
    },
    tag: {
      paddingVertical: 4,
      paddingHorizontal: spacing.sm + 2,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: theme.border,
    },
    tagText: {
      color: theme.textSecondary,
      fontSize: fontSize.xs,
    },
    empty: {
      paddingVertical: spacing.lg,
      textAlign: "center",
    },

    /* Modal Styles */
  });
