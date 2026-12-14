import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AppActivationCodeCard from "@/components/app-activation-code-card";
import { AppTheme, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { AuthService } from "@/services/auth.service";
import { showError, showSuccess } from "@/utils/toast";

type Action = "activation" | "resendActivationCode";

const ActivationScreen = () => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const authService = useMemo(() => new AuthService(), []);

  const [code, setCode] = useState<string>("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState<Action | null>(null);

  const handleSubmit = async (type: Action) => {
    if (pending) return;

    if (type === "activation" && !code.trim()) {
      setError(t("common.required"));
      return;
    }

    setPending(type);
    setError(undefined);

    try {
      const savedEmail = await SecureStore.getItemAsync("email_activation");
      if (!savedEmail) {
        setError(t("auth.activationEmailMissing"));
        return;
      }

      if (type === "activation") {
        const res = await authService.activationCode(code.trim());
        if (res) {
          showSuccess(t("auth.accountActivated"));
          router.replace("/public/login");
        }
      } else {
        const res = await authService.resendActivationCode(savedEmail);
        if (res) showSuccess(t("auth.resendSuccess"));
      }
    } catch (err) {
      console.log(err);
      setError(t("error.somethingWentWrong"));
      showError(t("error.somethingWentWrong"));
    } finally {
      setPending(null);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.iconButton,
            { opacity: pressed ? 0.5 : 1 },
          ]}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={26}
            color={theme.text}
          />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.lg },
        ]}
      >
        <AppActivationCodeCard
          title={t("auth.activationTitle")}
          subtitle={t("auth.activationSubtitle")}
          value={code}
          onChangeCode={setCode}
          onSubmit={() => handleSubmit("activation")}
          onResend={() => handleSubmit("resendActivationCode")}
          loading={pending === "activation"}
          resendLoading={pending === "resendActivationCode"}
          error={error}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      paddingHorizontal: spacing.sm,
    },
    iconButton: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
    },
  });

export default ActivationScreen;
