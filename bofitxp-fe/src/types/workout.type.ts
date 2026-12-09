export type SetLog = {
  setNumber: number;
  reps: number;
  weightKg: number;
  completed: boolean;
};

export type ExerciseEntry = {
  exerciseId: string;
  exerciseName: string;
  order: number;
  sets: SetLog[];
};

export type WorkoutSessionInput = {
  clientId: string;
  routineId?: string | null;
  startedAt: string;
  endedAt: string;
  entries: ExerciseEntry[];
};

export type WorkoutSession = WorkoutSessionInput & {
  id: string;
  durationSec: number;
  totalVolumeKg: number;
  xpEarned: number;
  createdAt: string;
};

export type WorkoutCreateResponse = {
  session: WorkoutSession;
  newPRs: Array<{
    exerciseId: string;
    type: "MAX_WEIGHT" | "MAX_E1RM" | "MAX_VOLUME";
    value: number;
  }>;
  xpEarned: number;
  levelUp: boolean;
  streak: number;
};

export type ExerciseProgress = {
  points: Array<{
    date: string;
    bestWeightKg: number;
    bestE1rm: number;
    volumeKg: number;
  }>;
  prs: {
    maxWeight: number | null;
    maxE1rm: number | null;
    maxVolume: number | null;
  };
};
