import { useCashRegisterContext } from "@/contexts/cashRegister/UseCashRegisterContext";
import { useDataContext } from "@/contexts/data/UseDataContext";
import type {
  TransactionAnalytics,
  TransactionAnalyticsFilter,
} from "@/interfaces/DataInterfaces";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRight,
  BanknoteArrowDown,
  BanknoteArrowUp,
  Hash,
  Scale,
} from "lucide-react";
import { useEffect, useState } from "react";
import DataSection from "../components/DataSection";
import StatCard from "../components/StatCard";
import { formatPeriod } from "../components/format";
import { DEFAULT_FILTER, formatAmount, formatShare } from "../transactions/format";
import TransactionFilters from "../transactions/TransactionFilters";
import TransactionLedger from "../transactions/TransactionLedger";
import TransactionTagBreakdown from "../transactions/TransactionTagBreakdown";
import TransactionTrendChart from "../transactions/TransactionTrendChart";

const DIRECTION_LABELS = {
  BOTH: "Ingresos y egresos",
  IN: "Ingresos",
  OUT: "Egresos",
} as const;

const REGISTER_PHRASES = {
  PESOS: "en pesos",
  PAPER: "en efectivo",
  DIGITAL: "por transferencia",
  USD: "en dólares",
} as const;

/** "Egresos con Servicios y Electricidad en pesos · Año 2026". */
const describe = (filter: TransactionAnalyticsFilter, names: string[]) => {
  const tags =
    names.length === 0
      ? ""
      : ` con ${names.slice(0, -1).join(", ")}${names.length > 1 ? (filter.match === "ALL" ? " y " : " o ") : ""}${names[names.length - 1]}`;
  return `${DIRECTION_LABELS[filter.direction ?? "BOTH"]}${tags} ${REGISTER_PHRASES[filter.registerType ?? "PESOS"]} · ${formatPeriod(filter.period)}`;
};

/**
 * Cash register transactions sliced by period, tags, register and type: the
 * totals, how they moved over time, how they split by tag and the
 * transactions themselves. Every part reads the same filters.
 */
const TransactionsSection = () => {
  const { getTransactionAnalytics } = useDataContext();
  const { tags } = useCashRegisterContext();
  const [filter, setFilter] =
    useState<TransactionAnalyticsFilter>(DEFAULT_FILTER);
  const [data, setData] = useState<TransactionAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // The last figures stay on screen, dimmed, while the new ones load.
  const changeFilter = (next: TransactionAnalyticsFilter) => {
    setIsLoading(true);
    setFilter(next);
  };

  useEffect(() => {
    let ignore = false;
    getTransactionAnalytics(filter)
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch(() => {
        // Error already reported by the context
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [getTransactionAnalytics, filter]);

  const usd = filter.registerType === "USD";
  const hasTags = filter.tagIds.length > 0;
  const tagNames = filter.tagIds.map(
    (id) => tags.find((tag) => tag.id === id)?.name ?? "…",
  );

  const toggleTag = (tagId: string) =>
    changeFilter({
      ...filter,
      tagIds: filter.tagIds.includes(tagId)
        ? filter.tagIds.filter((id) => id !== tagId)
        : [...filter.tagIds, tagId],
    });

  const share = (part: number, whole: number, noun: string) => {
    const pct = hasTags ? formatShare(part, whole) : null;
    return pct ? `${pct} de los ${noun} del período` : undefined;
  };

  return (
    <DataSection
      title="Transacciones"
      description={describe(filter, tagNames)}
      icon={ArrowLeftRight}
    >
      <TransactionFilters value={filter} onChange={changeFilter} />

      <div
        className={cn(
          "grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 lg:grid-cols-4",
          isLoading && data && "opacity-60",
        )}
      >
        <StatCard
          label="Egresos"
          icon={BanknoteArrowDown}
          value={data && formatAmount(data.outTotal, usd)}
          hint={
            data
              ? (share(data.outTotal, data.periodOutTotal, "egresos") ??
                `${data.outCount} egresos`)
              : undefined
          }
        />
        <StatCard
          label="Ingresos"
          icon={BanknoteArrowUp}
          value={data && formatAmount(data.inTotal, usd)}
          hint={
            data
              ? (share(data.inTotal, data.periodInTotal, "ingresos") ??
                `${data.inCount} ingresos`)
              : undefined
          }
        />
        <StatCard
          label="Neto"
          icon={Scale}
          value={data && formatAmount(data.inTotal - data.outTotal, usd)}
          hint="Ingresos menos egresos"
        />
        <StatCard
          label="Transacciones"
          icon={Hash}
          value={data && (data.inCount + data.outCount).toLocaleString("es-ES")}
          hint={
            data ? `${data.inCount} ingresos · ${data.outCount} egresos` : undefined
          }
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <TransactionTrendChart
          data={data}
          filter={filter}
          isLoading={isLoading}
          onPickMonth={(month) =>
            changeFilter({ ...filter, period: { kind: "MONTH", month } })
          }
        />
        <TransactionTagBreakdown
          data={data}
          filter={filter}
          isLoading={isLoading}
          onToggleTag={toggleTag}
        />
      </div>

      <TransactionLedger filter={filter} />
    </DataSection>
  );
};

export default TransactionsSection;
