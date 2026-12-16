import { userService, UserService } from "@/features/user/user.service";
import { PushTestPayload } from "@/types/user.type";
import { useState } from "react";
import { Toaster } from "sonner";

const DefaultPushTestPayload: PushTestPayload = {
  userId: "",
  body: "",
  channelId: "coach",
  deepLink: "/private/tabs/home",
  title: "Test",
};

const usePushTest = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [pushPayload, setPushPayload] = useState<PushTestPayload>(
    DefaultPushTestPayload,
  );
  const handlePushTest = async (payload: PushTestPayload) => {
    try {
      setLoading(true);
      const res = await userService.pushTest(payload);
      console.log("Res push test: ", res);
    } catch (error) {
      console.error("Error push test: ", error);
    } finally {
      setLoading(false);
    }
  };

  return {
    handlePushTest,
    loading,
    setLoading,
    pushPayload,
    setPushPayload,
  };
};

export default usePushTest;
