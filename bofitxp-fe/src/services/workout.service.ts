import instance from "@/utils/axios/instance";
import {
  ExerciseProgress,
  WorkoutCreateResponse,
  WorkoutSession,
  WorkoutSessionInput,
} from "@/types/workout.type";

export class WorkoutService {
  async createSession(
    payload: WorkoutSessionInput,
  ): Promise<WorkoutCreateResponse> {
    const response = await instance.post<{ data: WorkoutCreateResponse }>(
      "/workouts/sessions",
      payload,
    );
    return response.data.data;
  }

  async listSessions(
    page: number,
    limit = 20,
  ): Promise<{
    sessions: WorkoutSession[];
    total: number;
    totalPages: number;
  }> {
    const response = await instance.get<{
      data: WorkoutSession[];
      pagination: { total: number; totalPages: number };
    }>("/workouts/sessions", { params: { page, limit } });
    return {
      sessions: response.data.data,
      total: response.data.pagination.total,
      totalPages: response.data.pagination.totalPages,
    };
  }

  async getSession(id: string): Promise<WorkoutSession> {
    const response = await instance.get<{ data: WorkoutSession }>(
      `/workouts/sessions/${id}`,
    );
    return response.data.data;
  }

  async deleteSession(id: string): Promise<void> {
    await instance.delete(`/workouts/sessions/${id}`);
  }

  async getLastPerformance(exerciseId: string) {
    const response = await instance.get<{
      data: {
        sessionId: string;
        endedAt: string;
        entry: {
          sets: Array<{ reps: number; weightKg: number; completed: boolean }>;
        } | null;
      };
    }>(`/exercises/${exerciseId}/last-performance`);
    return response.data.data;
  }

  async getProgress(
    exerciseId: string,
    range: "30d" | "90d" | "all",
  ): Promise<ExerciseProgress> {
    const response = await instance.get<{ data: ExerciseProgress }>(
      `/exercises/${exerciseId}/progress`,
      { params: { range } },
    );
    return response.data.data;
  }
}

export const workoutService = new WorkoutService();
