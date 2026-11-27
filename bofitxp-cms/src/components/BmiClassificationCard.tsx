import { BMI_CLASSIFICATIONS, BMI_COLOR_CLASSES } from "@/libs/bmi";
import { cn } from "cn";

type Props = { className?: string };

const BmiClassificationCard = ({ className }: Props) => (
  <div className={cn("flex flex-col gap-4", className)}>
    <div className="flex flex-col gap-1">
      <h3 className="text-lg font-bold">Klasifikasi BMI</h3>
      <p className="text-sm text-muted-foreground">
        Kategori berdasarkan standar WHO
      </p>
    </div>

    <div className="flex flex-col gap-2">
      {BMI_CLASSIFICATIONS.map((item) => {
        const color = BMI_COLOR_CLASSES[item.color];
        return (
          <div
            key={item.key}
            className="flex flex-col gap-2 rounded-lg border bg-card p-4"
          >
            <div className="flex items-center gap-2">
              <span className={cn("size-2 rounded-full", color.dot)} />
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-base font-semibold">{item.label}</span>
                <span className={cn("text-sm font-medium", color.text)}>
                  BMI {item.range}
                </span>
              </div>
            </div>
            <p className="text-sm leading-[19px] text-muted-foreground">
              {item.description}
            </p>
          </div>
        );
      })}
    </div>
  </div>
);

export default BmiClassificationCard;
