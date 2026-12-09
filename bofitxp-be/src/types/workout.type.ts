export type SetLogInput = {
  setNumber: number;
  reps: number;
  weightKg: number;
  completed: boolean;
};

export type ExerciseEntryInput = {
  exerciseId: string;
  exerciseName: string;
  order: number;
  sets: SetLogInput[];
};

export type WorkoutSessionInput = {
  clientId: string;
  routineId?: string | null;
  startedAt: string | Date;
  endedAt: string | Date;
  entries: ExerciseEntryInput[];
};

export type PersonalRecordType = "MAX_WEIGHT" | "MAX_E1RM" | "MAX_VOLUME";

export type NewPersonalRecord = {
  exerciseId: string;
  type: PersonalRecordType;
  value: number;
};
