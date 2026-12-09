import instance from "@/utils/axios/instance";
import { WeeklySummary } from "@/types/summary.type";

export async function getWeeklySummary(
  weekStart: string,
): Promise<WeeklySummary> {
  const response = await instance.get<{ data: WeeklySummary }>("/summary/weekly", {
    params: { weekStart },
  });
  return response.data.data;
}