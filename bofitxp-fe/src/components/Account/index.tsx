import { useState } from "react";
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
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useAuth } from "@/context/AuthContext";
import { ThemedView } from "@/components/themed-view";
import { ThemedText } from "@/components/themed-text";
import { spacing, radius, fontSize, fontWeight } from "@/constants/theme";
import AppModal from "@/components/app-modal";
import { useGlobalState } from "@/context/GlobalStateContext";
import { Controller } from "react-hook-form";
import AppInput from "@/components/app-input";
import useUpdateUser from "@/hooks/use-update-user";
import useUploadAvatar from "@/hooks/use-upload-avatar";
import { getBmiCategory } from "@/helpers/bmi";
import BmiClassificationCard from "@/components/BmiClassificationCard";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  onPress?: () => void;
  danger?: boolean;
  badge?: string;
}

const AccountIndex = () => {
  const theme = useAppTheme();
  const { t, language, changeLanguage } = useTranslation();
  const scheme = useColorScheme();
  const router = useRouter();
  const { authUser, logout } = useAuth();

  const [loggingOut, setLoggingOut] = useState<boolean>(false);
  const [isOpenBmiInfo, setIsOpenBmiInfo] = useState<boolean>(false);
  const [modalLanguage, setModalLanguage] = useState<boolean>(false);
  const { setIsOpenModalBmi } = useGlobalState();
  const { pickAndUpload, isUploadingAvatar } = useUploadAvatar();
  const [modalLogout, setModalLogout] = useState<boolean>(false);
  const isDarkMode = scheme === "dark";

  const bmiCategory = getBmiCategory(authUser?.body_mass_index, theme);

  console.log("BMI Category: ", bmiCategory);
  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      //   router.replace("/login");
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
      badge: authUser?.body_mass_index
        ? `${
            authUser?.body_mass_index != null
              ? Math.floor(authUser.body_mass_index * 100) / 100
              : "—"
          } BMI`
        : undefined,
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
    {
      id: "settings",
      label: t("account.settings"),
      icon: "cog-outline",
      //   onPress: () => router.push("/account/settings"),
    },
    {
      id: "faq",
      label: t("account.faq"),
      icon: "help-circle-outline",
      //   onPress: () => router.push("/account/faq"),
    },
    {
      id: "language",
      label: t("account.selectLanguage"),
      icon: "translate-variant",
      onPress: () => setModalLanguage(true),
    },
  ];

  const renderMenuItem = (item: MenuItem, isLast: boolean) => (
    <Pressable
      key={item.id}
      onPress={item.onPress}
      style={({ pressed }) => [
        styles.menuRow,
        {
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: theme.border,
          opacity: pressed ? 0.6 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.menuIconWrap,
          {
            backgroundColor: item.danger
              ? `${theme.danger}1A`
              : `${theme.primary}1A`,
          },
        ]}
      >
        <MaterialCommunityIcons
          name={item.icon}
          size={20}
          color={item.danger ? theme.danger : theme.primary}
        />
      </View>

      <Text
        style={[
          styles.menuLabel,
          { color: item.danger ? theme.danger : theme.text },
        ]}
      >
        {item.label}
      </Text>

      {item.badge && (
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.elevated, borderColor: theme.border },
          ]}
        >
          <Text style={{ fontSize: fontSize.xs, color: theme.textSecondary }}>
            {item.badge}
          </Text>
        </View>
      )}

      <MaterialCommunityIcons
        name="chevron-right"
        size={20}
        color={theme.textHint}
      />
    </Pressable>
  );

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header / Hero */}
      <View
        style={{
          paddingTop: 60,
          paddingBottom: spacing.xl,
          paddingHorizontal: spacing.md,
          backgroundColor: theme.elevated,
          borderBottomLeftRadius: radius.xl,
          borderBottomRightRadius: radius.xl,
        }}
      >
        <ThemedText
          style={{ fontSize: fontSize.xl, fontWeight: fontWeight.bold }}
        >
          Account
        </ThemedText>

        <View style={{ alignItems: "center", marginTop: spacing.lg }}>
          <View style={styles.avatarWrap}>
            <View
              style={[styles.avatarRing, { borderColor: theme.xpProgress }]}
            >
              {authUser?.avatarUrl ? (
                <Image
                  source={{ uri: authUser.avatarUrl }}
                  style={styles.avatar}
                />
              ) : (
                <View
                  style={[
                    styles.avatar,
                    {
                      backgroundColor: theme.primary,
                      justifyContent: "center",
                      alignItems: "center",
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: fontSize.xxl,
                      fontWeight: fontWeight.bold,
                      color: "#FFFFFF",
                    }}
                  >
                    {(authUser?.fullName ?? authUser?.username ?? "U")
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              onPress={pickAndUpload}
              disabled={isUploadingAvatar}
              style={[
                styles.editAvatarBtn,
                {
                  backgroundColor: isUploadingAvatar
                    ? `${theme.primary}80`
                    : theme.primary,
                  borderColor: theme.elevated,
                },
              ]}
            >
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <MaterialCommunityIcons name="camera" size={14} color="#FFFFFF" />
              )}
            </Pressable>
            {isUploadingAvatar && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="small" color={theme.primary} />
                <Text
                  style={[
                    styles.uploadingText,
                    { color: theme.text },
                  ]}
                >
                  {t("account.uploadingAvatar")}
                </Text>
              </View>
            )}
          </View>

          <Text
            style={{
              marginTop: spacing.sm,
              fontSize: fontSize.lg,
              fontWeight: fontWeight.semibold,
              color: theme.text,
            }}
          >
            {authUser?.fullName ?? authUser?.username ?? "Fitness Warrior"}
          </Text>
          <Text style={{ fontSize: fontSize.sm, color: theme.textHint }}>
            {authUser?.email ?? "—"}
          </Text>

          {/* Level / XP strip */}
          <View
            style={[
              styles.statsRow,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.statItem}>
              <MaterialCommunityIcons
                name="lightning-bolt"
                size={16}
                color={theme.xpProgress}
              />
              <Text style={[styles.statValue, { color: theme.text }]}>
                {authUser?.xp ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textHint }]}>
                XP
              </Text>
            </View>

            <View
              style={[styles.statDivider, { backgroundColor: theme.border }]}
            />

            <View style={styles.statItem}>
              <MaterialCommunityIcons
                name="trophy"
                size={16}
                color={theme.achievement}
              />
              <Text style={[styles.statValue, { color: theme.text }]}>
                {authUser?.level ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textHint }]}>
                Level
              </Text>
            </View>

            <View
              style={[styles.statDivider, { backgroundColor: theme.border }]}
            />

            <Pressable
              onPress={() => setIsOpenBmiInfo(true)}
              style={styles.statItem}
            >
              <MaterialCommunityIcons
                name="scale-bathroom"
                size={16}
                color={theme.combo}
              />
              <View
                style={[
                  styles.bmiBadge,
                  {
                    backgroundColor: bmiCategory.backgroundColor,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.bmiBadgeText,
                    {
                      color: bmiCategory.color,
                    },
                  ]}
                >
                  {bmiCategory.key}
                </Text>
              </View>
              <Text style={[styles.statLabel, { color: theme.textHint }]}>
                BMI
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Account section */}
      <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.lg }}>
        <Text
          style={{
            fontSize: fontSize.sm,
            fontWeight: fontWeight.semibold,
            color: theme.textHint,
            marginBottom: spacing.xs,
            marginLeft: spacing.xs,
          }}
        >
          ACCOUNT
        </Text>
        <ThemedView
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {accountMenu.map((item, i) =>
            renderMenuItem(item, i === accountMenu.length - 1),
          )}
        </ThemedView>
      </View>

      {/* Support section */}
      <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.lg }}>
        <Text
          style={{
            fontSize: fontSize.sm,
            fontWeight: fontWeight.semibold,
            color: theme.textHint,
            marginBottom: spacing.xs,
            marginLeft: spacing.xs,
          }}
        >
          SUPPORT
        </Text>
        <ThemedView
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {supportMenu.map((item, i) =>
            renderMenuItem(item, i === supportMenu.length - 1),
          )}
        </ThemedView>
      </View>

      {/* Logout */}
      <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.lg }}>
        <ThemedView
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => setModalLogout(true)}
            disabled={loggingOut}
            style={({ pressed }) => [
              styles.menuRow,
              {
                borderBottomWidth: 0,
                opacity: pressed || loggingOut ? 0.6 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.menuIconWrap,
                { backgroundColor: `${theme.danger}1A` },
              ]}
            >
              <MaterialCommunityIcons
                name="logout"
                size={20}
                color={theme.danger}
              />
            </View>
            <Text style={[styles.menuLabel, { color: theme.danger }]}>
              {loggingOut ? t("account.loggingOut") : t("account.logout")}
            </Text>
          </Pressable>
        </ThemedView>
      </View>

      <Text
        style={{
          textAlign: "center",
          marginTop: spacing.xl,
          fontSize: fontSize.xs,
          color: theme.textHint,
        }}
      >
        BofitXP v1.0.0
      </Text>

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
              style={styles.languageRow}
            >
              <Text style={[styles.languageText, { color: theme.text }]}>
                {item.label}
              </Text>
              {language === item.code && (
                <MaterialCommunityIcons
                  name="check"
                  size={20}
                  color={theme.primary}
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
        <Text style={[styles.modalLogoutTitle, { color: theme.text }]}>
          {t("account.logoutConfirm")}
        </Text>
      </AppModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  avatarWrap: {
    position: "relative",
  },
  modalLogoutTitle: {
    fontSize: fontSize.lg,
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    padding: 3,
    justifyContent: "center",
    alignItems: "center",
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  editAvatarBtn: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  uploadingOverlay: {
    position: "absolute",
    top: -30,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 6,
  },
  uploadingText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
  },
  statItem: {
    alignItems: "center",
    gap: 2,
    minWidth: 56,
  },
  statValue: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  statLabel: {
    fontSize: 10,
  },
  bmiBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },

  bmiBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm + 4,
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
  menuLabel: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  badge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    marginRight: spacing.xs,
  },
  languageList: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 1,
  },
  languageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  languageText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
});

export default AccountIndex;
