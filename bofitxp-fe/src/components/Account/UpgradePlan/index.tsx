import { AppTheme, fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useCustomToast } from "@/context/CostumToastProvider";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type PlanId = "free" | "pro";

type PlanFeature = {
  key: string;
  label: string;
  proOnly?: boolean;
};

type PlanCardProps = {
  title: string;
  description?: string;
  features: PlanFeature[];
  isCurrent: boolean;
  isPro?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  theme: AppTheme;
  currentLabel: string;
  proOnlyLabel: string;
};

function PlanCard({
  title,
  description,
  features,
  isCurrent,
  isPro,
  actionLabel,
  onAction,
  theme,
  currentLabel,
  proOnlyLabel,
}: PlanCardProps) {
  const styles = useMemo(() => createCardStyles(theme, !!isPro), [theme, isPro]);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          {isCurrent ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{currentLabel}</Text>
            </View>
          ) : null}
        </View>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>

      <View style={styles.featureList}>
        {features.map((feature) => (
          <View key={feature.key} style={styles.featureRow}>
            <MaterialCommunityIcons
              name="check"
              size={18}
              color={theme.success}
              style={styles.featureIcon}
            />
            <Text style={styles.featureText}>{feature.label}</Text>
            {feature.proOnly ? (
              <View style={styles.proOnlyTag}>
                <Text style={styles.proOnlyText}>{proOnlyLabel}</Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>

      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => [styles.actionButton, pressed && styles.actionPressed]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const UpgradePlanIndex = () => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const { showToast } = useCustomToast();
  const insets = useSafeAreaInsets();

  const currentPlan = "free" as PlanId;

  const freeFeatures: PlanFeature[] = [
    { key: "generateLimited", label: t("upgradePlan.features.generateLimited") },
    { key: "customRoutine", label: t("upgradePlan.features.customRoutine") },
  ];

  const proFeatures: PlanFeature[] = [
    {
      key: "generateFull",
      label: t("upgradePlan.features.generateFull"),
      proOnly: true,
    },
    { key: "everythingInFree", label: t("upgradePlan.features.everythingInFree") },
    { key: "aiCoach", label: t("upgradePlan.features.aiCoach"), proOnly: true },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.xl },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          hitSlop={8}
          style={({ pressed }) => [styles.backButton, pressed && styles.backPressed]}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("upgradePlan.title")}</Text>
      </View>

      <View style={styles.intro}>
        <Text style={styles.subtitle}>{t("upgradePlan.subtitle")}</Text>
      </View>

      <View style={styles.cards}>
        <PlanCard
          title={t("upgradePlan.free")}
          features={freeFeatures}
          isCurrent={currentPlan === "free"}
          theme={theme}
          currentLabel={t("upgradePlan.badgeActive")}
          proOnlyLabel={t("upgradePlan.proOnly")}
        />

        <PlanCard
          title={t("upgradePlan.pro")}
          features={proFeatures}
          isCurrent={currentPlan === "pro"}
          isPro
          theme={theme}
          currentLabel={t("upgradePlan.badgeActive")}
          proOnlyLabel={t("upgradePlan.proOnly")}
          actionLabel={currentPlan === "pro" ? undefined : t("upgradePlan.upgradeToPro")}
          onAction={
            currentPlan === "pro"
              ? undefined
              : () => showToast(t("upgradePlan.comingSoon"), undefined, "info")
          }
        />
      </View>
    </ScrollView>
  );
};

export default UpgradePlanIndex;

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      paddingHorizontal: spacing.md,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: spacing.sm,
    },
    backButton: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: -spacing.sm,
      borderRadius: radius.full,
    },
    backPressed: {
      opacity: 0.6,
    },
    headerTitle: {
      flex: 1,
      color: theme.text,
      fontSize: fontSize.lg,
      fontWeight: fontWeight.semibold,
    },
    intro: {
      marginTop: spacing.xs,
      marginBottom: spacing.lg,
    },
    subtitle: {
      color: theme.textSecondary,
      fontSize: fontSize.md,
      lineHeight: 22,
    },
    cards: {
      gap: spacing.md,
    },
  });
}

function createCardStyles(theme: AppTheme, isPro: boolean) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: isPro ? theme.primary : theme.border,
      padding: spacing.lg,
    },
    cardHeader: {
      marginBottom: spacing.md,
      gap: spacing.xs,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    title: {
      color: theme.text,
      fontSize: fontSize.xl,
      fontWeight: fontWeight.bold,
    },
    description: {
      color: theme.textSecondary,
      fontSize: fontSize.sm,
      lineHeight: 20,
    },
    badge: {
      alignSelf: "flex-start",
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: spacing.xs,
      borderRadius: radius.full,
      backgroundColor: theme.backgroundSelected,
      borderWidth: 1,
      borderColor: theme.border,
    },
    badgeText: {
      color: theme.textSecondary,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.medium,
    },
    featureList: {
      gap: spacing.sm + 2,
    },
    featureRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
    },
    featureIcon: {
      marginTop: 2,
    },
    featureText: {
      flex: 1,
      color: theme.text,
      fontSize: fontSize.md,
      lineHeight: 22,
    },
    proOnlyTag: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: theme.primary,
      backgroundColor: theme.primarySoft,
    },
    proOnlyText: {
      color: theme.primaryLabel,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.medium,
    },
    actionButton: {
      marginTop: spacing.lg,
      minHeight: 48,
      borderRadius: radius.md,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: spacing.md,
    },
    actionPressed: {
      backgroundColor: theme.primaryHover,
    },
    actionText: {
      color: theme.onPrimary,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
  });
}