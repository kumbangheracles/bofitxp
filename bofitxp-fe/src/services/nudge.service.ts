import instance from "@/utils/axios/instance";

export type NudgeEvent = "shown" | "opened" | "dismissed" | "acted";

export type Nudge = {
  id: string;
  code: string;
  category: string;
  channel: "IN_APP" | "PUSH";
  priority: number;
  deepLink: string | null;
  params: Record<string, string | number>;
  expiresAt: string | null;
  status: string;
};

export class NudgeService {
  async next(): Promise<Nudge | null> {
    const result = await instance.get("/ai-coach/nudges/next");
    return (result.data?.data ?? null) as Nudge | null;
  }

  async event(id: string, event: NudgeEvent): Promise<void> {
    await instance.post(`/ai-coach/nudges/${id}/events`, { event });
  }
}

export default new NudgeService();
