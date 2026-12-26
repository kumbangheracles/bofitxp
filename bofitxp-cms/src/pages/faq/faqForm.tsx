import { useState } from "react";
import * as yup from "yup";
import AppInput from "@/components/AppInput";
import AppSelect from "@/components/AppSelect";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createFaqSchema, FaqFormValues } from "@/libs/yup/faq.yup";
import { Faq } from "@/types/faq.type";

interface FaqFormProps {
  mode: "create" | "edit";
  initialData?: Faq;
  isLoading: boolean;
  onCancel: () => void;
  onSubmit: (values: FaqFormValues) => void;
}

export default function FaqForm({
  mode,
  initialData,
  isLoading,
  onCancel,
  onSubmit,
}: FaqFormProps) {
  const [form, setForm] = useState({
    question: initialData?.question ?? "",
    answer: initialData?.answer ?? "",
    status: initialData?.status ? "true" : "false",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const values = createFaqSchema.validateSync(
        { ...form, status: form.status === "true" },
        { abortEarly: false },
      );
      setErrors({});
      onSubmit(values);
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
        label="Pertanyaan"
        required
        value={form.question}
        onChange={(e) => handleChange("question", e.target.value)}
        placeholder="Contoh: Bagaimana cara menambah XP?"
        error={errors.question}
      />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="faq-answer" className="ml-0.5 text-[12px] font-medium sm:text-sm">
          Jawaban<span className="text-destructive ml-1">*</span>
        </Label>
        <Textarea
          id="faq-answer"
          value={form.answer}
          onChange={(e) => handleChange("answer", e.target.value)}
          placeholder="Tulis jawaban yang jelas dan singkat..."
          rows={5}
        />
        {errors.answer && (
          <p className="text-destructive text-xs">{errors.answer}</p>
        )}
      </div>

      <AppSelect
        label="Status"
        value={form.status}
        onValueChange={(value) => handleChange("status", value)}
        options={[
          { label: "Aktif (tampil di aplikasi)", value: "true" },
          { label: "Nonaktif", value: "false" },
        ]}
      />

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading
            ? "Menyimpan..."
            : mode === "create"
              ? "Buat FAQ"
              : "Simpan"}
        </Button>
      </div>
    </form>
  );
}
