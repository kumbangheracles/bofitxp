import { useMemo } from "react";
import { ScrollView, Text, View, ActivityIndicator, StyleSheet } from "react-native";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";
import { useFaq } from "@/hooks/use-faq";

const MAX_FAQ_DISPLAY = 7;

export default function SettingsScreen() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const { faqs, isFaqLoading } = useFaq();

  const displayFaqs = faqs.slice(0, MAX_FAQ_DISPLAY);

  if (isFaqLoading) {
    return (
      <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </ScrollView>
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
          <View key={faq.id} style={styles.card}>
            <Text style={[styles.question, { color: theme.text }]}>
              {faq.question}
            </Text>
            <Text style={[styles.answer, { color: theme.textSecondary }]}>
              {faq.answer}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>) {
  return StyleSheet.create({
    container: {
      paddingTop: 56,
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    content: {
      paddingTop: 0,
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: 20,
      fontWeight: "700" as const,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 14,
      marginBottom: 20,
    },
    emptyContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
    },
    empty: {
      fontSize: 14,
      textAlign: "center",
    },
    card: {
      backgroundColor: theme.elevated,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
    },
    question: {
      fontSize: 15,
      fontWeight: "600" as const,
      color: theme.text,
      marginBottom: 6,
    },
    answer: {
      fontSize: 14,
      color: theme.textSecondary,
      lineHeight: 20,
    },
  });
}
