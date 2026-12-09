import { useQuery } from "@tanstack/react-query";
import { getWeeklySummary } from "@/services/summary.service";
import { WeeklySummary } from "@/types/summary.type";

export function useWeeklySummary(weekStart: string) {
  return useQuery<WeeklySummary>({
    queryKey: ["weeklySummary", weekStart],
    queryFn: () => getWeeklySummary(weekStart),
    enabled: !!weekStart,
  });
}