import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import {
  AppTheme,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";
import { RoutineExercise } from "@/utils/custom-routine";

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

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelectExercises: (exercises: RoutineExercise[]) => void;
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

const parseDefaultReps = (text: string) => {
  const match = text.match(/\d+/);
  return match ? Math.max(1, Number(match[0])) : 10;
};

const toTarget = (exercise: ExerciseItem): RoutineExercise => ({
  exerciseId: exercise.id,
  sets: Math.max(1, exercise.defaultSets || 3),
  reps: parseDefaultReps(exercise.defaultReps),
  weightKg: 0,
});

type ConfigFieldProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  styles: ReturnType<typeof createStyles>;
  placeholderColor: string;
  decimal?: boolean;
};

function ConfigField({
  label,
  value,
  onChange,
  styles,
  placeholderColor,
  decimal = false,
}: ConfigFieldProps) {
  const handleChange = (raw: string) => {
    let next = raw.replace(",", ".");
    next = decimal ? next.replace(/[^0-9.]/g, "") : next.replace(/[^0-9]/g, "");
    const firstDot = next.indexOf(".");
    if (firstDot !== -1) {
      next =
        next.slice(0, firstDot + 1) +
        next.slice(firstDot + 1).replace(/\./g, "");
    }
    onChange(Number(next) || 0);
  };

  return (
    <View style={styles.configField}>
      <Text style={styles.configLabel}>{label}</Text>
      <TextInput
        defaultValue={value === 0 ? "" : String(value)}
        onChangeText={handleChange}
        keyboardType={decimal ? "decimal-pad" : "number-pad"}
        placeholder="0"
        placeholderTextColor={placeholderColor}
        selectTextOnFocus
        style={styles.configInput}
      />
    </View>
  );
}

export default function CustomRoutineExercisePicker({
  visible,
  onClose,
  onSelectExercises,
}: Props) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [selectedCategory, setSelectedCategory] = useState<
    "all" | EquipmentType
  >("all");
  const [selectedMuscle, setSelectedMuscle] = useState<"all" | MuscleGroup>(
    "all",
  );
  const [selected, setSelected] = useState<RoutineExercise[]>([]);

  const muscleGroups: ("all" | MuscleGroup)[] = [
    "all",
    "Otot kaki",
    "Otot punggung",
    "Otot dada",
    "Otot perut",
    "Otot tangan",
    "Otot bahu",
    "Glutes",
    "Otot paha",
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

  const filteredExercises = useMemo(() => {
    return exerciseCatalog.filter((exercise) => {
      const matchesCategory =
        selectedCategory === "all" || exercise.category === selectedCategory;
      const matchesMuscle =
        selectedMuscle === "all" ||
        exercise.muscleGroups.includes(selectedMuscle);
      return matchesCategory && matchesMuscle;
    });
  }, [selectedCategory, selectedMuscle]);

  const toggleExercise = (exercise: ExerciseItem) => {
    setSelected((prev) =>
      prev.some((item) => item.exerciseId === exercise.id)
        ? prev.filter((item) => item.exerciseId !== exercise.id)
        : [...prev, toTarget(exercise)],
    );
  };

  const updateTarget = (
    exerciseId: string,
    patch: Partial<Omit<RoutineExercise, "exerciseId">>,
  ) => {
    setSelected((prev) =>
      prev.map((item) =>
        item.exerciseId === exerciseId ? { ...item, ...patch } : item,
      ),
    );
  };

  const handleClose = () => {
    setSelected([]);
    onClose();
  };

  const handleConfirm = () => {
    if (!selected.length) return;
    onSelectExercises(
      selected.map((item) => ({
        ...item,
        sets: Math.max(1, Math.round(item.sets)),
        reps: Math.max(1, Math.round(item.reps)),
        weightKg: Math.max(0, item.weightKg),
      })),
    );
    setSelected([]);
  };

  return (
    <Modal
      visible={visible}
      onRequestClose={handleClose}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel={t("common.cancel")}
        />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>{t("exercise.createRoutine")}</Text>
              <Text style={styles.subtitle}>
                {selected.length
                  ? `${selected.length} ${t("exercise.selected")}`
                  : t("exercise.pickExercises")}
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("common.cancel")}
              style={({ pressed }) => [
                styles.close,
                { opacity: pressed ? 0.5 : 1 },
              ]}
            >
              <MaterialCommunityIcons
                name="close"
                size={20}
                color={theme.textSecondary}
              />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>
                {t("exercise.filterCategory")}
              </Text>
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

            <View style={styles.filterGroup}>
              <Text style={styles.filterLabel}>
                {t("exercise.filterMuscle")}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -spacing.lg }}
                contentContainerStyle={[
                  styles.chipRow,
                  { paddingHorizontal: spacing.lg },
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

            <View style={styles.list}>
              {filteredExercises.map((exercise) => {
                const target = selected.find(
                  (item) => item.exerciseId === exercise.id,
                );
                return (
                  <View
                    key={exercise.id}
                    style={[styles.row, target && styles.rowSelected]}
                  >
                    <Pressable
                      onPress={() => toggleExercise(exercise)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: !!target }}
                      style={styles.rowHeader}
                    >
                      <View style={styles.rowInfo}>
                        <Text style={styles.rowName}>{exercise.name}</Text>
                        <Text style={styles.rowSub}>
                          {categoryLabels[exercise.category]} ·{" "}
                          {difficultyLabels[exercise.difficulty]}
                        </Text>
                      </View>
                      <MaterialCommunityIcons
                        name={
                          target
                            ? "checkbox-marked-circle"
                            : "checkbox-blank-circle-outline"
                        }
                        size={22}
                        color={
                          target ? theme.primaryLabel : theme.textHint
                        }
                      />
                    </Pressable>

                    {target ? (
                      <View style={styles.configRow}>
                        <ConfigField
                          label={t("workout.sets")}
                          value={target.sets}
                          onChange={(sets) =>
                            updateTarget(exercise.id, { sets })
                          }
                          styles={styles}
                          placeholderColor={theme.textHint}
                        />
                        <ConfigField
                          label={t("workout.reps")}
                          value={target.reps}
                          onChange={(reps) =>
                            updateTarget(exercise.id, { reps })
                          }
                          styles={styles}
                          placeholderColor={theme.textHint}
                        />
                        <ConfigField
                          label={t("workout.kg")}
                          value={target.weightKg}
                          onChange={(weightKg) =>
                            updateTarget(exercise.id, { weightKg })
                          }
                          styles={styles}
                          placeholderColor={theme.textHint}
                          decimal
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [
                styles.btnCancel,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <Text style={styles.btnCancelText}>{t("common.cancel")}</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              disabled={!selected.length}
              style={({ pressed }) => [
                styles.btnConfirm,
                !selected.length && styles.btnConfirmDisabled,
                { opacity: pressed && selected.length ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.btnConfirmText}>{t("common.save")}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: theme.overlay,
      justifyContent: "center",
      alignItems: "center",
      padding: spacing.lg,
    },
    card: {
      width: "100%",
      maxHeight: "88%",
      backgroundColor: theme.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: theme.border,
      overflow: "hidden",
      elevation: 8,
      shadowColor: theme.overlay,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.4,
      shadowRadius: 24,
    },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      paddingBottom: spacing.md,
    },
    headerText: {
      flex: 1,
      gap: spacing.xs,
    },
    title: {
      color: theme.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
    },
    subtitle: {
      color: theme.textHint,
      fontSize: fontSize.sm,
      lineHeight: 18,
    },
    close: {
      width: 32,
      height: 32,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.backgroundSelected,
    },
    scroll: {
      flexShrink: 1,
    },
    scrollContent: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xs,
      paddingBottom: spacing.lg,
    },
    filterGroup: {
      marginBottom: spacing.md,
    },
    filterLabel: {
      color: theme.textSecondary,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.medium,
      marginBottom: spacing.sm,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: spacing.sm,
    },
    chip: {
      height: 34,
      paddingHorizontal: spacing.md,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
      justifyContent: "center",
    },
    chipActive: {
      borderColor: theme.primary,
    },
    chipText: {
      color: theme.textSecondary,
      fontSize: fontSize.sm,
    },
    chipTextActive: {
      color: theme.primaryLabel,
      fontWeight: fontWeight.semibold,
    },
    list: {
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    row: {
      gap: spacing.sm,
      paddingVertical: spacing.md - 2,
      paddingHorizontal: spacing.md,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surfaceAlt,
    },
    rowSelected: {
      borderColor: theme.primary,
    },
    rowHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    configRow: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    configField: {
      flex: 1,
      gap: 4,
    },
    configLabel: {
      color: theme.textHint,
      fontSize: fontSize.xs,
    },
    configInput: {
      height: 40,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      color: theme.text,
      textAlign: "center",
      fontSize: fontSize.md,
      fontVariant: ["tabular-nums"],
      paddingHorizontal: spacing.sm,
    },
    rowInfo: {
      flex: 1,
      gap: 2,
    },
    rowName: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
    rowSub: {
      color: theme.textHint,
      fontSize: fontSize.xs,
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },
    btnCancel: {
      flex: 1,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.border,
    },
    btnCancelText: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
    btnConfirm: {
      flex: 1,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.md,
      backgroundColor: theme.primary,
    },
    btnConfirmDisabled: {
      opacity: 0.4,
    },
    btnConfirmText: {
      color: theme.onPrimary,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
  });
