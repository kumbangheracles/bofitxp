import { useEffect } from "react";
import { AppState } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getStreakStatus } from "@/services/streak.service";

export function useStreak() {
  const query = useQuery({
    queryKey: ["streak"],
    queryFn: getStreakStatus,
  });

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void query.refetch();
    });
    return () => subscription.remove();
  }, [query.refetch]);

  return query;
}
