export type BmiColorKey = "danger" | "warning" | "caution" | "success";

export type BmiClassificationKey =
  | "severeThinness"
  | "moderateThinness"
  | "mildThinness"
  | "normal"
  | "preObesity"
  | "obesityClassI"
  | "obesityClassII"
  | "obesityClassIII";

export type BmiClassification = {
  key: BmiClassificationKey;
  label: string;
  description: string;
  range: string;
  min: number; // inklusif
  max: number; // eksklusif
  color: BmiColorKey;
};

export const BMI_CLASSIFICATIONS: BmiClassification[] = [
  {
    key: "severeThinness",
    label: "Severe Thinness",
    description:
      "Berat badan sangat kurang. Sebaiknya konsultasi dengan tenaga kesehatan.",
    range: "< 16.00",
    min: -Infinity,
    max: 16,
    color: "danger",
  },
  {
    key: "moderateThinness",
    label: "Moderate Thinness",
    description: "Berat badan kurang. Perlu perhatian pada asupan nutrisi.",
    range: "16.00 – 16.99",
    min: 16,
    max: 17,
    color: "warning",
  },
  {
    key: "mildThinness",
    label: "Mild Thinness",
    description: "Sedikit di bawah normal. Tingkatkan asupan kalori sehat.",
    range: "17.00 – 18.49",
    min: 17,
    max: 18.5,
    color: "caution",
  },
  {
    key: "normal",
    label: "Normal",
    description: "Berat badan ideal. Pertahankan pola hidup sehat.",
    range: "18.50 – 24.99",
    min: 18.5,
    max: 25,
    color: "success",
  },
  {
    key: "preObesity",
    label: "Pre-obesity",
    description: "Berat badan berlebih. Mulai atur pola makan dan aktivitas.",
    range: "25.00 – 29.99",
    min: 25,
    max: 30,
    color: "caution",
  },
  {
    key: "obesityClassI",
    label: "Obesity Class I",
    description: "Obesitas tingkat 1. Risiko kesehatan meningkat.",
    range: "30.00 – 34.99",
    min: 30,
    max: 35,
    color: "danger",
  },
  {
    key: "obesityClassII",
    label: "Obesity Class II",
    description: "Obesitas tingkat 2. Disarankan konsultasi tenaga kesehatan.",
    range: "35.00 – 39.99",
    min: 35,
    max: 40,
    color: "danger",
  },
  {
    key: "obesityClassIII",
    label: "Obesity Class III",
    description:
      "Obesitas tingkat 3. Risiko kesehatan tinggi, segera konsultasi.",
    range: "≥ 40.00",
    min: 40,
    max: Infinity,
    color: "danger",
  },
];

export const getBmiCategory = (bmi: number) =>
  BMI_CLASSIFICATIONS.find((c) => bmi >= c.min && bmi < c.max);

// Tailwind class lengkap ditulis literal supaya tidak di-purge
export const BMI_COLOR_CLASSES: Record<
  BmiColorKey,
  { badge: string; dot: string; text: string }
> = {
  danger: {
    badge: "bg-red-500/15 text-red-600 dark:text-red-400",
    dot: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
  },
  warning: {
    badge: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
    dot: "bg-orange-500",
    text: "text-orange-600 dark:text-orange-400",
  },
  caution: {
    badge: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400",
    dot: "bg-yellow-500",
    text: "text-yellow-700 dark:text-yellow-400",
  },
  success: {
    badge: "bg-green-500/15 text-green-600 dark:text-green-400",
    dot: "bg-green-500",
    text: "text-green-600 dark:text-green-400",
  },
};
