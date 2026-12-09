import instance from "@/utils/axios/instance";
import { StreakStatus } from "@/types/streak.type";

export async function getStreakStatus(): Promise<StreakStatus> {
  const response = await instance.get<{ data: StreakStatus }>("/streak");
  return response.data.data;
}
