import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  StyleSheet,
  Appearance,
  useColorScheme,
  ActivityIndicator,
  Linking,
  Switch,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useAuth } from "@/context/AuthContext";
import {
  AppTheme,
  Fonts,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";
import AppModal from "@/components/app-modal";
import { useGlobalState } from "@/context/GlobalStateContext";
import useUploadAvatar from "@/hooks/use-upload-avatar";
import { getBmiCategory } from "@/helpers/bmi";
import BmiClassificationCard from "@/components/BmiClassificationCard";
import { useNotificationPreferences } from "@/hooks/use-notification-preferences";
import {
  IS_EXPO_GO,
  getPushPermissions,
  requestPushPermissions,
} from "@/helpers/pushNotifications";
import pushService from "@/services/push.service";
import { useAppAlert } from "@/context/AppAlertContext";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  onPress?: () => void;
  danger?: boolean;
  badge?: string;
}

const AVATAR_SIZE = 72;

const AccountIndex = () => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t, language, changeLanguage } = useTranslation();
  const scheme = useColorScheme();
  const router = useRouter();
  const { authUser, logout } = useAuth();
  const { showAlert } = useAppAlert();

  const [loggingOut, setLoggingOut] = useState<boolean>(false);
  const [isOpenBmiInfo, setIsOpenBmiInfo] = useState<boolean>(false);
  const [modalLanguage, setModalLanguage] = useState<boolean>(false);
  const { setIsOpenModalBmi } = useGlobalState();
  const { pickAndUpload, isUploadingAvatar } = useUploadAvatar();
  const [modalLogout, setModalLogout] = useState<boolean>(false);
  const [pushPermission, setPushPermission] = useState<
    "granted" | "denied" | "undetermined"
  >("undetermined");
  const [isPushUpdating, setIsPushUpdating] = useState(false);
  const {
    data: notifPrefs,
    update: updateNotifPrefs,
    isLoading: isNotifPrefsLoading,
  } = useNotificationPreferences();
  const isDarkMode = scheme === "dark";
  useEffect(() => {
    void (async () => {
      const p = await getPushPermissions();
      if (!p) {
        setPushPermission("undetermined");
        return;
      }
      setPushPermission(
        p.granted ? "granted" : p.canAskAgain ? "undetermined" : "denied",
      );
    })();
  }, []);

  const applyPushPermission = async (): Promise<boolean> => {
    const saveEnabled = async () => {
      await updateNotifPrefs({ pushEnabled: true });
    };

    if (IS_EXPO_GO) {
      await saveEnabled();
      showAlert({
        title: t("notifications.settingsTitle"),
        message: t("notifications.unavailableInExpoGo"),
      });
      return true;
    }

    const current = await getPushPermissions();
    if (!current) {
      await saveEnabled();
      showAlert({
        title: t("notifications.settingsTitle"),
        message: t("notifications.unavailable"),
      });
      return true;
    }

    if (current.granted) {
      setPushPermission("granted");
      await saveEnabled();
      try {
        const reg = await pushService.registerDevice();
        if (reg === null) {
          console.warn("push device not registered (no token/device id)");
        }
      } catch (e) {
        console.warn("register push device failed:", e);
      }
      return true;
    }

    if (!current.canAskAgain) {
      setPushPermission("denied");
      showAlert({
        title: t("notifications.settingsTitle"),
        message: t("notifications.permissionDenied"),
        cancelText: t("common.close"),
        confirmText: t("account.settings"),
        onConfirm: () => {
          void Linking.openSettings().catch(() => {});
        },
      });
      return false;
    }

    return await new Promise<boolean>((resolve) => {
      showAlert({
        title: t("notifications.primingTitle"),
        message: t("notifications.primingBody"),
        cancelText: t("notifications.primingLater"),
        onCancel: () => resolve(false),
        confirmText: t("notifications.primingAllow"),
        onConfirm: () => {
          void (async () => {
            try {
              const asked = await requestPushPermissions();
              if (!asked) {
                await saveEnabled();
                showAlert({
                  title: t("notifications.settingsTitle"),
                  message: t("notifications.unavailable"),
                });
                resolve(true);
                return;
              }
              const granted = asked.granted;
              setPushPermission(granted ? "granted" : "denied");
              if (!granted) {
                resolve(false);
                return;
              }
              await saveEnabled();
              try {
                await pushService.registerDevice();
              } catch (e) {
                console.warn("register push device failed:", e);
              }
              resolve(true);
            } catch (e: any) {
              console.warn("push permission enable failed:", e);
              const msg =
                e?.response?.data?.meta?.message ||
                e?.message ||
                t("common.error");
              showAlert({
                title: t("notifications.settingsTitle"),
                message: String(msg),
              });
              resolve(false);
            }
          })();
        },
        onDismiss: () => resolve(false),
      });
    });
  };

  const bmi = authUser?.body_mass_index;
  const bmiCategory = getBmiCategory(bmi, theme);
  const bmiValue =
    bmi != null ? (Math.floor(bmi * 100) / 100).toFixed(1) : null;

  const displayName =
    authUser?.fullName ?? authUser?.username ?? "Fitness Warrior";

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSelectLanguage = async (code: string) => {
    await changeLanguage(code);
    setModalLanguage(false);
  };

  const accountMenu: MenuItem[] = [
    {
      id: "edit-info",
      label: t("account.editProfile"),
      icon: "account-edit-outline",
      onPress: () => router.push("/private/edit-information"),
    },
    {
      id: "edit-bmi",
      label: t("account.editBMI"),
      icon: "scale-bathroom",
      onPress: () => setIsOpenModalBmi(true),
      badge: bmiValue ? `${bmiValue} BMI` : undefined,
    },
  ];

  const supportMenu: MenuItem[] = [
    {
      id: "theme",
      label: isDarkMode
        ? t("account.switchToLight")
        : t("account.switchToDark"),
      icon: isDarkMode ? "weather-sunny" : "weather-night",
      onPress: () => Appearance.setColorScheme(isDarkMode ? "light" : "dark"),
    },
    // {
    //   id: "settings",
    //   label: t("account.settings"),
    //   icon: "cog-outline",
    //   onPress: () => router.push("/private/settings"),
    // },
    {
      id: "faq",
      label: t("account.faq"),
      icon: "help-circle-outline",
      onPress: () => router.push("/private/settings"),
    },
    {
      id: "upgrade-plan",
      label: "Upgrade Plan",
      icon: "help-circle-outline",
      onPress: () => router.push("/private/upgrade-plan"),
    },
    {
      id: "language",
      label: t("account.selectLanguage"),
      icon: "translate-variant",
      onPress: () => setModalLanguage(true),
    },
  ];

  const renderMenuItem = (item: MenuItem, index: number) => (
    <Pressable
      key={item.id}
      onPress={item.onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.menuRow,
        index > 0 && styles.menuDivider,
        { opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <MaterialCommunityIcons
        name={item.icon}
        size={20}
        color={item.danger ? theme.danger : theme.textSecondary}
      />
      <Text
        style={[styles.menuLabel, item.danger && { color: theme.danger }]}
        numberOfLines={1}
      >
        {item.label}
      </Text>
      {item.badge ? <Text style={styles.badge}>{item.badge}</Text> : null}
      <MaterialCommunityIcons
        name="chevron-right"
        size={18}
        color={theme.textHint}
      />
    </Pressable>
  );

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Text style={styles.pageTitle}>{t("account.pageTitle")}</Text>

      {/* Profil */}
      <View style={styles.profileRow}>
        <View>
          {authUser?.avatarUrl ? (
            <Image
              source={{ uri: authUser.avatarUrl }}
              style={[styles.avatar, isUploadingAvatar && { opacity: 0.4 }]}
            />
          ) : (
            <View
              style={[
                styles.avatar,
                styles.avatarFallback,
                isUploadingAvatar && { opacity: 0.4 },
              ]}
            >
              <Text style={styles.avatarInitial}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          {isUploadingAvatar ? (
            <View style={styles.avatarSpinner}>
              <ActivityIndicator size="small" color={theme.text} />
            </View>
          ) : null}

          {/* Satu-satunya violet solid di layar ini */}
          <Pressable
            onPress={pickAndUpload}
            disabled={isUploadingAvatar}
            accessibilityRole="button"
            accessibilityLabel={t("account.editProfile")}
            style={[styles.cameraButton, isUploadingAvatar && { opacity: 0.5 }]}
          >
            <MaterialCommunityIcons
              name="camera"
              size={14}
              color={theme.primary}
            />
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.hint} numberOfLines={1}>
            {authUser?.email ?? "—"}
          </Text>
          {isUploadingAvatar ? (
            <Text style={[styles.hint, { marginTop: spacing.xs }]}>
              {t("account.uploadingAvatar")}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Statistik: XP, level, BMI */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.eyebrow}>{t("home.totalXP")}</Text>
          <Text style={[styles.statValue, { color: theme.xp }]}>
            {(authUser?.xp ?? 0).toLocaleString("id-ID")}
          </Text>
        </View>

        <View style={[styles.stat, styles.statDivider]}>
          <Text style={styles.eyebrow}>{t("home.currentLevel")}</Text>
          <Text style={styles.statValue}>{authUser?.level ?? 0}</Text>
        </View>

        <Pressable
          onPress={() => setIsOpenBmiInfo(true)}
          accessibilityRole="button"
          style={[styles.stat, styles.statDivider]}
        >
          <Text style={styles.eyebrow}>BMI</Text>
          <Text style={styles.statValue}>{bmiValue ?? "—"}</Text>
          {bmiValue ? (
            <View style={styles.bmiCategoryRow}>
              <View
                style={[styles.bmiDot, { backgroundColor: bmiCategory.color }]}
              />
              <Text style={styles.hint} numberOfLines={1}>
                {bmiCategory.key}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Profil */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("account.sectionProfile")}</Text>
        {accountMenu.map(renderMenuItem)}
      </View>

      {/* Notifikasi */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {t("notifications.settingsTitle")}
        </Text>
        <View style={styles.menuRow}>
          <MaterialCommunityIcons
            name="bell-outline"
            size={20}
            color={theme.textSecondary}
          />
          <Text style={styles.menuLabel}>{t("notifications.pushEnabled")}</Text>
          <Switch
            value={!!notifPrefs?.pushEnabled}
            disabled={isPushUpdating || isNotifPrefsLoading}
            onValueChange={(v) => {
              void (async () => {
                setIsPushUpdating(true);
                try {
                  if (v) {
                    const ok = await applyPushPermission();
                    if (!ok) {
                      await updateNotifPrefs({ pushEnabled: false }).catch(
                        () => {},
                      );
                    }
                  } else {
                    await updateNotifPrefs({ pushEnabled: false });
                  }
                } catch (e: any) {
                  console.warn("push toggle failed:", e);
                  const msg =
                    e?.response?.data?.meta?.message ||
                    e?.message ||
                    t("common.error");
                  showAlert({
                    title: t("notifications.settingsTitle"),
                    message: String(msg),
                  });
                } finally {
                  setIsPushUpdating(false);
                }
              })();
            }}
          />
        </View>
        <Text
          style={[
            styles.hint,
            { marginTop: spacing.xs, paddingHorizontal: spacing.xs },
          ]}
        >
          {IS_EXPO_GO
            ? t("notifications.unavailableInExpoGo")
            : pushPermission === "denied"
              ? t("notifications.permissionDenied")
              : notifPrefs?.pushEnabled && pushPermission !== "granted"
                ? t("notifications.permissionDenied")
                : t("notifications.quietHours")}
        </Text>
        {(
          [
            ["pushStreak", "notifications.streak"],
            ["pushQuests", "notifications.quests"],
            ["pushSummary", "notifications.summary"],
            ["pushCoach", "notifications.coach"],
            ["bubbleEnabled", "notifications.bubble"],
          ] as const
        ).map(([key, labelKey]) => (
          <View key={key} style={[styles.menuRow, styles.menuDivider]}>
            <Text style={[styles.menuLabel, { marginLeft: 28 }]}>
              {t(labelKey)}
            </Text>
            <Switch
              value={!!notifPrefs?.[key]}
              disabled={
                isPushUpdating ||
                (key !== "bubbleEnabled" && !notifPrefs?.pushEnabled)
              }
              onValueChange={(v) => {
                void (async () => {
                  try {
                    await updateNotifPrefs({ [key]: v } as any);
                  } catch (e) {
                    console.warn("notification pref toggle failed:", e);
                    showAlert({
                      title: t("notifications.settingsTitle"),
                      message: t("common.error"),
                    });
                  }
                })();
              }}
            />
          </View>
        ))}
      </View>

      {/* Bantuan */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("account.sectionSupport")}</Text>
        {supportMenu.map(renderMenuItem)}
      </View>

      {/* Logout */}
      <View style={styles.section}>
        <Pressable
          onPress={() => setModalLogout(true)}
          disabled={loggingOut}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.menuRow,
            { opacity: pressed || loggingOut ? 0.6 : 1 },
          ]}
        >
          <MaterialCommunityIcons
            name="logout"
            size={20}
            color={theme.danger}
          />
          <Text style={[styles.menuLabel, { color: theme.danger }]}>
            {loggingOut ? t("account.loggingOut") : t("account.logout")}
          </Text>
        </Pressable>
      </View>

      <Text style={styles.version}>BofitXP v1.0.1</Text>

      <AppModal
        visible={isOpenBmiInfo}
        title={t("account.bmiClassification")}
        onClose={() => setIsOpenBmiInfo(false)}
      >
        <BmiClassificationCard theme={theme} />
      </AppModal>

      <AppModal
        visible={modalLanguage}
        title={t("account.selectLanguage")}
        onClose={() => setModalLanguage(false)}
        cancelText={t("common.close")}
      >
        <View style={styles.languageList}>
          {[
            { code: "en", label: t("account.languageEn") },
            { code: "id", label: t("account.languageId") },
          ].map((item) => (
            <Pressable
              key={item.code}
              onPress={() => handleSelectLanguage(item.code)}
              accessibilityRole="button"
              style={styles.languageRow}
            >
              <Text style={styles.languageText}>{item.label}</Text>
              {language === item.code && (
                <MaterialCommunityIcons
                  name="check"
                  size={20}
                  color={theme.primaryLabel}
                />
              )}
            </Pressable>
          ))}
        </View>
      </AppModal>

      <AppModal
        visible={modalLogout}
        cancelText={t("common.cancel")}
        onClose={() => setModalLogout(false)}
        confirmText={t("common.yes")}
        onCancel={() => setModalLogout(false)}
        confirmVariant="primary"
        cancelVariant="default"
        onConfirm={handleLogout}
        isCancelLoading={loggingOut}
        isConfirmLoading={loggingOut}
      >
        <Text style={styles.modalLogoutTitle}>
          {t("account.logoutConfirm")}
        </Text>
      </AppModal>
    </ScrollView>
  );
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    content: {
      paddingTop: 50,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.xxl,
    },
    pageTitle: {
      color: theme.text,
      fontSize: fontSize.xl,
      fontWeight: fontWeight.semibold,
    },
    hint: {
      color: theme.textHint,
      fontSize: fontSize.sm,
    },
    eyebrow: {
      color: theme.textHint,
      fontSize: fontSize.xs,
    },

    profileRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      marginTop: spacing.lg,
    },
    avatar: {
      width: AVATAR_SIZE,
      height: AVATAR_SIZE,
      borderRadius: radius.full,
    },
    avatarFallback: {
      backgroundColor: theme.elevated,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarInitial: {
      color: theme.text,
      fontSize: fontSize.xxl,
      fontWeight: fontWeight.semibold,
    },
    avatarSpinner: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
    },
    cameraButton: {
      position: "absolute",
      right: -2,
      bottom: -2,
      width: 28,
      height: 28,
      borderRadius: radius.full,
      borderWidth: 2,
      borderColor: theme.background,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    name: {
      color: theme.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
    },

    statsRow: {
      flexDirection: "row",
      marginTop: spacing.lg,
      paddingVertical: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    stat: {
      flex: 1,
      alignItems: "center",
      gap: 2,
    },
    statDivider: {
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    statValue: {
      color: theme.text,
      fontFamily: Fonts.mono,
      fontSize: fontSize.xl,
      fontWeight: fontWeight.semibold,
      fontVariant: ["tabular-nums"],
    },
    bmiCategoryRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    bmiDot: {
      width: 6,
      height: 6,
      borderRadius: radius.full,
    },

    section: {
      marginTop: spacing.lg,
    },
    sectionTitle: {
      color: theme.textHint,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
      marginBottom: spacing.xs,
    },
    menuRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      minHeight: 52,
    },
    menuDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    menuLabel: {
      flex: 1,
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
    badge: {
      color: theme.textSecondary,
      fontFamily: Fonts.mono,
      fontSize: fontSize.sm,
      fontVariant: ["tabular-nums"],
    },

    version: {
      textAlign: "center",
      marginTop: spacing.xl,
      fontSize: fontSize.xs,
      color: theme.textHint,
    },

    modalLogoutTitle: {
      color: theme.text,
      fontSize: fontSize.lg,
    },
    languageList: {
      paddingVertical: spacing.xs,
    },
    languageRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      minHeight: 48,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
    languageText: {
      color: theme.text,
      fontSize: fontSize.md,
      fontWeight: fontWeight.medium,
    },
  });

export default AccountIndex;
