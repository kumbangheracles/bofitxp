import { useMemo } from "react";
import { ScrollView, Text, View, ActivityIndicator, StyleSheet } from "react-native";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useFaq } from "@/hooks/use-faq";
import { fontSize, fontWeight, radius, spacing } from "@/constants/theme";

const MAX_FAQ_DISPLAY = 7;

export default function SettingsScreen() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const { faqs, isFaqLoading } = useFaq();

  const displayFaqs = faqs.slice(0, MAX_FAQ_DISPLAY);

  if (isFaqLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: theme.text }]}>{t("account.faq")}</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        {t("account.faqSubtitle")}
      </Text>

      {displayFaqs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.empty, { color: theme.textSecondary }]}>
            {t("account.faqEmpty")}
          </Text>
        </View>
      ) : (
        displayFaqs.map((faq) => (
          <View key={faq.id} style={[styles.card, { backgroundColor: theme.elevated }]}>
            <Text style={[styles.question, { color: theme.text }]}>{faq.question}</Text>
            <Text style={[styles.answer, { color: theme.textSecondary }]}>{faq.answer}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

function createStyles(_theme: ReturnType<typeof useAppTheme>) {
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    content: {
      paddingTop: 56,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xxl,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: fontSize.xl,
      fontWeight: fontWeight.bold,
      marginBottom: spacing.xs,
    },
    subtitle: {
      fontSize: fontSize.sm,
      marginBottom: spacing.lg,
    },
    emptyContainer: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: spacing.xxl,
    },
    empty: {
      fontSize: fontSize.sm,
      textAlign: "center",
    },
    card: {
      borderRadius: radius.md,
      padding: spacing.lg,
      marginBottom: spacing.md,
    },
    question: {
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
      marginBottom: spacing.xs,
    },
    answer: {
      fontSize: fontSize.sm,
      lineHeight: 20,
    },
  });
}
