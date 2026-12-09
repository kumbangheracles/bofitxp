import * as yup from "yup";

export const weeklySummarySchema = yup.object({
  weekStart: yup
    .string()
    .trim()
    .min(1, "weekStart wajib diisi")
    .required("weekStart wajib diisi")
    .test(
      "is-date-format",
      "weekStart harus dalam format YYYY-MM-DD",
      (value) => {
        if (!value) return false;
        return /^\d{4}-\d{2}-\d{2}$/.test(value);
      },
    )
    .test(
      "is-valid-date",
      "weekStart harus merupakan tanggal yang valid",
      (value) => {
        if (!value) return false;
        const [y, m, d] = value.split("-").map(Number);
        const date = new Date(Date.UTC(y, m - 1, d));
        return (
          date.getUTCFullYear() === y &&
          date.getUTCMonth() === m - 1 &&
          date.getUTCDate() === d
        );
      },
    ),
});