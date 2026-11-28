import { useState } from "react";
import * as yup from "yup";
import AppInput from "@/components/AppInput";
import AppSelect from "@/components/AppSelect";
import { Button } from "@/components/ui/button";
import type { User } from "@/types/user.type";
import { createUserSchema, updateUserSchema } from "@/libs/yup/user.yup";

type FormState = Record<
  | "fullName"
  | "username"
  | "email"
  | "password"
  | "confirmPassword"
  | "gender"
  | "age"
  | "body_weight"
  | "body_height"
  | "target_final",
  string
>;

interface UserFormProps {
  mode: "create" | "edit";
  initialData?: User;
  isLoading?: boolean;
  onSubmit: (values: any) => void;
  onCancel: () => void;
}

const UserForm = ({
  mode,
  initialData,
  isLoading,
  onSubmit,
  onCancel,
}: UserFormProps) => {
  const [form, setForm] = useState<FormState>({
    fullName: initialData?.fullName ?? "",
    username: initialData?.username ?? "",
    email: initialData?.email ?? "",
    password: "",
    confirmPassword: "",
    gender: initialData?.gender ?? "male",
    age: String(initialData?.age ?? ""),
    body_weight: String(initialData?.body_weight ?? ""),
    body_height: String(initialData?.body_height ?? ""),
    target_final: initialData?.target_final ?? "maintain_fitness",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange =
    (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const schema = mode === "create" ? createUserSchema : updateUserSchema;

    try {
      // validateSync juga nge-cast string -> number
      const values: any = schema.validateSync(form, { abortEarly: false });
      delete values.confirmPassword; // jangan dikirim ke server
      setErrors({});
      onSubmit(values);
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const next: Record<string, string> = {};
        err.inner.forEach((i) => {
          if (i.path && !next[i.path]) next[i.path] = i.message;
        });
        setErrors(next);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <AppInput
        label="Nama Lengkap"
        value={form.fullName}
        onChange={handleChange("fullName")}
        error={errors.fullName}
        required
      />
      <AppInput
        label="Username"
        value={form.username}
        onChange={handleChange("username")}
        error={errors.username}
        required
      />
      <AppInput
        label="Email"
        type="email"
        value={form.email}
        onChange={handleChange("email")}
        error={errors.email}
        required
      />

      {mode === "create" && (
        <>
          <AppInput
            label="Password"
            type="password"
            value={form.password}
            onChange={handleChange("password")}
            error={errors.password}
            required
          />
          <AppInput
            label="Konfirmasi Password"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange("confirmPassword")}
            error={errors.confirmPassword}
            required
          />
        </>
      )}

      <div className="grid grid-cols-3 gap-3">
        <AppInput
          label="Umur"
          type="number"
          value={form.age}
          onChange={handleChange("age")}
          error={errors.age}
          required
        />
        <AppInput
          label="Berat (kg)"
          type="number"
          value={form.body_weight}
          onChange={handleChange("body_weight")}
          error={errors.body_weight}
          required
        />
        <AppInput
          label="Tinggi (cm)"
          type="number"
          value={form.body_height}
          onChange={handleChange("body_height")}
          error={errors.body_height}
          required
        />
      </div>

      <AppSelect
        defaultValue={form.gender}
        onValueChange={(v: string) => setForm((p) => ({ ...p, gender: v }))}
        options={[
          { label: "Male", value: "male" },
          { label: "Female", value: "female" },
        ]}
      />
      {/* AppSelect untuk target_final, polanya sama */}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading
            ? "Menyimpan..."
            : mode === "create"
              ? "Buat User"
              : "Simpan"}
        </Button>
      </div>
    </form>
  );
};

export default UserForm;
