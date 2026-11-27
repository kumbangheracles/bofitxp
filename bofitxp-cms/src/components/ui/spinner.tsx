import { Loader2 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/libs/utils";

const spinnerVariants = cva(
  "animate-spin text-primary motion-reduce:[animation-duration:2s]",
  {
    variants: {
      size: {
        sm: "h-4 w-4",
        md: "h-6 w-6",
        lg: "h-10 w-10",
      },
    },
    defaultVariants: { size: "md" },
  },
);

interface SpinnerProps extends VariantProps<typeof spinnerVariants> {
  className?: string;
  /** Teks untuk screen reader */
  label?: string;
}

export function Spinner({ size, className, label = "Loading" }: SpinnerProps) {
  return (
    <span role="status" className="inline-flex items-center">
      <Loader2
        aria-hidden
        className={cn(spinnerVariants({ size }), className)}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
