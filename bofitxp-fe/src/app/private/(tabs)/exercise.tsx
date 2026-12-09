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
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { showError } from "@/utils/toast";
import {
  CustomRoutine,
  getSelectedDailyRoutineId,
  getStoredCustomRoutines,
  saveCustomRoutines,
  setSelectedDailyRoutineId,
} from "@/utils/custom-routine";
import { router } from "expo-router";
import { useActiveWorkout } from "@/hooks/use-active-workout";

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

const exerciseCatalog: ExerciseItem[] = [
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

const getAiReward = (exercise: ExerciseItem) => {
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
  const styles = useMemo(() => createStyles(theme), [theme]);

  const muscleGroups: Array<"all" | MuscleGroup> = [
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
  const [customName, setCustomName] = useState(t("exercise.myWorkout"));
  const [selectedForCustom, setSelectedForCustom] = useState<string[]>([
    "barbell-squat",
    "plank",
  ]);
  const [customRoutines, setCustomRoutines] = useState<CustomRoutine[]>([]);
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [tab, setTab] = useState<"katalog" | "routine" | "riwayat">("katalog");

  const activeWorkout = useActiveWorkout();

  useEffect(() => {
    const loadPersistedData = async () => {
      const storedRoutines = await getStoredCustomRoutines();
      const storedActiveId = await getSelectedDailyRoutineId();

      setCustomRoutines(storedRoutines);
      setActiveRoutineId(storedActiveId);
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

  useEffect(() => {
    if (!activeRoutineId) return;

    if (!customRoutines.some((routine) => routine.id === activeRoutineId)) {
      setActiveRoutineId(null);
    }
  }, [activeRoutineId, customRoutines]);

  const handleToggleDailyRoutine = (routineId: string) => {
    const routine = customRoutines.find((r) => r.id === routineId);
    if (routine?.completedAt) {
      showError(t("quests.customCompleted"));
      return;
    }
    setActiveRoutineId((current) => {
      if (current === routineId) return null;
      return routineId;
    });
  };

  const handleDeleteCustomRoutine = (routineId: string) => {
    Alert.alert(
      t("exercise.deleteConfirm"),
      t("exercise.deleteConfirmMessage"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("exercise.delete"),
          style: "destructive",
          onPress: () => {
            setCustomRoutines((current) =>
              current.filter((routine) => routine.id !== routineId),
            );
            if (activeRoutineId === routineId) {
              setActiveRoutineId(null);
            }
          },
        },
      ],
    );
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

  const handleToggleCustomExercise = (exerciseId: string) => {
    setSelectedForCustom((current) => {
      if (current.includes(exerciseId)) {
        return current.filter((item) => item !== exerciseId);
      }

      return [...current, exerciseId];
    });
  };

  const handleCreateCustomRoutine = () => {
    if (!selectedForCustom.length) {
      return;
    }

    const routineReward = selectedForCustom.reduce((sum, id) => {
      const exercise = exerciseCatalog.find((item) => item.id === id);
      if (!exercise) return sum;
      return sum + getAiReward(exercise).xp;
    }, 0);

    const nextRoutine: CustomRoutine = {
      id: `routine-${Date.now()}`,
      name:
        customName.trim() ||
        t("exercise.workoutNumber", { n: customRoutines.length + 1 }),
      exercises: selectedForCustom,
      xpReward: routineReward,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    setCustomRoutines((current) => [nextRoutine, ...current]);
    setSelectedForCustom([]);
    setCustomName(t("exercise.myWorkout"));
    setActiveRoutineId(nextRoutine.id);
  };

  const totalReward = filteredExercises.reduce(
    (sum, item) => sum + getAiReward(item).xp,
    0,
  );

  const goTo = (href: string) => (router.push as (href: string) => void)(href);

  const tabs = [
    { key: "katalog", label: t("exercise.tabKatalog") },
    { key: "routine", label: t("exercise.tabRoutine") },
    { key: "riwayat", label: t("exercise.tabRiwayat") },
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

      {/* Aksi utama: mulai workout */}
      <View style={styles.startBlock}>
        {activeWorkout.draft ? (
          <Pressable
            onPress={() => goTo("/private/workout/active")}
            style={({ pressed }) => [
              styles.primaryButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={styles.primaryButtonText}>
              {t("exercise.continueWorkout")}
            </Text>
          </Pressable>
        ) : (
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Pressable
              onPress={() => {
                activeWorkout.start(null);
                goTo("/private/workout/active");
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                { flex: 1, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {t("exercise.startEmptyWorkout")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                const routine = customRoutines.find(
                  (item) => item.id === activeRoutineId,
                );
                const initialEntries =
                  routine?.exercises
                    .map((exerciseId) =>
                      exerciseCatalog.find(
                        (exercise) => exercise.id === exerciseId,
                      ),
                    )
                    .filter((item): item is ExerciseItem => Boolean(item))
                    .map((item) => ({
                      exerciseId: item.id,
                      exerciseName: item.name,
                    })) ?? [];

                activeWorkout.start(routine?.id ?? null, initialEntries);
                goTo("/private/workout/active");
              }}
              style={({ pressed }) => [
                styles.secondaryButton,
                { flex: 1, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={styles.secondaryButtonText}>
                {t("exercise.startFromRoutine")}
              </Text>
            </Pressable>
          </View>
        )}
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
              const isSelected = selectedForCustom.includes(exercise.id);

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
                      onPress={() => handleToggleCustomExercise(exercise.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.smallButton,
                        isSelected && styles.smallButtonActive,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={isSelected ? "check" : "plus"}
                        size={14}
                        color={isSelected ? theme.textInverse : theme.text}
                      />
                      <Text
                        style={[
                          styles.smallButtonText,
                          isSelected && { color: theme.textInverse },
                        ]}
                      >
                        {isSelected
                          ? t("exercise.selected")
                          : t("exercise.add")}
                      </Text>
                    </Pressable>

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
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {t("exercise.customWorkout")}
            </Text>

            <TextInput
              value={customName}
              onChangeText={setCustomName}
              placeholder={t("exercise.customWorkoutName")}
              placeholderTextColor={theme.textHint}
              style={styles.input}
            />

            <View style={styles.chipRow}>
              {selectedForCustom.length ? (
                selectedForCustom.map((id) => {
                  const item = exerciseCatalog.find(
                    (exercise) => exercise.id === id,
                  );
                  if (!item) return null;

                  return (
                    <View key={id} style={styles.tag}>
                      <Text style={styles.tagText}>{item.name}</Text>
                    </View>
                  );
                })
              ) : (
                <Text style={styles.hint}>{t("exercise.selectExercise")}</Text>
              )}
            </View>

            <Pressable
              onPress={handleCreateCustomRoutine}
              disabled={!selectedForCustom.length}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  marginTop: spacing.md,
                  opacity: !selectedForCustom.length ? 0.4 : pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {t("exercise.createCustomRoutine")}
              </Text>
            </Pressable>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {t("exercise.savedRoutines")}
            </Text>

            {customRoutines.length === 0 ? (
              <Text style={[styles.hint, styles.empty]}>
                {t("exercise.noCustomQuestAvailble")}
              </Text>
            ) : (
              customRoutines.map((routine, index) => {
                const isActive = activeRoutineId === routine.id;
                const routineReward = routine.exercises.reduce(
                  (sum, exerciseId) => {
                    const item = exerciseCatalog.find(
                      (exercise) => exercise.id === exerciseId,
                    );
                    if (!item) return sum;
                    return sum + getAiReward(item).xp;
                  },
                  0,
                );
                const names = routine.exercises
                  .map(
                    (exerciseId) =>
                      exerciseCatalog.find(
                        (exercise) => exercise.id === exerciseId,
                      )?.name,
                  )
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <View
                    key={routine.id}
                    style={[styles.row, index > 0 && styles.rowDivider]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.exerciseName, { flex: 1 }]}>
                        {routine.name}
                      </Text>
                      <Text style={styles.mono}>+{routineReward} XP</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t("exercise.delete")}
                        onPress={() => handleDeleteCustomRoutine(routine.id)}
                        style={styles.iconButton}
                      >
                        <MaterialCommunityIcons
                          name="trash-can-outline"
                          size={20}
                          color={theme.textHint}
                        />
                      </Pressable>
                    </View>

                    <Text style={styles.description}>{names}</Text>

                    <Pressable
                      disabled={!!routine.completedAt}
                      onPress={() => handleToggleDailyRoutine(routine.id)}
                      style={[
                        styles.secondaryButton,
                        { marginTop: spacing.sm },
                        isActive && styles.secondaryButtonActive,
                        !!routine.completedAt && { opacity: 0.4 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.secondaryButtonText,
                          isActive && { color: theme.textInverse },
                        ]}
                      >
                        {routine.completedAt
                          ? t("quests.customCompleted")
                          : isActive
                            ? t("exercise.dailyActive")
                            : t("exercise.useAsDaily")}
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
        </>
      )}

      {/* ───────── RIWAYAT ───────── */}
      {tab === "riwayat" && (
        <View style={styles.section}>
          <Pressable
            onPress={() => goTo("/private/workout/history")}
            style={({ pressed }) => [
              styles.linkRow,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <MaterialCommunityIcons
              name="history"
              size={20}
              color={theme.textSecondary}
            />
            <Text style={styles.linkRowText}>{t("exercise.viewHistory")}</Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={theme.textHint}
            />
          </Pressable>
        </View>
      )}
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

    linkRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      minHeight: 56,
    },
    linkRowText: {
      flex: 1,
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
  });
