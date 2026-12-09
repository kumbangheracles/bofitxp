import { AppTheme } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[theme.primary, theme.primaryHover]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroHeader}>
            <View style={styles.iconWrap}>
              <MaterialCommunityIcons
                name="dumbbell"
                size={26}
                color={theme.surface}
              />
            </View>

            <View style={styles.heroTextWrap}>
              <Text style={styles.heroTitle}>{t("exercise.title")}</Text>
              <Text style={styles.heroSubtitle}>{t("exercise.subtitle")}</Text>
            </View>
          </View>

          <View style={styles.rewardSummary}>
            <Text style={styles.rewardLabel}>
              {t("exercise.aiRewardActive")}
            </Text>
            <Text style={styles.rewardValue}>{totalReward} XP</Text>
          </View>
        </LinearGradient>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t("exercise.category")}</Text>
          <View style={styles.filterRow}>
            {(["all", "equipment", "bodyweight"] as const).map((option) => (
              <Pressable
                key={option}
                onPress={() => setSelectedCategory(option)}
                style={[
                  styles.filterChip,
                  selectedCategory === option && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedCategory === option && styles.filterChipTextActive,
                  ]}
                >
                  {categoryLabels[option]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t("exercise.targetMuscle")}</Text>
          <View style={styles.filterRowWrap}>
            {muscleGroups.map((muscle) => {
              const active = selectedMuscle === muscle;
              return (
                <Pressable
                  key={muscle}
                  onPress={() => setSelectedMuscle(muscle)}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      active && styles.filterPillTextActive,
                    ]}
                  >
                    {muscle === "all"
                      ? t("exercise.all")
                      : muscleGroupLabels[muscle]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t("exercise.exerciseList")}</Text>

          {filteredExercises.map((exercise) => {
            const reward = getAiReward(exercise);
            const isSelected = selectedForCustom.includes(exercise.id);

            return (
              <View key={exercise.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleWrap}>
                    <Text style={styles.exerciseName}>{exercise.name}</Text>
                    <Text style={styles.exerciseType}>
                      {categoryLabels[exercise.category]}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => handleToggleCustomExercise(exercise.id)}
                    style={[
                      styles.toggleButton,
                      isSelected && styles.toggleButtonActive,
                    ]}
                  >
                    <Text style={styles.toggleButtonText}>
                      {isSelected ? t("exercise.selected") : t("exercise.add")}
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.exerciseDescription}>
                  {exercise.description}
                </Text>

                <View style={styles.muscleRow}>
                  {exercise.muscleGroups.map((muscle) => (
                    <View
                      key={`${exercise.id}-${muscle}`}
                      style={styles.muscleChip}
                    >
                      <Text style={styles.muscleChipText}>{muscle}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    {t("exercise.level")}:{" "}
                    {difficultyLabels[exercise.difficulty]}
                  </Text>
                  <Text style={styles.metaText}>
                    {exercise.defaultSets} {t("exercise.sets")} ·{" "}
                    {exercise.defaultReps}
                  </Text>
                </View>

                <View style={styles.rewardRow}>
                  <Text style={styles.rewardChipText}>
                    {t("exercise.aiReward")}
                  </Text>
                  <Text style={styles.rewardChipValue}>{reward.label}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t("exercise.customWorkout")}</Text>

          <TextInput
            value={customName}
            onChangeText={setCustomName}
            placeholder={t("exercise.customWorkoutName")}
            placeholderTextColor={theme.textHint}
            style={styles.input}
          />

          <View style={styles.customSelection}>
            {selectedForCustom.length ? (
              selectedForCustom.map((id) => {
                const item = exerciseCatalog.find(
                  (exercise) => exercise.id === id,
                );

                if (!item) return null;

                return (
                  <View key={id} style={styles.customTag}>
                    <Text style={styles.customTagText}>{item.name}</Text>
                  </View>
                );
              })
            ) : (
              <Text style={styles.emptyText}>
                {t("exercise.selectExercise")}
              </Text>
            )}
          </View>

          <Pressable
            onPress={handleCreateCustomRoutine}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>
              {t("exercise.createCustomRoutine")}
            </Text>
          </Pressable>
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>{t("exercise.savedRoutines")}</Text>
          {customRoutines.length === 0 ? (
            <>
              {" "}
              <View
                style={{
                  padding: 20,
                  borderRadius: 16,
                  // borderColor: theme.textHint,
                  borderWidth: 1,
                  backgroundColor: theme.background,
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <MaterialCommunityIcons
                  color={theme.textHint}
                  name="inbox-outline"
                  size={24}
                />
                <Text style={{ color: theme.textHint }}>
                  {t("exercise.noCustomQuestAvailble")}
                </Text>
              </View>
            </>
          ) : (
            <>
              {" "}
              {customRoutines.map((routine) => {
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

                return (
                  <View key={routine.id} style={styles.routineCard}>
                    <View style={styles.routineHeader}>
                      <Text style={styles.routineTitle}>{routine.name}</Text>
                      <Text style={styles.routineXp}>+{routineReward} XP</Text>
                      <MaterialCommunityIcons
                        name="delete"
                        size={18}
                        color={theme.textHint}
                        onPress={(e: any) => {
                          e.stopPropagation();
                          handleDeleteCustomRoutine(routine.id);
                        }}
                      />
                    </View>

                    <View style={styles.muscleRow}>
                      {routine.exercises.map((exerciseId) => {
                        const item = exerciseCatalog.find(
                          (exercise) => exercise.id === exerciseId,
                        );

                        if (!item) return null;

                        return (
                          <View
                            key={`${routine.id}-${exerciseId}`}
                            style={styles.muscleChip}
                          >
                            <Text style={styles.muscleChipText}>
                              {item.name}
                            </Text>
                          </View>
                        );
                      })}
                    </View>

                    <Pressable
                      disabled={!!routine.completedAt}
                      onPress={() => handleToggleDailyRoutine(routine.id)}
                      style={[
                        styles.secondaryButton,
                        isActive && styles.secondaryButtonActive,
                        routine.completedAt && styles.secondaryButtonDisabled,
                      ]}
                    >
                      <Text style={styles.secondaryButtonText}>
                        {routine.completedAt ? (
                          <> {t("quests.customCompleted")}</>
                        ) : isActive ? (
                          <> {t("exercise.dailyActive")}</>
                        ) : (
                          <> {t("exercise.useAsDaily")}</>
                        )}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </>
          )}
        </View>

        {activeWorkout.draft ? (
          <Pressable
            onPress={() =>
              (router.push as (href: string) => void)("/private/workout/active")
            }
            style={[styles.primaryButton, { marginBottom: 12 }]}
          >
            <Text style={styles.primaryButtonText}>
              {t("exercise.continueWorkout")}
            </Text>
          </Pressable>
        ) : (
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
            <Pressable
              onPress={() => {
                activeWorkout.start(null);
                (router.push as (href: string) => void)(
                  "/private/workout/active",
                );
              }}
              style={[styles.primaryButton, { flex: 1 }]}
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
                (router.push as (href: string) => void)(
                  "/private/workout/active",
                );
              }}
              style={[styles.secondaryButton, { flex: 1 }]}
            >
              <Text style={styles.secondaryButtonText}>
                {t("exercise.startFromRoutine")}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: 16,
      paddingVertical: 16,
      paddingBottom: 100,
    },
    heroCard: {
      borderRadius: 24,
      padding: 18,
      marginBottom: 18,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
      elevation: 6,
    },
    heroHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    iconWrap: {
      width: 52,
      height: 52,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.18)",
    },
    heroTextWrap: {
      flex: 1,
    },
    heroTitle: {
      fontSize: 28,
      fontWeight: "700",
      color: theme.surface,
    },
    heroSubtitle: {
      marginTop: 4,
      fontSize: 13,
      color: "rgba(255,255,255,0.8)",
    },
    rewardSummary: {
      marginTop: 18,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 12,
      borderRadius: 14,
      backgroundColor: "rgba(255,255,255,0.14)",
    },
    rewardLabel: {
      fontSize: 12,
      color: "rgba(255,255,255,0.8)",
      fontWeight: "600",
    },
    rewardValue: {
      fontSize: 18,
      fontWeight: "700",
      color: theme.surface,
    },
    sectionWrap: {
      marginBottom: 18,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: theme.text,
      marginBottom: 10,
    },
    filterRow: {
      flexDirection: "row",
      gap: 10,
    },
    filterChip: {
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.surfaceAlt,
      borderWidth: 1,
      borderColor: theme.border,
    },
    filterChipActive: {
      backgroundColor: theme.primarySoft,
      borderColor: theme.primary,
    },
    filterChipText: {
      fontSize: 12,
      fontWeight: "600",
      color: theme.textSecondary,
    },
    filterChipTextActive: {
      color: theme.primary,
    },
    filterRowWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    filterPill: {
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surfaceAlt,
    },
    filterPillActive: {
      backgroundColor: theme.primarySoft,
      borderColor: theme.primary,
    },
    filterPillText: {
      fontSize: 12,
      fontWeight: "600",
      color: theme.textSecondary,
    },
    filterPillTextActive: {
      color: theme.primary,
    },
    card: {
      backgroundColor: theme.surfaceAlt,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 12,
    },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: 12,
    },
    cardTitleWrap: {
      flex: 1,
    },
    exerciseName: {
      fontSize: 18,
      fontWeight: "700",
      color: theme.text,
      marginBottom: 4,
    },
    exerciseType: {
      fontSize: 11,
      color: theme.textHint,
      fontWeight: "600",
    },
    toggleButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: theme.elevated,
      borderWidth: 1,
      borderColor: theme.border,
    },
    toggleButtonActive: {
      backgroundColor: theme.primarySoft,
      borderColor: theme.primary,
    },
    toggleButtonText: {
      fontSize: 11,
      fontWeight: "700",
      color: theme.text,
    },
    exerciseDescription: {
      fontSize: 13,
      color: theme.textSecondary,
      marginTop: 10,
      lineHeight: 18,
    },
    muscleRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 12,
    },
    muscleChip: {
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.primary,
    },
    muscleChipText: {
      fontSize: 10,
      fontWeight: "700",
      color: theme.primaryLabel,
    },
    metaRow: {
      marginTop: 14,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 10,
    },
    metaText: {
      fontSize: 11,
      color: theme.textHint,
      fontWeight: "600",
    },
    rewardRow: {
      marginTop: 16,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.border,
    },
    rewardChipText: {
      fontSize: 11,
      color: theme.textHint,
      fontWeight: "700",
    },
    rewardChipValue: {
      fontSize: 13,
      fontWeight: "700",
      color: theme.xp,
    },
    input: {
      backgroundColor: theme.surfaceAlt,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: theme.text,
      fontSize: 14,
      marginBottom: 12,
    },
    customSelection: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      minHeight: 34,
      marginBottom: 12,
    },
    customTag: {
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.primary,
    },
    customTagText: {
      fontSize: 11,
      fontWeight: "600",
      color: theme.primaryLabel,
    },
    emptyText: {
      fontSize: 12,
      color: theme.textHint,
      fontStyle: "italic",
    },
    primaryButton: {
      backgroundColor: theme.primary,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryButtonText: {
      color: theme.surface,
      fontSize: 14,
      fontWeight: "700",
    },
    routineCard: {
      backgroundColor: theme.surfaceAlt,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 10,
    },
    routineHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 10,
      marginBottom: 8,
    },
    routineTitle: {
      fontSize: 15,
      fontWeight: "700",
      color: theme.text,
      flex: 1,
    },
    routineXp: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.xp,
    },
    secondaryButton: {
      marginTop: 12,
      borderRadius: 10,
      paddingVertical: 10,
      alignItems: "center",
      backgroundColor: theme.elevated,
      borderWidth: 1,
      borderColor: theme.border,
    },
    secondaryButtonActive: {
      backgroundColor: theme.primarySoft,
      borderColor: theme.primary,
    },
    secondaryButtonText: {
      fontSize: 12,
      fontWeight: "700",
      color: theme.text,
    },
    secondaryButtonDisabled: {
      backgroundColor: theme.background,
      borderColor: theme.border,
      opacity: 0.5,
    },
  });
