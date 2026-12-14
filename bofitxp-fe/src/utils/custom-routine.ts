import * as SecureStore from "expo-secure-store";

export type RoutineExercise = {
  exerciseId: string;
  sets: number;
  reps: number;
  weightKg: number;
};

export type CustomRoutine = {
  id: string;
  name: string;
  exercises: RoutineExercise[];
  xpReward: number;
  createdAt: string;
  completedAt?: string | null;
};

const normalizeExercise = (item: unknown): RoutineExercise | null => {
  if (typeof item === "string") {
    return { exerciseId: item, sets: 3, reps: 10, weightKg: 0 };
  }
  if (item && typeof item === "object" && "exerciseId" in item) {
    const value = item as Partial<RoutineExercise>;
    if (typeof value.exerciseId !== "string") return null;
    return {
      exerciseId: value.exerciseId,
      sets: typeof value.sets === "number" ? value.sets : 3,
      reps: typeof value.reps === "number" ? value.reps : 10,
      weightKg: typeof value.weightKg === "number" ? value.weightKg : 0,
    };
  }
  return null;
};

const CUSTOM_ROUTINES_KEY = "bofitxp_custom_routines";
const ACTIVE_CUSTOM_DAILY_ROUTINE_KEY = "bofitxp_active_custom_daily_routine";

export const getStoredCustomRoutines = async (): Promise<CustomRoutine[]> => {
  try {
    const saved = await SecureStore.getItemAsync(CUSTOM_ROUTINES_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved) as CustomRoutine[];
    if (!Array.isArray(parsed)) return [];

    // Dukung data lama yang menyimpan exercises sebagai string[].
    return parsed.map((routine) => ({
      ...routine,
      exercises: Array.isArray(routine.exercises)
        ? routine.exercises
            .map(normalizeExercise)
            .filter((item): item is RoutineExercise => item !== null)
        : [],
    }));
  } catch (error) {
    console.warn("Failed to read custom routines:", error);
    return [];
  }
};

export const saveCustomRoutines = async (routines: CustomRoutine[]) => {
  try {
    await SecureStore.setItemAsync(
      CUSTOM_ROUTINES_KEY,
      JSON.stringify(routines),
    );
  } catch (error) {
    console.warn("Failed to save custom routines:", error);
  }
};

export const getSelectedDailyRoutineId = async (): Promise<string | null> => {
  try {
    return (
      (await SecureStore.getItemAsync(ACTIVE_CUSTOM_DAILY_ROUTINE_KEY)) ?? null
    );
  } catch (error) {
    console.warn("Failed to read active daily routine:", error);
    return null;
  }
};

export const setSelectedDailyRoutineId = async (id: string | null) => {
  try {
    if (!id) {
      await SecureStore.deleteItemAsync(ACTIVE_CUSTOM_DAILY_ROUTINE_KEY);
      return;
    }

    await SecureStore.setItemAsync(ACTIVE_CUSTOM_DAILY_ROUTINE_KEY, id);
  } catch (error) {
    console.warn("Failed to save active daily routine:", error);
  }
};
