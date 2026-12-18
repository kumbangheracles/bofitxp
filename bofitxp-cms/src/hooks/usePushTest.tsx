import { userService } from "@/features/user/user.service";
import { PushTestPayload } from "@/types/user.type";
import { useState } from "react";
import { toast } from "sonner";

const DefaultPushTestPayload: PushTestPayload = {
  userId: "",
  body: "",
  channelId: "coach",
  deepLink: "/private/(tabs)/home",
  title: "Test",
};

const usePushTest = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [pushPayload, setPushPayload] = useState<PushTestPayload>(
    DefaultPushTestPayload,
  );
  const [nudgeCode, setNudgeCode] = useState<string>("STREAK_AT_RISK");
  const [loadingNudge, setLoadingNudge] = useState<boolean>(false);

  const handlePushTest = async (payload: PushTestPayload) => {
    try {
      setLoading(true);
      const res = await userService.pushTest(payload);
      console.log("Res push test: ", res);
      toast.success("Push test terkirim");
    } catch (error) {
      console.error("Error push test: ", error);
      toast.error("Gagal kirim push test");
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerNudge = async (userId: string, code: string) => {
    try {
      setLoadingNudge(true);
      await userService.triggerNudge({ userId, code });
      toast.success("Nudge dipicu. Buka app (foreground) untuk melihat bubble.");
    } catch (error) {
      console.error("Error trigger nudge: ", error);
      toast.error("Gagal memicu nudge");
    } finally {
      setLoadingNudge(false);
    }
  };

  return {
    handlePushTest,
    loading,
    setLoading,
    pushPayload,
    setPushPayload,
    nudgeCode,
    setNudgeCode,
    loadingNudge,
    handleTriggerNudge,
  };
};

export default usePushTest;
