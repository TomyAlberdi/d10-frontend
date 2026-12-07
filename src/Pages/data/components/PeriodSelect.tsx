import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DataPeriod } from "@/interfaces/DataInterfaces";
import { cn } from "@/lib/utils";
import { CURRENT_YEAR, FULL_MONTH_NAMES } from "./format";

const toValue = (period: DataPeriod) =>
  period.kind === "MONTH" ? `MONTH:${period.month}` : period.kind;

const fromValue = (value: string): DataPeriod => {
  if (value.startsWith("MONTH:")) {
    return { kind: "MONTH", month: Number(value.slice("MONTH:".length)) };
  }
  return { kind: value as "YEAR" | "ALL_TIME" };
};

interface PeriodSelectProps {
  value: DataPeriod;
  onChange: (period: DataPeriod) => void;
  className?: string;
}

/**
 * Picks the current year, all time, or one month of the current year. Only
 * the months that already started are offered.
 */
const PeriodSelect = ({ value, onChange, className }: PeriodSelectProps) => {
  const elapsedMonths = new Date().getMonth() + 1;

  return (
    <Select value={toValue(value)} onValueChange={(v) => onChange(fromValue(v))}>
      <SelectTrigger size="sm" className={cn("w-36", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="YEAR">Año {CURRENT_YEAR}</SelectItem>
        <SelectItem value="ALL_TIME">General</SelectItem>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Meses de {CURRENT_YEAR}</SelectLabel>
          {FULL_MONTH_NAMES.slice(0, elapsedMonths).map((name, index) => (
            <SelectItem key={name} value={`MONTH:${index + 1}`}>
              {name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
export default PeriodSelect;
