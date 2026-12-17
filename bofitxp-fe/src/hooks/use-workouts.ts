import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { workoutService } from "@/services/workout.service";
import { WorkoutSessionInput } from "@/types/workout.type";

export function useWorkoutHistory() {
  return useInfiniteQuery({
    queryKey: ["workoutHistory"],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => workoutService.listSessions(pageParam, 20),
    getNextPageParam: (lastPage, allPages) =>
      allPages.length < lastPage.totalPages ? allPages.length + 1 : undefined,
  });
}

export function useWorkoutSession(id: string) {
  return useQuery({
    queryKey: ["workoutSession", id],
    queryFn: () => workoutService.getSession(id),
    enabled: !!id,
  });
}

export function useExerciseProgress(
  exerciseId: string,
  range: "30d" | "90d" | "all",
) {
  return useQuery({
    queryKey: ["exerciseProgress", exerciseId, range],
    queryFn: () => workoutService.getProgress(exerciseId, range),
    enabled: !!exerciseId,
  });
}

export function useCreateWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: WorkoutSessionInput) =>
      workoutService.createSession(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workoutHistory"] });
      void queryClient.invalidateQueries({ queryKey: ["exerciseProgress"] });
      void queryClient.invalidateQueries({ queryKey: ["user"] });
      void queryClient.invalidateQueries({ queryKey: ["xp"] });
      void queryClient.invalidateQueries({ queryKey: ["streak"] });
      void queryClient.invalidateQueries({ queryKey: ["coach-nudge-next"] });
    },
  });
}

export function useDeleteWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => workoutService.deleteSession(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workoutHistory"] });
      void queryClient.invalidateQueries({ queryKey: ["exerciseProgress"] });
    },
  });
}
