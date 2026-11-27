import { getBmiCategory, BMI_COLOR_CLASSES } from "@/libs/bmi";
import { cn } from "cn";
import { Scale } from "lucide-react";

type Props = {
  value: unknown;
  onClick?: () => void;
};

const BmiBadge = ({ value, onClick }: Props) => {
  if (typeof value !== "number" || Number.isNaN(value)) return <span>-</span>;

  const category = getBmiCategory(value);
  const color = category ? BMI_COLOR_CLASSES[category.color] : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 text-left"
    >
      <Scale className="size-4 text-muted-foreground" />
      <span className="text-sm font-medium tabular-nums">
        {value.toFixed(2)}
      </span>
      {category && color && (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-semibold",
            color.badge,
          )}
        >
          {category.label}
        </span>
      )}
    </button>
  );
};

export default BmiBadge;
