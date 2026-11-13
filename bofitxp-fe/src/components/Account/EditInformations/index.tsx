import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { ThemedView } from "@/components/themed-view";
import { ThemedText } from "@/components/themed-text";
import { fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import AppModal from "@/components/app-modal";
import AppInput from "@/components/app-input";
import useUpdateUser from "@/hooks/use-update-user";
import { useGlobalState } from "@/context/GlobalStateContext";
import { router } from "expo-router";
import { UserService } from "@/services/user.service";

interface InformationItem {
  id:
    | "fullName"
    | "username"
    | "email"
    | "password"
    | "gender"
    | "age"
    | "target_final";
  label: string;
  value: string;
  icon: string;
  type: "text" | "password" | "number" | "select";
  options?: Array<{ label: string; value: string }>;
}

const EditInformationIndex = () => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { authUser } = useAuth();
  const userService = new UserService();
  const { handleUpdateUser, isPendingUpdateUser } = useUpdateUser();
  const {
    setEmailForOtp,
    setPendingNewEmail,
    setPendingPassword,
    setCurrentPassword,
  } = useGlobalState();
  const [selectedField, setSelectedField] = useState<InformationItem | null>(
    null,
  );
  const [draftValue, setDraftValue] = useState<string>("");
  const [localCurrentPassword, setLocalCurrentPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldError, setFieldError] = useState("");

  const getDisplayValue = (field: InformationItem["id"]) => {
    const value = authUser?.[field as keyof typeof authUser];

    if (field === "password") return "••••••••";
    if (field === "gender") {
      return value
        ? value === "pria"
          ? t("auth.men")
          : value === "wanita"
            ? t("auth.women")
            : String(value).charAt(0).toUpperCase() + String(value).slice(1)
        : t("common.notSet");
    }
    if (field === "age") {
      return value
        ? t("common.ageYears", { age: value })
        : t("common.notSet");
    }
    if (field === "target_final") {
      const targetValue =
        (authUser as any)?.target_final ?? (authUser as any)?.targetFinal;
      if (!targetValue) return t("common.notSet");
      if (targetValue === "weight_loss") return t("account.target.weight_loss");
      if (targetValue === "muscle_gain") return t("account.target.muscle_gain");
      if (targetValue === "maintain_fitness")
        return t("account.target.maintain_fitness");
      if (targetValue === "endurance") return t("account.target.endurance");
      return String(targetValue)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
    }

    if (!value || String(value).trim() === "") return t("common.notSet");
    return String(value);
  };

  const informationList: InformationItem[] = [
    {
      id: "fullName",
      label: t("auth.fullName"),
      value: getDisplayValue("fullName"),
      icon: "account-outline",
      type: "text",
    },
    {
      id: "username",
      label: t("auth.username"),
      value: getDisplayValue("username"),
      icon: "account-circle-outline",
      type: "text",
    },
    {
      id: "email",
      label: t("auth.email"),
      value: getDisplayValue("email"),
      icon: "email-outline",
      type: "text",
    },
    {
      id: "password",
      label: t("auth.password"),
      value: getDisplayValue("password"),
      icon: "lock-outline",
      type: "password",
    },
    {
      id: "gender",
      label: t("auth.gender"),
      value: getDisplayValue("gender"),
      icon: "gender-male-female",
      type: "select",
      options: [
        { label: t("auth.men"), value: "pria" },
        { label: t("auth.women"), value: "wanita" },
      ],
    },
    {
      id: "age",
      label: t("auth.age"),
      value: getDisplayValue("age"),
      icon: "calendar-month-outline",
      type: "number",
    },
    {
      id: "target_final",
      label: t("account.targetLabel"),
      value: getDisplayValue("target_final"),
      icon: "target",
      type: "select",
      options: [
        { label: t("account.target.weight_loss"), value: "weight_loss" },
        { label: t("account.target.muscle_gain"), value: "muscle_gain" },
        { label: t("account.target.maintain_fitness"), value: "maintain_fitness" },
        { label: t("account.target.endurance"), value: "endurance" },
      ],
    },
  ];

  const openEditModal = (item: InformationItem) => {
    const currentValue =
      item.id === "password"
        ? ""
        : item.id === "age"
          ? String((authUser as any)?.age ?? "")
          : item.id === "target_final"
            ? String(
                (authUser as any)?.target_final ??
                  (authUser as any)?.targetFinal ??
                  "",
              )
            : item.id === "gender"
              ? String((authUser as any)?.gender ?? "")
              : String((authUser as any)?.[item.id] ?? "");

    setSelectedField(item);
    setDraftValue(currentValue);
  };

  const handleSaveField = async () => {
    if (!selectedField) return;

    const payload: Record<string, string | number> = {};

    if (selectedField.id === "password") {
      if (!localCurrentPassword.trim()) {
        setFieldError(t("validation.currentPasswordRequired"));
        return;
      }

      if (!draftValue.trim()) {
        setFieldError(t("validation.passwordRequired"));
        return;
      }

      if (draftValue.trim().length < 8) {
        setFieldError(t("validation.passwordMin"));
        return;
      }

      if (!confirmPassword.trim()) {
        setFieldError(t("validation.confirmPasswordRequired"));
        return;
      }

      if (confirmPassword.trim() !== draftValue.trim()) {
        setFieldError(t("validation.passwordMismatch"));
        return;
      }

      setCurrentPassword(localCurrentPassword.trim());
      setPendingPassword(draftValue.trim());
      setEmailForOtp(authUser?.email ?? null);
      router.push({
        pathname: "/private/send-otp",
        params: { key: "password" },
      });
      setSelectedField(null);
      setDraftValue("");
      setLocalCurrentPassword("");
      setConfirmPassword("");
      setFieldError("");
      return;
    }

    if (selectedField.id === "email") {
      const trimmedEmail = draftValue.trim();

      if (!trimmedEmail) {
        setFieldError(t("validation.emailEmpty"));
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        setFieldError(t("validation.emailInvalid"));
        return;
      }

      if (
        authUser?.email &&
        trimmedEmail.toLowerCase() === authUser.email.toLowerCase()
      ) {
        setFieldError(t("validation.emailSame"));
        return;
      }

      try {
        await userService.requestEmailChange(trimmedEmail);
        setPendingNewEmail(trimmedEmail);
        setEmailForOtp(trimmedEmail);
        setFieldError("");
        router.push({
          pathname: "/private/send-otp",
          params: { key: "email" },
        });
        setSelectedField(null);
        setDraftValue("");
      } catch (error: any) {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          t("validation.emailUnavailable");
        setFieldError(message);
      }
      return;
    }

    if (selectedField.id === "age") {
      if (draftValue.trim() === "") return;
      payload.age = Number(draftValue);
    } else if (selectedField.id === "gender") {
      if (!draftValue.trim()) return;
      payload.gender = draftValue;
    } else if (selectedField.id === "target_final") {
      if (!draftValue.trim()) return;
      payload.target_final = draftValue;
    } else {
      if (!draftValue.trim()) return;
      payload[selectedField.id] = draftValue.trim();
    }

    try {
      await handleUpdateUser(payload as any);
    } finally {
      setSelectedField(null);
      setDraftValue("");
      setLocalCurrentPassword("");
      setConfirmPassword("");
      setFieldError("");
    }
  };

  const renderFieldInput = () => {
    if (!selectedField) return null;

    if (selectedField.id === "password") {
      return (
        <View style={styles.passwordGroup}>
          <AppInput
            label={t("auth.currentPassword")}
            value={localCurrentPassword}
            onChangeText={(value) => {
              setLocalCurrentPassword(value);
              if (fieldError) setFieldError("");
            }}
            secureTextEntry
            isPassword
            placeholder={t("auth.currentPassword")}
            error={fieldError}
          />
          <AppInput
            label={t("auth.newPassword")}
            value={draftValue}
            onChangeText={(value) => {
              setDraftValue(value);
              if (fieldError) setFieldError("");
            }}
            secureTextEntry
            isPassword
            placeholder={t("auth.newPassword")}
            error={fieldError}
          />
          <AppInput
            label={t("auth.confirmPassword")}
            value={confirmPassword}
            onChangeText={(value) => {
              setConfirmPassword(value);
              if (fieldError) setFieldError("");
            }}
            secureTextEntry
            isPassword
            placeholder={t("auth.confirmPassword")}
            error={fieldError}
          />
        </View>
      );
    }

    if (selectedField.type === "select") {
      return (
        <View style={styles.optionGroup}>
          {selectedField.options?.map((option) => {
            const isActive = draftValue === option.value;

            return (
              <Pressable
                key={option.value}
                onPress={() => setDraftValue(option.value)}
                style={[
                  styles.optionButton,
                  {
                    backgroundColor: isActive
                      ? `${theme.primary}1A`
                      : theme.elevated,
                    borderColor: isActive ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    { color: isActive ? theme.primary : theme.text },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      );
    }

    const friendlyLabel =
      selectedField.id === "email"
        ? t("account.newEmail")
        : selectedField.type === "password"
          ? t("auth.newPassword")
          : selectedField.label;

    const friendlyPlaceholder =
      selectedField.id === "email"
        ? "Enter your new email address"
        : selectedField.type === "password"
          ? "Create a new password"
          : `Enter ${selectedField.label.toLowerCase()}`;

    return (
      <AppInput
        label={friendlyLabel}
        value={draftValue}
        onChangeText={(value) => {
          setDraftValue(value);
          if (fieldError) setFieldError("");
        }}
        keyboardType={selectedField.type === "number" ? "numeric" : "default"}
        secureTextEntry={selectedField.type === "password"}
        isPassword={selectedField.type === "password"}
        placeholder={friendlyPlaceholder}
        autoCapitalize={selectedField.id === "email" ? "none" : "sentences"}
        error={fieldError}
      />
    );
  };

  return (
    <>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={{
          paddingHorizontal: spacing.md,
          paddingTop: 50,
          paddingBottom: spacing.xxl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.push("/private/(tabs)/account")}>
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              style={{
                borderColor: theme.border,
                borderRadius: 8,
                borderWidth: 1,
                padding: spacing.sm,
              }}
              color={theme.textHint}
            />
          </Pressable>
          <View>
            <ThemedText style={styles.title}>{t("account.editInformation")}</ThemedText>
            <Text style={[styles.subtitle, { color: theme.textHint }]}>
              {t("account.personalDetails")}
            </Text>
          </View>
        </View>

        <ThemedView
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {informationList.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() => openEditModal(item)}
              style={({ pressed }) => [
                styles.menuRow,
                {
                  borderBottomWidth:
                    index === informationList.length - 1 ? 0 : 1,
                  borderBottomColor: theme.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.menuIconWrap,
                  { backgroundColor: `${theme.primary}1A` },
                ]}
              >
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={20}
                  color={theme.primary}
                />
              </View>

              <View style={styles.textWrap}>
                <Text style={[styles.labelText, { color: theme.textHint }]}>
                  {item.label}
                </Text>
                <Text style={[styles.valueText, { color: theme.text }]}>
                  {item.value}
                </Text>
              </View>

              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={theme.textHint}
              />
            </Pressable>
          ))}
        </ThemedView>
      </ScrollView>

      <AppModal
        visible={!!selectedField}
        title={
          selectedField?.id === "email"
            ? t("account.updateEmail")
            : selectedField?.id === "password"
              ? t("account.updatePassword")
              : selectedField?.label ?? t("account.editInformation")
        }
        onClose={() => {
          setSelectedField(null);
          setDraftValue("");
          setFieldError("");
          setLocalCurrentPassword("");
          setConfirmPassword("");
        }}
        onConfirm={handleSaveField}
        confirmText={t("common.save")}
        isConfirmLoading={isPendingUpdateUser}
      >
        {renderFieldInput()}
      </AppModal>
    </>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    marginBottom: spacing.md,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: fontSize.sm,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  textWrap: {
    flex: 1,
  },
  labelText: {
    fontSize: fontSize.xs,
    marginBottom: 2,
  },
  valueText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  passwordGroup: {
    gap: 12,
  },
  optionGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  optionButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  optionText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
});

export default EditInformationIndex;
