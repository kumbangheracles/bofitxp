import instance from "@/utils/axios/instance";

export type RoutineExerciseInput = {
  exerciseId: string;
  sets: number;
  reps: number;
  weightKg: number;
};

export type CustomRoutineExerciseBackend = {
  id: string;
  userId: string;
  name: string;
  exercises: RoutineExerciseInput[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiResponse<T> = {
  message: string;
  data: T | null;
};

export class CustomRoutineExerciseService {
  /**
   * Ambil (atau buat default jika belum ada) custom routine exercise milik user login.
   */
  async getOrCreate(): Promise<CustomRoutineExerciseBackend | null> {
    const result = await instance.get<ApiResponse<CustomRoutineExerciseBackend>>(
      "/custom-routine-exercise",
    );
    return result.data.data ?? null;
  }

  /**
   * Perbarui nama dan daftar exercise custom routine exercise milik user login.
   * Backend mempertahankan 1 routine per user (1:1 via userId @unique).
   */
  async update(payload: {
    name?: string;
    exercises: RoutineExerciseInput[];
  }): Promise<CustomRoutineExerciseBackend | null> {
    const result = await instance.patch<ApiResponse<CustomRoutineExerciseBackend>>(
      "/custom-routine-exercise",
      payload,
    );
    return result.data.data ?? null;
  }

  /**
   * Tandai custom routine exercise milik user login sebagai selesai.
   */
  async complete(): Promise<CustomRoutineExerciseBackend | null> {
    const result = await instance.patch<ApiResponse<CustomRoutineExerciseBackend>>(
      "/custom-routine-exercise/complete",
    );
    return result.data.data ?? null;
  }

  /**
   * Buka kembali custom routine exercise milik user login (hapus tanda selesai).
   */
  async reopen(): Promise<CustomRoutineExerciseBackend | null> {
    const result = await instance.patch<ApiResponse<CustomRoutineExerciseBackend>>(
      "/custom-routine-exercise/reopen",
    );
    return result.data.data ?? null;
  }

  /**
   * Hapus custom routine exercise milik user login.
   */
  async delete(): Promise<CustomRoutineExerciseBackend | null> {
    const result = await instance.delete<ApiResponse<CustomRoutineExerciseBackend>>(
      "/custom-routine-exercise",
    );
    return result.data.data ?? null;
  }
}

export default new CustomRoutineExerciseService();