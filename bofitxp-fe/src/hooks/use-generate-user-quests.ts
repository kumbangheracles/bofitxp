import { useAuth } from "@/context/AuthContext";
import { useGlobalState } from "@/context/GlobalStateContext";
import { UserQuestService } from "@/services/userQuests.service";
import { QuestCategoryType } from "@/types/quests.type";
import { useState } from "react";
import Toast from "react-native-toast-message";
import i18n from "@/i18n";

const MAX_GENERATE_PER_DAY = 5;

const isSameDay = (
  dateA: Date | string | null | undefined,
  dateB: Date | string | null | undefined,
): boolean => {
  if (!dateA || !dateB) return false;
  const a = new Date(dateA);
  const b = new Date(dateB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
};

const useGenerateUserQuest = () => {
  const userQuestService = new UserQuestService();
  const [isLoading, setLoading] = useState<boolean>(false);
  const { setIsOpenModalBmi } = useGlobalState();
  const { authUser, setAuthUser } = useAuth();
  const handleGenerateUserQuests = async (
    quest_category: QuestCategoryType,
  ) => {
    if (!authUser) {
      Toast.show({ type: "error", text1: i18n.t("quests.invalidUser") });
      return;
    }

    if (authUser.body_mass_index === null) {
      Toast.show({
        type: "info",
        text1: i18n.t("quests.bmiRequired"),
        text2: i18n.t("quests.bmiRequiredHint"),
      });

      setIsOpenModalBmi(true);
      return;
    }

    // Guard sisi klien: baca count generate harian dari authUser sebelum
    // mengirim request generateQuest. Jika MEMBER sudah mencapai limit harian
    // (5x), tampilkan toast limit dan kembali tanpa memanggil API, sehingga
    // count tidak terkonsumsi untuk request yang diblokir.
    if (authUser?.role === "MEMBER") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const lastDate = authUser.aiQuestGenerateLastDate
        ? new Date(authUser.aiQuestGenerateLastDate)
        : null;
      const isSameDayLocal = isSameDay(lastDate, today);
      const currentCount = isSameDayLocal
        ? (authUser.aiQuestGenerateCount ?? 0)
        : 0;

      if (currentCount >= MAX_GENERATE_PER_DAY) {
        Toast.show({
          type: "error",
          text1: i18n.t("quests.generateLimitExceeded"),
          text2: i18n.t("quests.generateLimitExceededHint"),
        });
        return false;
      }
    }

    console.log("Generated quest category: ", quest_category);

    try {
      setLoading(true);
      await userQuestService.generateQuests(quest_category);

      // Increment count hanya saat request berhasil. Saat error, count di
      // authUser tidak diubah (ditangani di catch / request tidak sampai ke
      // sini), sehingga count generated tidak dihitung ketika error.
      if (setAuthUser && authUser?.role === "MEMBER") {
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const todayISO = now.toISOString();
        setAuthUser((prev) => {
          if (!prev) return prev;
          const prevLastDate = prev.aiQuestGenerateLastDate
            ? new Date(prev.aiQuestGenerateLastDate)
            : null;
          const isNewDay = !isSameDay(prevLastDate, now);
          return {
            ...prev,
            aiQuestGenerateCount: isNewDay
              ? 1
              : (prev.aiQuestGenerateCount ?? 0) + 1,
            aiQuestGenerateLastDate: todayISO,
          };
        });
      }

      Toast.show({
        type: "success",
        text1: i18n.t("quests.generateSuccess", { category: quest_category }),
      });
      return true;
    } catch (error: any) {
      console.error(error.message);
      // Handle rate limit exceeded (429) dengan message spesifik
      if (error?.response?.status === 429) {
        Toast.show({
          type: "error",
          text1: i18n.t("quests.generateLimitExceeded"),
          text2: i18n.t("quests.generateLimitExceededHint"),
        });
      } else {
        Toast.show({
          type: "error",
          text1: i18n.t("quests.generateError", { category: quest_category }),
          text2: i18n.t("validation.tryAgain"),
        });
      }
      return false;
    } finally {
      setLoading(false);
    }
  };
  return { isLoading, setLoading, handleGenerateUserQuests };
};

export default useGenerateUserQuest;
