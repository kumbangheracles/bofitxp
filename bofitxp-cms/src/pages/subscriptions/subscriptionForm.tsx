import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import * as yup from "yup";
import AppInput from "@/components/AppInput";
import AppSelect from "@/components/AppSelect";
import { Button } from "@/components/ui/button";
import { userService } from "@/features/user/user.service";
import { useDebounce } from "@/hooks/useDebounce";
import {
  subscriptionFormSchema,
  SubscriptionFormValues,
} from "@/libs/yup/subscription.yup";
import { Subscription } from "@/types/subscription.type";

interface SubscriptionFormProps {
  mode: "create" | "edit";
  initialData?: Subscription;
  isLoading: boolean;
  onCancel: () => void;
  onSubmit: (values: {
    userId: string;
    source: Subscription["source"];
    startsAt?: string;
    expiresAt: string;
  }) => void;
}

const toInputDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const fromIsoToInputDate = (iso?: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return toInputDate(date);
};

const sourceOptions = [
  { label: "Admin Grant", value: "ADMIN_GRANT" },
  { label: "Google Play", value: "GOOGLE_PLAY" },
  { label: "App Store", value: "APP_STORE" },
];

export default function SubscriptionForm({
  mode,
  initialData,
  isLoading,
  onCancel,
  onSubmit,
}: SubscriptionFormProps) {
  const today = new Date();
  const defaultExpiry = new Date(today.getTime() + 30 * 86_400_000);

  const [form, setForm] = useState({
    userId: initialData?.userId ?? "",
    source: initialData?.source ?? "ADMIN_GRANT",
    startsAt: initialData?.startsAt
      ? fromIsoToInputDate(initialData.startsAt)
      : toInputDate(today),
    expiresAt: initialData?.expiresAt
      ? fromIsoToInputDate(initialData.expiresAt)
      : toInputDate(defaultExpiry),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [userSearchInput, setUserSearchInput] = useState("");
  const userSearch = useDebounce(userSearchInput, 400);

  const [selectedUserOption, setSelectedUserOption] = useState<{
    label: string;
    value: string;
  } | null>(
    initialData?.user
      ? {
          label: `${initialData.user.fullName} (${initialData.user.email})`,
          value: initialData.user.id,
        }
      : null,
  );

  const usersQuery = useQuery({
    queryKey: ["users", "subscription-form-options", userSearch],
    queryFn: () =>
      userService.getAll({ page: 1, limit: 50, search: userSearch }),
  });

  const userOptions = useMemo(() => {
    const fetched = (usersQuery.data?.data ?? []).map((user) => ({
      label: `${user.fullName} (${user.email})`,
      value: user.id,
    }));
    if (
      selectedUserOption &&
      !fetched.some((opt) => opt.value === selectedUserOption.value)
    ) {
      return [selectedUserOption, ...fetched];
    }
    return fetched;
  }, [usersQuery.data, selectedUserOption]);

  const handleChange = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const values = subscriptionFormSchema.validateSync(form, {
        abortEarly: false,
      });
      setErrors({});

      onSubmit({
        userId: values.userId,
        source: values.source,
        startsAt: values.startsAt
          ? new Date(`${values.startsAt}T00:00:00`).toISOString()
          : undefined,
        expiresAt: new Date(`${values.expiresAt}T23:59:59.999`).toISOString(),
      });
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nextErrors: Record<string, string> = {};
        err.inner.forEach((item) => {
          if (item.path) nextErrors[item.path] = item.message;
        });
        setErrors(nextErrors);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <AppInput
        label="Cari User"
        placeholder="Ketik nama atau email untuk mencari user..."
        value={userSearchInput}
        onChange={(e) => setUserSearchInput(e.target.value)}
        hint="Pilih user dari daftar di bawah."
      />

      <AppSelect
        label="User"
        required
        placeholder="Pilih user"
        options={userOptions}
        value={form.userId}
        onValueChange={(value) => {
          handleChange("userId", value);
          const found = userOptions.find((opt) => opt.value === value);
          if (found) setSelectedUserOption(found);
        }}
        error={errors.userId}
      />

      <AppSelect
        label="Sumber Subscription"
        required
        options={sourceOptions}
        value={form.source}
        onValueChange={(value) => handleChange("source", value)}
        error={errors.source}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AppInput
          label="Mulai"
          type="date"
          value={form.startsAt}
          onChange={(e) => handleChange("startsAt", e.target.value)}
          error={errors.startsAt}
        />
        <AppInput
          label="Berakhir"
          required
          type="date"
          value={form.expiresAt}
          onChange={(e) => handleChange("expiresAt", e.target.value)}
          error={errors.expiresAt}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading
            ? "Menyimpan..."
            : mode === "create"
              ? "Buat Subscription"
              : "Simpan"}
        </Button>
      </div>
    </form>
  );
}
