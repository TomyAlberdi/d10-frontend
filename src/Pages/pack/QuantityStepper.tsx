import { cn } from "@/lib/utils";
import { Minus, Plus } from "lucide-react";
import { parseDecimal } from "./packFormat";

interface QuantityStepperProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

const stepButtonClass =
  "grid h-full w-8 shrink-0 place-items-center text-muted-foreground transition-colors cursor-pointer hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 outline-none focus-visible:bg-muted";

/**
 * Quantity typed or stepped one unit at a time. Stepping down stops at 1, so
 * a line is taken out with its own control rather than by reaching 0.
 */
const QuantityStepper = ({
  id,
  value,
  onChange,
  disabled = false,
  className,
  "aria-label": ariaLabel,
}: QuantityStepperProps) => {
  const current = parseDecimal(value);
  const isValid = Number.isFinite(current) && current > 0;

  const step = (delta: number) => {
    const base = Number.isFinite(current) ? current : 0;
    onChange(String(Math.max(1, Math.round((base + delta) * 100) / 100)));
  };

  return (
    <div
      className={cn(
        "flex h-9 items-stretch overflow-hidden rounded-md border border-input shadow-xs transition-[color,box-shadow] dark:bg-input/30 has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50",
        !isValid &&
          "border-destructive ring-3 ring-destructive/20 dark:ring-destructive/40",
        disabled && "opacity-50",
        className,
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        className={stepButtonClass}
        onClick={() => step(-1)}
        disabled={disabled || !isValid || current <= 1}
        aria-label="Restar uno"
      >
        <Minus className="size-3.5" />
      </button>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.target.select()}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={!isValid}
        className="w-12 min-w-0 border-x border-input bg-transparent text-center text-sm font-medium tabular-nums outline-none"
      />
      <button
        type="button"
        tabIndex={-1}
        className={stepButtonClass}
        onClick={() => step(1)}
        disabled={disabled}
        aria-label="Sumar uno"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
};

export default QuantityStepper;
