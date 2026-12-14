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
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Controller } from "react-hook-form";
import AppInput from "@/components/app-input";
import {
  AppTheme,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import useRegister from "@/hooks/use-register";
import { useTranslation } from "@/hooks/use-translation";

type GenderValue = "pria" | "wanita";
type GenderIcon = "gender-male" | "gender-female";

type FieldErrorProps = {
  error?: { message?: string };
  fallback: string;
  style: object;
};

function FieldError({ error, fallback, style }: FieldErrorProps) {
  if (!error) return null;
  return <Text style={style}>{error.message || fallback}</Text>;
}

export default function RegisterScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { control, errors, handleRegister, handleSubmit, isPendingRegister } =
    useRegister();

  const genderOptions: Array<{
    label: string;
    value: GenderValue;
    icon: GenderIcon;
  }> = [
    { label: t("auth.men"), value: "pria", icon: "gender-male" },
    { label: t("auth.women"), value: "wanita", icon: "gender-female" },
  ];

  const required = t("common.required");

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
            paddingTop: insets.top + spacing.xl,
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
          <Text style={styles.title}>{t("auth.welcome")}</Text>

          <View style={styles.field}>
            <Controller
              control={control}
              name="fullName"
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label={t("auth.fullName")}
                  disableFullscreenUI={isPendingRegister}
                  onChangeText={onChange}
                  value={value}
                  autoCapitalize="words"
                />
              )}
            />
            <FieldError
              error={errors.fullName}
              fallback={required}
              style={styles.error}
            />
          </View>

          <View style={styles.field}>
            <Controller
              control={control}
              name="username"
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label={t("auth.username")}
                  disableFullscreenUI={isPendingRegister}
                  onChangeText={onChange}
                  value={value}
                  autoCapitalize="none"
                />
              )}
            />
            <FieldError
              error={errors.username}
              fallback={required}
              style={styles.error}
            />
          </View>

          <View style={styles.field}>
            <Controller
              control={control}
              name="email"
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <AppInput
                  label={t("auth.email")}
                  disableFullscreenUI={isPendingRegister}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            <FieldError
              error={errors.email}
              fallback={required}
              style={styles.error}
            />
          </View>

          {/* Gender */}
          <View style={styles.field}>
            <Controller
              control={control}
              name="gender"
              render={({ field: { onChange, value } }) => (
                <View>
                  <Text style={styles.label}>{t("auth.gender")}</Text>
                  <View style={styles.optionRow}>
                    {genderOptions.map((option) => {
                      const isActive = value === option.value;
                      return (
                        <Pressable
                          key={option.value}
                          onPress={() => onChange(option.value)}
                          disabled={isPendingRegister}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: isActive }}
                          style={({ pressed }) => [
                            styles.option,
                            isActive && styles.optionActive,
                            {
                              opacity: isPendingRegister
                                ? 0.6
                                : pressed
                                  ? 0.7
                                  : 1,
                            },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name={option.icon}
                            size={18}
                            color={
                              isActive
                                ? theme.primaryLabel
                                : theme.textSecondary
                            }
                          />
                          <Text
                            style={[
                              styles.optionText,
                              isActive && styles.optionTextActive,
                            ]}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            />
            <FieldError
              error={errors.gender}
              fallback={required}
              style={styles.error}
            />
          </View>

          <View style={styles.field}>
            <Controller
              control={control}
              name="password"
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <AppInput
                  disableFullscreenUI={isPendingRegister}
                  label={t("auth.password")}
                  onChangeText={onChange}
                  value={value}
                  isPassword
                />
              )}
            />
            <FieldError
              error={errors.password}
              fallback={required}
              style={styles.error}
            />
          </View>

          <View style={styles.field}>
            <Controller
              control={control}
              name="confirmPassword"
              rules={{ required: true }}
              render={({ field: { onChange, value } }) => (
                <AppInput
                  isPassword
                  disableFullscreenUI={isPendingRegister}
                  label={t("auth.confirmPassword")}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            <FieldError
              error={errors.confirmPassword}
              fallback={required}
              style={styles.error}
            />
          </View>

          {/* Satu-satunya violet solid di layar ini */}
          <Pressable
            onPress={handleSubmit(handleRegister)}
            disabled={isPendingRegister}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryButton,
              { opacity: isPendingRegister ? 0.7 : pressed ? 0.8 : 1 },
            ]}
          >
            {isPendingRegister ? (
              <ActivityIndicator size="small" color={theme.onPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>{t("auth.register")}</Text>
            )}
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.hint}>{t("auth.hasAccount")}</Text>
          <Pressable
            onPress={() => router.push("/public/login")}
            disabled={isPendingRegister}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.footerLink,
              { opacity: pressed ? 0.5 : 1 },
            ]}
          >
            <Text style={styles.link}>{t("auth.signIn")}</Text>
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

    label: {
      color: theme.textHint,
      fontSize: fontSize.xs,
      marginBottom: spacing.sm,
    },
    optionRow: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    option: {
      flex: 1,
      height: 48,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
    },
    optionActive: {
      borderColor: theme.primary,
    },
    optionText: {
      color: theme.textSecondary,
      fontSize: fontSize.md,
    },
    optionTextActive: {
      color: theme.primaryLabel,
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

    link: {
      color: theme.primaryLabel,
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
