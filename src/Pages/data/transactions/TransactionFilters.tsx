import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CashRegisterTransactionType,
  CashRegisterType,
} from "@/interfaces/CashRegisterInterfaces";
import type {
  TransactionAnalyticsFilter,
  TransactionTagMatch,
} from "@/interfaces/DataInterfaces";
import { REGISTER_TYPE_LABELS, REGISTER_TYPES } from "@/lib/cashRegister";
import CashRegisterTransactionTagFilter from "@/Pages/cashRegister/CashRegisterTransactionTagFilter";
import { X } from "lucide-react";
import PeriodSelect from "../components/PeriodSelect";
import { DEFAULT_FILTER, isDefaultFilter } from "./format";

const PESOS = "PESOS";
const BOTH = "BOTH";

const MATCH_OPTIONS: { value: TransactionTagMatch; label: string; title: string }[] =
  [
    {
      value: "ALL",
      label: "Todas",
      title: "Transacciones con todas las etiquetas elegidas",
    },
    {
      value: "ANY",
      label: "Alguna",
      title: "Transacciones con al menos una de las etiquetas elegidas",
    },
  ];

interface TransactionFiltersProps {
  value: TransactionAnalyticsFilter;
  onChange: (filter: TransactionAnalyticsFilter) => void;
}

/**
 * The one row of filters scoping every figure, chart and table of the
 * transactions section.
 */
const TransactionFilters = ({ value, onChange }: TransactionFiltersProps) => {
  const set = (patch: Partial<TransactionAnalyticsFilter>) =>
    onChange({ ...value, ...patch });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <PeriodSelect value={value.period} onChange={(period) => set({ period })} />

      <CashRegisterTransactionTagFilter
        value={value.tagIds}
        onChange={(tagIds) => set({ tagIds })}
        hint={
          value.match === "ALL"
            ? "Con todas estas etiquetas"
            : "Con alguna de estas etiquetas"
        }
        className="h-8 w-44 md:w-48"
      />

      {/* With one tag both ways read the same, so the choice waits for two. */}
      {value.tagIds.length > 1 && (
        <div
          role="group"
          aria-label="Cómo combinar las etiquetas"
          className="flex items-center gap-0.5 rounded-md border p-0.5"
        >
          {MATCH_OPTIONS.map((option) => (
            <Button
              key={option.value}
              size="xs"
              variant={value.match === option.value ? "secondary" : "ghost"}
              aria-pressed={value.match === option.value}
              title={option.title}
              onClick={() => set({ match: option.value })}
            >
              {option.label}
            </Button>
          ))}
        </div>
      )}

      <Select
        value={value.registerType ?? PESOS}
        onValueChange={(v) =>
          set({ registerType: v === PESOS ? null : (v as CashRegisterType) })
        }
      >
        <SelectTrigger size="sm" className="w-40" aria-label="Caja">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={PESOS}>Pesos (todas)</SelectItem>
          {REGISTER_TYPES.map((type) => (
            <SelectItem key={type} value={type}>
              {REGISTER_TYPE_LABELS[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={value.direction ?? BOTH}
        onValueChange={(v) =>
          set({
            direction: v === BOTH ? null : (v as CashRegisterTransactionType),
          })
        }
      >
        <SelectTrigger size="sm" className="w-44" aria-label="Tipo">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={BOTH}>Ingresos y egresos</SelectItem>
          <SelectItem value="IN">Ingresos</SelectItem>
          <SelectItem value="OUT">Egresos</SelectItem>
        </SelectContent>
      </Select>

      {!isDefaultFilter(value) && (
        <Button variant="ghost" size="sm" onClick={() => onChange(DEFAULT_FILTER)}>
          <X />
          Limpiar filtros
        </Button>
      )}
    </div>
  );
};

export default TransactionFilters;
