import * as yup from "yup";

const sources = ["ADMIN_GRANT", "GOOGLE_PLAY", "APP_STORE"] as const;

export const subscriptionFormSchema = yup.object({
  userId: yup.string().required("User wajib dipilih"),
  source: yup
    .string()
    .oneOf(sources, "Sumber subscription tidak valid")
    .required("Sumber wajib dipilih"),
  startsAt: yup.string().optional(),
  expiresAt: yup
    .string()
    .required("Tanggal berakhir wajib diisi")
    .test(
      "after-starts-at",
      "Tanggal berakhir harus setelah tanggal mulai",
      function (value) {
        const { startsAt } = this.parent as { startsAt?: string };
        if (!value || !startsAt) return true;
        return (
          new Date(`${value}T23:59:59.999`).getTime() >
          new Date(`${startsAt}T00:00:00`).getTime()
        );
      },
    ),
});

export type SubscriptionFormValues = yup.InferType<
  typeof subscriptionFormSchema
>;
