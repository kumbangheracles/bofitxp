import AppActivationCodeCard from "@/components/app-activation-code-card";
import { useAppTheme } from "@/hooks/use-app-theme";
import { AuthService } from "@/services/auth.service";
import { UserProps } from "@/types/user.type";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import AppGradButton from "@/components/app-gradient-btn";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { radius, spacing } from "@/constants/theme";
import { SafeAreaView } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useTranslation } from "@/hooks/use-translation";
import { useAppAlert } from "@/context/AppAlertContext";
const HomeScreen = () => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { showAlert } = useAppAlert();
  const authService = new AuthService();
  const [code, setCode] = useState<UserProps["activationCode"]>("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (type: "activation" | "resendActivationCode") => {
    setLoading(true);
    setError(undefined);
    try {
      const savedEmail = await SecureStore.getItemAsync("email_activation");
      if (!savedEmail) {
        showAlert({ message: t("auth.activationEmailMissing") });
        return;
      }
      if (type === "activation") {
        const res = await authService.activationCode(
          code as UserProps["activationCode"],
        );
        if (res) {
          showAlert({
            message: t("auth.accountActivated"),
            onConfirm: () => router.push("/public/login"),
          });
        }
      } else if (type === "resendActivationCode") {
        const res = await authService.resendActivationCode(savedEmail);
        if (res) {
          showAlert({ message: t("auth.resendSuccess") });
        }
      }
    } catch (error) {
      setError(t("error.somethingWentWrong"));
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedView>
      <ThemedText>{t("home.title")}</ThemedText>
    </ThemedView>
  );
};

export default HomeScreen;
