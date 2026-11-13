import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "@/hooks/use-translation";
import {
  AppTheme,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";
type BmiColorKey = "danger" | "combo" | "comboSecondary" | "xp";
type BmiClassificationCardProps = {
  theme: AppTheme;
};
type BmiClassificationKey =
  | "severeThinness"
  | "moderateThinness"
  | "mildThinness"
  | "normal"
  | "preObesity"
  | "obesityClassI"
  | "obesityClassII"
  | "obesityClassIII";
type BmiClassification = {
  key: BmiClassificationKey;
  range: string;
  colorKey: BmiColorKey;
};

const classifications: BmiClassification[] = [
  { key: "severeThinness", range: "< 16.00", colorKey: "danger" },
  { key: "moderateThinness", range: "16.00 – 16.99", colorKey: "combo" },
  { key: "mildThinness", range: "17.00 – 18.49", colorKey: "comboSecondary" },
  { key: "normal", range: "18.50 – 24.99", colorKey: "xp" },
  { key: "preObesity", range: "25.00 – 29.99", colorKey: "comboSecondary" },
  { key: "obesityClassI", range: "30.00 – 34.99", colorKey: "danger" },
  { key: "obesityClassII", range: "35.00 – 39.99", colorKey: "danger" },
  { key: "obesityClassIII", range: "≥ 40.00", colorKey: "danger" },
];

const BmiClassificationCard = ({ theme }: BmiClassificationCardProps) => {
  const { t } = useTranslation();

  const bmiLabels: Record<BmiClassificationKey, string> = {
    severeThinness: t("bmi.severeThinness"),
    moderateThinness: t("bmi.moderateThinness"),
    mildThinness: t("bmi.mildThinness"),
    normal: t("bmi.normal"),
    preObesity: t("bmi.preObesity"),
    obesityClassI: t("bmi.obesityClassI"),
    obesityClassII: t("bmi.obesityClassII"),
    obesityClassIII: t("bmi.obesityClassIII"),
  };

  const bmiDescriptions: Record<BmiClassificationKey, string> = {
    severeThinness: t("bmi.descSevere"),
    moderateThinness: t("bmi.descModerate"),
    mildThinness: t("bmi.descMild"),
    normal: t("bmi.descNormal"),
    preObesity: t("bmi.descPreObesity"),
    obesityClassI: t("bmi.descClassI"),
    obesityClassII: t("bmi.descClassII"),
    obesityClassIII: t("bmi.descClassIII"),
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          {t("bmi.title")}
        </Text>

        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t("bmi.subtitle")}
        </Text>
      </View>

      <View style={styles.list}>
        {classifications.map((item) => {
          const color = theme[item.colorKey];

          return (
            <View
              key={item.range}
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.indicator,
                    {
                      backgroundColor: color,
                    },
                  ]}
                />

                <View style={styles.labelContainer}>
                  <Text
                    style={[
                      styles.label,
                      {
                        color: theme.text,
                      },
                    ]}
                  >
                    {bmiLabels[item.key]}
                  </Text>

                  <Text
                    style={[
                      styles.range,
                      {
                        color,
                      },
                    ]}
                  >
                    BMI {item.range}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.description,
                  {
                    color: theme.textSecondary,
                  },
                ]}
              >
                {bmiDescriptions[item.key]}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

export default BmiClassificationCard;

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  header: {
    gap: spacing.xs,
  },

  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },

  subtitle: {
    fontSize: fontSize.sm,
  },

  list: {
    gap: spacing.sm,
  },

  card: {
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    gap: spacing.sm,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  indicator: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },

  labelContainer: {
    flex: 1,
    gap: 2,
  },

  label: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },

  range: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },

  description: {
    fontSize: fontSize.sm,
    lineHeight: 19,
  },
});
