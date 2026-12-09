import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  AppTheme,
  Fonts,
  fontSize,
  fontWeight,
  palette,
  radius,
  spacing,
} from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useActiveWorkout } from "@/hooks/use-active-workout";
import { useCreateWorkout } from "@/hooks/use-workouts";
import AppModal from "@/components/app-modal";
import { showError, showSuccess } from "@/utils/toast";

const REST_SECONDS = 90;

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

const goTo = (href: string) => (router.push as (href: string) => void)(href);

/* ───────── Input angka dengan teks lokal ─────────
 * Teks disimpan lokal supaya "2." tidak langsung ditimpa jadi "2",
 * dan kolom bisa dikosongkan tanpa langsung berubah jadi "0".
 */
const parseNumber = (text: string) => Number(text.replace(",", ".")) || 0;
const toText = (value: number) => (value === 0 ? "" : String(value));

type NumberFieldProps = {
  value: number;
  onChange: (value: number) => void;
  decimal?: boolean;
  style: StyleProp<TextStyle>;
  placeholderColor: string;
};

function NumberField({
  value,
  onChange,
  decimal = false,
  style,
  placeholderColor,
}: NumberFieldProps) {
  const [text, setText] = useState(toText(value));

  // Sinkron kalau nilai berubah dari luar (mis. set dihapus & dinomori ulang)
  useEffect(() => {
    setText((current) =>
      parseNumber(current) === value ? current : toText(value),
    );
  }, [value]);

  const handleChange = (raw: string) => {
    let next = raw.replace(",", ".");
    next = decimal ? next.replace(/[^0-9.]/g, "") : next.replace(/[^0-9]/g, "");
    const firstDot = next.indexOf(".");
    if (firstDot !== -1) {
      next =
        next.slice(0, firstDot + 1) +
        next.slice(firstDot + 1).replace(/\./g, "");
    }
    setText(next);
    onChange(parseNumber(next));
  };

  return (
    <TextInput
      value={text}
      onChangeText={handleChange}
      keyboardType={decimal ? "decimal-pad" : "number-pad"}
      placeholder="0"
      placeholderTextColor={placeholderColor}
      selectTextOnFocus
      style={style}
    />
  );
}

export default function ActiveWorkoutScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const workout = useActiveWorkout();
  const createWorkout = useCreateWorkout();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [restRemaining, setRestRemaining] = useState(0);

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

  // Timer istirahat berbasis waktu selesai, bukan hitung mundur per detik
  useEffect(() => {
    if (restEndsAt === null) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));
      setRestRemaining(left);
      if (left <= 0) setRestEndsAt(null);
    };
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [restEndsAt]);

  const startRest = () => {
    setRestRemaining(REST_SECONDS);
    setRestEndsAt(Date.now() + REST_SECONDS * 1000);
  };

  const skipRest = () => {
    setRestEndsAt(null);
    setRestRemaining(0);
  };

  const handleToggleSet = (
    exerciseId: string,
    setNumber: number,
    wasCompleted: boolean,
  ) => {
    workout.toggleSetComplete(exerciseId, setNumber);
    if (!wasCompleted) startRest();
  };

  const confirmDiscard = () =>
    Alert.alert(
      t("workout.discardConfirm"),
      t("workout.discardConfirmMessage"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("workout.discard"),
          style: "destructive",
          onPress: () => {
            skipRest();
            workout.discard();
          },
        },
      ],
    );

  if (!workout.hydrated) return <View style={styles.screen} />;

  /* ───────── Belum ada workout ───────── */
  if (!workout.draft) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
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
          <Text style={styles.headerTitle}>{t("workout.start")}</Text>
          <View style={styles.iconButton} />
        </View>

        <View style={styles.emptyContent}>
          <Pressable
            onPress={() => workout.start(null)}
            style={({ pressed }) => [
              styles.primaryButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={styles.primaryButtonText}>
              {t("workout.emptyWorkout")}
            </Text>
          </Pressable>
          <Pressable
            // Mulai dari routine dilakukan di tab Exercise
            onPress={() =>
              (router.replace as (href: string) => void)(
                "/private/(tabs)/exercise",
              )
            }
            style={({ pressed }) => [
              styles.secondaryButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={styles.secondaryButtonText}>
              {t("workout.fromMyRoutine")}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const finish = () => {
    if (createWorkout.isPending) return;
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

  const addedIds = new Set(workout.draft.entries.map((e) => e.exerciseId));

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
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
        <Text style={styles.headerTitle}>{t("workout.active")}</Text>
        <Text style={styles.timer}>
          {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
        </Text>
      </View>

      {/* Daftar latihan */}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {workout.draft.entries.map((entry, entryIndex) => {
          const done = entry.sets.filter((s) => s.completed).length;

          return (
            <View
              key={entry.exerciseId}
              style={[styles.entry, entryIndex > 0 && styles.entryDivider]}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.entryTitle} numberOfLines={1}>
                  {entry.exerciseName}
                </Text>
                <Text style={styles.mono}>
                  {done}/{entry.sets.length}
                </Text>
              </View>

              {/* Kepala kolom */}
              <View style={styles.setRow}>
                <Text style={[styles.columnLabel, styles.setNumberCol]}>#</Text>
                <Text style={[styles.columnLabel, { flex: 1 }]}>
                  {t("workout.reps")}
                </Text>
                <Text style={[styles.columnLabel, { flex: 1 }]}>
                  {t("workout.kg")}
                </Text>
                <View style={styles.checkCol} />
                <View style={styles.removeCol} />
              </View>

              {entry.sets.map((set) => (
                <View key={set.setNumber} style={styles.setRow}>
                  <Text style={[styles.setNumber, styles.setNumberCol]}>
                    {set.setNumber}
                  </Text>
                  <NumberField
                    value={set.reps}
                    onChange={(reps) =>
                      workout.updateSet(entry.exerciseId, set.setNumber, {
                        reps,
                      })
                    }
                    style={[styles.setInput, set.completed && styles.setDone]}
                    placeholderColor={theme.textHint}
                  />
                  <NumberField
                    decimal
                    value={set.weightKg}
                    onChange={(weightKg) =>
                      workout.updateSet(entry.exerciseId, set.setNumber, {
                        weightKg,
                      })
                    }
                    style={[styles.setInput, set.completed && styles.setDone]}
                    placeholderColor={theme.textHint}
                  />
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: !!set.completed }}
                    onPress={() =>
                      handleToggleSet(
                        entry.exerciseId,
                        set.setNumber,
                        !!set.completed,
                      )
                    }
                    style={styles.checkCol}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        set.completed && {
                          backgroundColor: theme.xpProgress,
                          borderColor: theme.xpProgress,
                        },
                      ]}
                    >
                      {set.completed ? (
                        <MaterialCommunityIcons
                          name="check"
                          size={18}
                          color={palette.textInverse}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("common.delete")}
                    onPress={() =>
                      workout.removeSet(entry.exerciseId, set.setNumber)
                    }
                    style={styles.removeCol}
                  >
                    <MaterialCommunityIcons
                      name="close"
                      size={18}
                      color={theme.textHint}
                    />
                  </Pressable>
                </View>
              ))}

              <Pressable
                onPress={() => workout.addSet(entry.exerciseId)}
                style={({ pressed }) => [
                  styles.ghostButton,
                  { opacity: pressed ? 0.6 : 1 },
                ]}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={16}
                  color={theme.textSecondary}
                />
                <Text style={styles.ghostButtonText}>
                  {t("workout.addSet")}
                </Text>
              </Pressable>
            </View>
          );
        })}

        <Pressable
          onPress={() => setPickerOpen(true)}
          style={({ pressed }) => [
            styles.secondaryButton,
            { marginTop: spacing.lg, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={styles.secondaryButtonText}>
            {t("workout.addExercise")}
          </Text>
        </Pressable>
      </ScrollView>

      {/* Istirahat: bar kecil, tidak memblokir input */}
      {restEndsAt !== null && (
        <View style={styles.restBar}>
          <View style={styles.rowBetween}>
            <Text style={styles.restLabel}>{t("workout.restTimer")}</Text>
            <Text style={styles.restValue}>{restRemaining}s</Text>
            <Pressable
              onPress={skipRest}
              accessibilityRole="button"
              style={styles.skipButton}
            >
              <Text style={styles.skipText}>{t("common.skip")}</Text>
            </Pressable>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${(restRemaining / REST_SECONDS) * 100}%` },
              ]}
            />
          </View>
        </View>
      )}

      {/* Footer: satu-satunya violet solid di layar ini */}
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}
      >
        <Pressable
          onPress={confirmDiscard}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.discardButton,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Text style={styles.discardButtonText}>{t("workout.discard")}</Text>
        </Pressable>
        <Pressable
          onPress={finish}
          disabled={createWorkout.isPending}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryButton,
            styles.finishButton,
            { opacity: createWorkout.isPending ? 0.7 : pressed ? 0.8 : 1 },
          ]}
        >
          {createWorkout.isPending ? (
            <ActivityIndicator size="small" color={theme.text} />
          ) : (
            <Text style={styles.primaryButtonText}>{t("workout.finish")}</Text>
          )}
        </Pressable>
      </View>

      <AppModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={t("workout.addExercise")}
      >
        <ScrollView style={{ maxHeight: 420 }}>
          {CATALOG.map(([id, name]) => {
            const added = addedIds.has(id);
            return (
              <Pressable
                key={id}
                disabled={added}
                onPress={() => {
                  workout.addExercise(id, name);
                  setPickerOpen(false);
                }}
                style={[styles.pickerRow, added && { opacity: 0.4 }]}
              >
                <Text style={styles.pickerText}>{name}</Text>
                <MaterialCommunityIcons
                  name={added ? "check" : "plus"}
                  size={20}
                  color={theme.textHint}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      </AppModal>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    rowBetween: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    mono: {
      color: theme.textSecondary,
      fontFamily: Fonts.mono,
      fontSize: fontSize.sm,
      fontVariant: ["tabular-nums"],
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
    },
    iconButton: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitle: {
      flex: 1,
      color: theme.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
    },
    timer: {
      color: theme.textSecondary,
      fontFamily: Fonts.mono,
      fontSize: fontSize.lg,
      fontVariant: ["tabular-nums"],
      minWidth: 56,
      textAlign: "right",
    },
    emptyContent: {
      paddingHorizontal: spacing.md,
      paddingTop: spacing.lg,
      gap: spacing.sm,
    },

    content: {
      paddingHorizontal: spacing.md,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl,
    },
    entry: {
      paddingVertical: spacing.md,
    },
    entryDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    entryTitle: {
      flex: 1,
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },

    setRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    setNumberCol: { width: 24, textAlign: "center" },
    checkCol: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    removeCol: {
      width: 32,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    columnLabel: {
      color: theme.textHint,
      fontSize: fontSize.xs,
      textAlign: "center",
    },
    setNumber: {
      color: theme.textHint,
      fontFamily: Fonts.mono,
      fontSize: fontSize.sm,
    },
    setInput: {
      flex: 1,
      minHeight: 44,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      color: theme.text,
      textAlign: "center",
      fontSize: fontSize.md,
      fontFamily: Fonts.mono,
      fontVariant: ["tabular-nums"],
      paddingHorizontal: spacing.sm,
    },
    setDone: {
      color: theme.textHint,
    },
    checkCircle: {
      width: 28,
      height: 28,
      borderRadius: radius.full,
      borderWidth: 1.5,
      borderColor: theme.textHint,
      alignItems: "center",
      justifyContent: "center",
    },

    ghostButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.xs,
      height: 44,
      marginTop: spacing.xs,
    },
    ghostButtonText: {
      color: theme.textSecondary,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
    },

    primaryButton: {
      height: 48,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.primary,
    },
    primaryButtonText: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.regular,
    },
    secondaryButton: {
      height: 48,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    secondaryButtonText: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },

    restBar: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      gap: spacing.sm,
    },
    restLabel: {
      flex: 1,
      color: theme.textSecondary,
      fontSize: fontSize.sm,
    },
    restValue: {
      color: theme.text,
      fontFamily: Fonts.mono,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
      fontVariant: ["tabular-nums"],
    },
    skipButton: {
      minHeight: 36,
      justifyContent: "center",
      paddingHorizontal: spacing.sm,
    },
    skipText: {
      color: theme.primaryLabel,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
    },
    track: {
      height: 3,
      borderRadius: radius.full,
      overflow: "hidden",
      backgroundColor: theme.backgroundSelected,
    },
    fill: {
      height: "100%",
      borderRadius: radius.full,
      backgroundColor: theme.textSecondary,
    },

    footer: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingTop: spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      backgroundColor: theme.background,
    },
    discardButton: {
      flex: 1,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    discardButtonText: {
      color: theme.danger,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
    finishButton: {
      flex: 2,
    },

    pickerRow: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
    pickerText: {
      color: theme.text,
      fontSize: fontSize.md,
    },
  });
