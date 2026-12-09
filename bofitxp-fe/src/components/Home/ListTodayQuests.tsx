import { Fonts, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { StyleSheet, Text, View } from "react-native";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import { showSuccess, showError } from "@/utils/toast";
import QuestCard from "../QuestCard";
import useUserQuests from "@/hooks/use-user-quests";
import { QuestCategory, QuestsProperties } from "@/types/quests.type";
import Loader from "../ui/loaders";
import { useAuth } from "@/context/AuthContext";
import {
  CustomRoutine,
  getSelectedDailyRoutineId,
  getStoredCustomRoutines,
  saveCustomRoutines,
  setSelectedDailyRoutineId,
} from "@/utils/custom-routine";
import { UserService } from "@/services/user.service";
import { useTranslation } from "@/hooks/use-translation";

const ListTodayQuests = () => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { authUser, setAuthUser, login } = useAuth();
  const [customRoutines, setCustomRoutines] = useState<CustomRoutine[]>([]);
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [routineExerciseChecks, setRoutineExerciseChecks] = useState<
    Record<string, boolean>
  >({});
  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const userService = new UserService();
  const {
    data: dataQuests,
    isFetched,
    isPending,
    refetch,
  } = useUserQuests({ questCategory: QuestCategory?.DAILY });

  useFocusEffect(
    useCallback(() => {
      const readStoredRoutines = async () => {
        const stored = await getStoredCustomRoutines();
        const activeId = await getSelectedDailyRoutineId();

        setCustomRoutines(stored);
        setActiveRoutineId(activeId);
        setHasHydrated(true);
      };

      void readStoredRoutines();
    }, []),
  );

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

  const activeRoutine =
    customRoutines.find((routine) => routine.id === activeRoutineId) ?? null;

  const allExercisesChecked = useMemo(
    () =>
      activeRoutine?.exercises.every(
        (exerciseId) => !!routineExerciseChecks[exerciseId],
      ) ?? false,
    [activeRoutine?.exercises, routineExerciseChecks],
  );

  useEffect(() => {
    if (!activeRoutine) return;

    const next: Record<string, boolean> = {};
    for (const exerciseId of activeRoutine.exercises) {
      next[exerciseId] = false;
    }
    setRoutineExerciseChecks(next);
  }, [activeRoutine?.id]);

  const toggleRoutineExercise = (exerciseId: string) => {
    // tidak bisa toggle checklist setelah custom routine selesai
    if (activeRoutine?.completedAt) return;

    setRoutineExerciseChecks((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId],
    }));
  };

  const handleCompleteCustomRoutine = async () => {
    if (!activeRoutine || activeRoutine.completedAt) return;

    // guard: semua latihan dalam routine harus dicentang terlebih dahulu
    if (!allExercisesChecked) {
      showError(t("quests.customNotAllExercises"));
      return;
    }

    setIsCompleting(true);

    try {
      const reward = activeRoutine.xpReward;
      const newXp = (authUser?.xp ?? 0) + reward;

      // sinkronkan XP ke backend via PATCH /user-update
      const result = await userService.updateUser({ xp: newXp });
      const responseData = result?.data?.data ?? result?.data ?? {};
      const updatedUser = responseData.updatedUser ?? responseData;
      const nextToken = responseData.token;

      if (updatedUser) {
        setAuthUser((prev) =>
          prev
            ? {
                ...prev,
                xp: updatedUser.xp ?? prev.xp,
                level: updatedUser.level ?? prev.level,
              }
            : prev,
        );
      }

      // persist token baru jika backend mengembalikan token (seperti update profil)
      if (nextToken) {
        await login(nextToken);
      }

      const updated = customRoutines.map((routine) =>
        routine.id === activeRoutine.id
          ? { ...routine, completedAt: new Date().toISOString() }
          : routine,
      );

      setCustomRoutines(updated);
      showSuccess(
        t("quests.customCompleteToast"),
        t("quests.xpReward", { xp: reward }),
      );
    } catch (error: any) {
      showError(t("quests.customSyncError"), t("validation.tryAgain"));
      console.error("Failed to complete custom routine:", error.message);
    } finally {
      setIsCompleting(false);
    }
  };

  const showToast = (exp: number) => {
    showSuccess(
      t("quests.workoutCompleteToast"),
      t("quests.xpReward", { xp: exp }),
    );
  };

  const total = dataQuests?.length ?? 0;
  const done =
    dataQuests?.filter((q: QuestsProperties) => q.is_finished).length ?? 0;

  return (
    <View
      style={{
        paddingTop: spacing.md,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: theme.border,
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          marginBottom: spacing.sm,
        }}
      >
        <Text
          style={{
            fontSize: fontSize.md,
            fontWeight: fontWeight.semibold,
            color: theme.text,
          }}
        >
          {t("home.todaysQuests")}
        </Text>
        {total > 0 ? (
          <Text
            style={{
              fontFamily: Fonts.mono,
              fontSize: fontSize.sm,
              fontVariant: ["tabular-nums"],
              color: theme.textHint,
            }}
          >
            {done}/{total}
          </Text>
        ) : null}
      </View>

      {/* Loading */}
      {isPending && (
        <View style={{ paddingVertical: spacing.lg, alignItems: "center" }}>
          <Loader />
        </View>
      )}

      {/* Empty */}
      {isFetched && !isPending && total === 0 && !activeRoutine && (
        <Text
          style={{
            paddingVertical: spacing.lg,
            textAlign: "center",
            fontSize: fontSize.sm,
            color: theme.textHint,
          }}
        >
          {t("home.noQuests")}
        </Text>
      )}

      {/* Quest List */}
      <View style={{ paddingBottom: spacing.sm }}>
        {dataQuests?.map((item: QuestsProperties, index: number) => (
          <QuestCard
            refetch={refetch}
            key={item.id}
            item={item}
            index={index}
            showToast={() => showToast(item?.quest?.xp_reward)}
          />
        ))}
      </View>
    </View>
  );
};

export default ListTodayQuests;
