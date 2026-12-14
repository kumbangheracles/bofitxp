import { exerciseCatalog, getAiReward } from "@/app/private/(tabs)/exercise";
import {
  spacing,
  AppTheme,
  fontSize,
  fontWeight,
  Fonts,
  radius,
} from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { CustomRoutine } from "@/utils/custom-routine";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { t } from "i18next";
import { Dispatch, SetStateAction, useMemo } from "react";
import { Pressable, TextInput, View, Text, StyleSheet } from "react-native";

interface PropTypes {
  setShowCreateRoutineModal: Dispatch<SetStateAction<boolean>>;
  handleCreateCustomRoutine: () => void;
  customName: string | null;
  setCustomName: Dispatch<SetStateAction<string | null>>;
  selectedForCustom: string[];
  customRoutines: CustomRoutine[];
  handleDeleteCustomRoutine: (id: string) => void;
  handleToggleDailyRoutine: (id: string) => void;
  activeRoutineId: string | null;
}

const RoutineTab = ({
  customName,
  customRoutines,
  handleDeleteCustomRoutine,
  handleToggleDailyRoutine,
  selectedForCustom,
  setCustomName,
  setShowCreateRoutineModal,
  activeRoutineId,
}: PropTypes) => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("exercise.customWorkout")}</Text>

        <TextInput
          value={customName as string}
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
          onPress={() => setShowCreateRoutineModal(true)}
          style={({ pressed }) => [
            styles.primaryButton,
            { marginTop: spacing.sm, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={styles.primaryButtonText}>
            {t("exercise.createRoutine")}
          </Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("exercise.savedRoutines")}</Text>

        {customRoutines.length === 0 ? (
          <Text style={[styles.hint, styles.empty]}>
            {t("exercise.noCustomQuestAvailble")}
          </Text>
        ) : (
          customRoutines.map((routine, index) => {
            const isActive = activeRoutineId === routine.id;
            const routineReward = routine.exercises.reduce((sum, item) => {
              const exercise = exerciseCatalog.find(
                (entry) => entry.id === item.exerciseId,
              );
              if (!exercise) return sum;
              return sum + getAiReward(exercise).xp;
            }, 0);
            const names = routine.exercises
              .map(
                (item) =>
                  exerciseCatalog.find(
                    (exercise) => exercise.id === item.exerciseId,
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
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  onPress={() => handleToggleDailyRoutine(routine.id)}
                  style={[
                    styles.secondaryButton,
                    { marginTop: spacing.sm },
                    isActive && styles.secondaryButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.secondaryButtonText,
                      isActive && {
                        color: theme.text,
                      },
                    ]}
                  >
                    {isActive
                      ? t("exercise.dailyActive")
                      : t("exercise.useAsDaily")}
                  </Text>
                  {isActive && (
                    <MaterialCommunityIcons
                      name="check-outline"
                      size={18}
                      color={theme.text}
                    />
                  )}
                </Pressable>
              </View>
            );
          })
        )}
      </View>
    </>
  );
};

export default RoutineTab;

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
      flexDirection: "row",
      gap: 6,
      borderWidth: 1,
      borderColor: theme.border,
    },
    secondaryButtonActive: {
      backgroundColor: theme.textInverse,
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

    /* Modal Styles */
  });
