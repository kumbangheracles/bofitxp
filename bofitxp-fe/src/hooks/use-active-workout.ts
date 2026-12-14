import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import {
  ExerciseEntry,
  SetLog,
  WorkoutSessionInput,
} from "@/types/workout.type";
import { workoutService } from "@/services/workout.service";

const ACTIVE_WORKOUT_KEY = "bofitxp_active_workout";

export type ActiveWorkoutDraft = {
  clientId: string;
  routineId?: string | null;
  startedAt: string;
  entries: ExerciseEntry[];
};

const createClientId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

export function useActiveWorkout() {
  const [draft, setDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const reload = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(ACTIVE_WORKOUT_KEY);
      setDraft(stored ? (JSON.parse(stored) as ActiveWorkoutDraft) : null);
    } catch {
      void AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
      setDraft(null);
    }
  }, []);

  useEffect(() => {
    void AsyncStorage.getItem(ACTIVE_WORKOUT_KEY).then((stored) => {
      if (stored) {
        try {
          setDraft(JSON.parse(stored) as ActiveWorkoutDraft);
        } catch {
          void AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
        }
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (draft)
      void AsyncStorage.setItem(ACTIVE_WORKOUT_KEY, JSON.stringify(draft));
    else void AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
  }, [draft, hydrated]);

  const persist = (next: ActiveWorkoutDraft | null) => setDraft(next);
  const resolveLastSet = async (
    exerciseId: string,
  ): Promise<{ reps: number; weightKg: number }> => {
    try {
      const last = await workoutService.getLastPerformance(exerciseId);
      const entry = last?.entry;
      if (!entry) return { reps: 8, weightKg: 0 };
      const completedSets = entry.sets.filter((s) => s.completed);
      if (completedSets.length > 0) {
        const best = completedSets.reduce((prev, cur) =>
          cur.reps * cur.weightKg > prev.reps * prev.weightKg ? cur : prev,
        );
        return { reps: best.reps, weightKg: best.weightKg };
      }
      const lastSet = entry.sets[entry.sets.length - 1];
      if (lastSet) return { reps: lastSet.reps, weightKg: lastSet.weightKg };
    } catch {
      // ignore; gunakan default
    }
    return { reps: 8, weightKg: 0 };
  };

  const buildEntry = async (
    item: {
      exerciseId: string;
      exerciseName: string;
      sets?: number;
      reps?: number;
      weightKg?: number;
    },
    order: number,
  ): Promise<ExerciseEntry> => {
    const fallback =
      item.reps == null || item.weightKg == null
        ? await resolveLastSet(item.exerciseId)
        : null;
    const reps = item.reps ?? fallback?.reps ?? 8;
    const weightKg = item.weightKg ?? fallback?.weightKg ?? 0;
    const setCount = Math.max(1, Math.round(item.sets ?? 1));

    return {
      exerciseId: item.exerciseId,
      exerciseName: item.exerciseName,
      order,
      sets: Array.from({ length: setCount }, (_, index) => ({
        setNumber: index + 1,
        reps,
        weightKg,
        completed: false,
      })),
    };
  };

  const start = async (
    routineId?: string | null,
    initialEntries: {
      exerciseId: string;
      exerciseName: string;
      sets?: number;
      reps?: number;
      weightKg?: number;
    }[] = [],
  ) => {
    const entries = await Promise.all(
      initialEntries.map((item, order) => buildEntry(item, order)),
    );
    const next: ActiveWorkoutDraft = {
      clientId: createClientId(),
      routineId: routineId ?? null,
      startedAt: new Date().toISOString(),
      entries,
    };
    setDraft(next);
    await AsyncStorage.setItem(ACTIVE_WORKOUT_KEY, JSON.stringify(next));
  };

  const addExercise = (exerciseId: string, exerciseName: string) => {
    if (!draft) return;
    if (draft.entries.some((entry) => entry.exerciseId === exerciseId)) return;
    void buildEntry(
      { exerciseId, exerciseName },
      draft.entries.length,
    ).then((entry) => {
      persist({
        ...draft,
        entries: [...draft.entries, entry],
      });
    });
  };

  const addSet = (exerciseId: string) => {
    if (!draft) return;
    persist({
      ...draft,
      entries: draft.entries.map((entry) =>
        entry.exerciseId !== exerciseId
          ? entry
          : {
              ...entry,
              sets: [
                ...entry.sets,
                {
                  setNumber: entry.sets.length + 1,
                  reps: entry.sets.at(-1)?.reps ?? 8,
                  weightKg: entry.sets.at(-1)?.weightKg ?? 0,
                  completed: false,
                },
              ],
            },
      ),
    });
  };

  const updateSet = (
    exerciseId: string,
    setNumber: number,
    patch: Partial<SetLog>,
  ) => {
    if (!draft) return;
    persist({
      ...draft,
      entries: draft.entries.map((entry) =>
        entry.exerciseId !== exerciseId
          ? entry
          : {
              ...entry,
              sets: entry.sets.map((set) =>
                set.setNumber === setNumber ? { ...set, ...patch } : set,
              ),
            },
      ),
    });
  };

  const toggleSetComplete = (exerciseId: string, setNumber: number) => {
    if (!draft) return;
    persist({
      ...draft,
      entries: draft.entries.map((entry) =>
        entry.exerciseId !== exerciseId
          ? entry
          : {
              ...entry,
              sets: entry.sets.map((set) =>
                set.setNumber === setNumber
                  ? { ...set, completed: !set.completed }
                  : set,
              ),
            },
      ),
    });
  };

  const removeSet = (exerciseId: string, setNumber: number) => {
    if (!draft) return;
    persist({
      ...draft,
      entries: draft.entries.map((entry) =>
        entry.exerciseId !== exerciseId
          ? entry
          : {
              ...entry,
              sets: entry.sets
                .filter((set) => set.setNumber !== setNumber)
                .map((set, index) => ({ ...set, setNumber: index + 1 })),
            },
      ),
    });
  };

  const finish = (
    endedAt = new Date().toISOString(),
  ): WorkoutSessionInput | null =>
    draft
      ? {
          clientId: draft.clientId,
          routineId: draft.routineId,
          startedAt: draft.startedAt,
          endedAt,
          entries: draft.entries,
        }
      : null;
  const discard = () => persist(null);

  return {
    draft,
    hydrated,
    reload,
    start,
    addExercise,
    addSet,
    updateSet,
    toggleSetComplete,
    removeSet,
    finish,
    discard,
  };
}
