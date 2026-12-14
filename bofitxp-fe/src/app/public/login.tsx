import { useMemo } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Controller } from "react-hook-form";
import {
  AppTheme,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import AppInput from "@/components/app-input";
import useLogin from "@/hooks/use-login";

export default function LoginScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const { control, errors, handleLogin, handleSubmit, isPendingLogin } =
    useLogin();

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.xxl,
            paddingBottom: insets.bottom + spacing.lg,
          },
        ]}
      >
        {/* Brand */}
        <View>
          <View style={styles.wordmark}>
            <Text style={styles.wordmarkText}>BoFit</Text>
            <Text style={[styles.wordmarkText, { color: theme.primaryLabel }]}>
              XP
            </Text>
          </View>
          <Text style={styles.hint}>{t("auth.tagline")}</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.title}>{t("auth.welcomeBack")}</Text>

          <View style={styles.field}>
            <Controller
              control={control}
              name="email"
              defaultValue={__DEV__ ? "budis@test.com" : ""}
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label={t("auth.email")}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onChangeText={onChange}
                  value={value}
                  disableFullscreenUI={isPendingLogin}
                />
              )}
            />
            {errors.email ? (
              <Text style={styles.error}>
                {errors.email.message || t("common.required")}
              </Text>
            ) : null}
          </View>

          <View style={styles.field}>
            <Controller
              control={control}
              name="password"
              defaultValue={__DEV__ ? "password123" : ""}
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label={t("auth.password")}
                  isPassword
                  onChangeText={onChange}
                  value={value}
                  disableFullscreenUI={isPendingLogin}
                />
              )}
            />
            {errors.password ? (
              <Text style={styles.error}>
                {errors.password.message || t("common.required")}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={() => console.log("Clicked")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.forgot,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Text style={styles.link}>{t("auth.forgotPassword")}</Text>
          </Pressable>

          {/* Satu-satunya violet solid di layar ini */}
          <Pressable
            onPress={handleSubmit(handleLogin)}
            disabled={isPendingLogin}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryButton,
              { opacity: isPendingLogin ? 0.7 : pressed ? 0.8 : 1 },
            ]}
          >
            {isPendingLogin ? (
              <ActivityIndicator size="small" color={theme.onPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>{t("auth.login")}</Text>
            )}
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.hint}>{t("auth.noAccount")}</Text>
          <Pressable
            onPress={() => router.push("/public/register")}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.footerLink,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Text style={styles.link}>{t("auth.signUp")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: spacing.lg,
    },

    wordmark: {
      flexDirection: "row",
    },
    wordmarkText: {
      color: theme.text,
      fontSize: fontSize.xl,
      fontWeight: fontWeight.bold,
    },
    hint: {
      color: theme.textHint,
      fontSize: fontSize.sm,
      marginTop: spacing.xs,
    },

    form: {
      marginTop: spacing.xl,
    },
    title: {
      color: theme.text,
      fontSize: fontSize.xxl,
      fontWeight: fontWeight.semibold,
      marginBottom: spacing.lg,
    },
    field: {
      marginBottom: spacing.md,
    },
    error: {
      color: theme.danger,
      fontSize: fontSize.sm,
      marginTop: spacing.xs,
    },

    forgot: {
      alignSelf: "flex-end",
      minHeight: 44,
      justifyContent: "center",
    },
    link: {
      color: theme.primaryLabel,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },

    primaryButton: {
      height: 48,
      borderRadius: radius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.primary,
      marginTop: spacing.xs,
    },
    primaryButtonText: {
      color: theme.onPrimary,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },

    footer: {
      marginTop: spacing.lg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.xs,
    },
    footerLink: {
      minHeight: 44,
      justifyContent: "center",
    },
  });
