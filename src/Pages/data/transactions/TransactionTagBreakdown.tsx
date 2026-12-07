import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCashRegisterContext } from "@/contexts/cashRegister/UseCashRegisterContext";
import type {
  TransactionAnalytics,
  TransactionAnalyticsFilter,
} from "@/interfaces/DataInterfaces";
import { cn } from "@/lib/utils";
import { ArrowDown, ArrowUp, Check, Plus } from "lucide-react";
import { useState } from "react";
import { formatAmount, IN_COLOR, OUT_COLOR } from "./format";

type SortKey = "name" | "inTotal" | "outTotal" | "count";

interface Row {
  tagId: string | null;
  name: string;
  inTotal: number;
  outTotal: number;
  count: number;
  inFilter: boolean;
}

interface TransactionTagBreakdownProps {
  data: TransactionAnalytics | null;
  filter: TransactionAnalyticsFilter;
  isLoading: boolean;
  /** Adds the tag to the filter, or takes it out if it is in it. */
  onToggleTag: (tagId: string) => void;
  className?: string;
}

/**
 * How the filtered transactions split by tag, each amount with a bar sized
 * against its column's largest. A transaction counts under every one of its
 * tags, so the rows can add up to more than the total. Clicking a tag filters
 * by it, which is how a slice like "Servicios" is narrowed to "Electricidad".
 */
const TransactionTagBreakdown = ({
  data,
  filter,
  isLoading,
  onToggleTag,
  className,
}: TransactionTagBreakdownProps) => {
  const { tags } = useCashRegisterContext();
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean } | null>(
    null,
  );

  const usd = filter.registerType === "USD";
  const narrowing = filter.match === "ALL" && filter.tagIds.length > 0;
  const nameById = new Map(tags.map((tag) => [tag.id, tag.name]));

  const rows: Row[] = (data?.byTag ?? []).map((b) => ({
    ...b,
    name:
      b.tagId === null
        ? narrowing
          ? "Sin otras etiquetas"
          : "Sin etiquetas"
        : (nameById.get(b.tagId) ?? "Etiqueta eliminada"),
    inFilter: b.tagId !== null && filter.tagIds.includes(b.tagId),
  }));
  if (sort) {
    rows.sort((a, b) => {
      // The untagged bucket stays last whatever the order.
      if ((a.tagId === null) !== (b.tagId === null)) return a.tagId === null ? 1 : -1;
      const diff =
        sort.key === "name"
          ? a.name.localeCompare(b.name, "es", { sensitivity: "base" })
          : a[sort.key] - b[sort.key];
      return sort.desc ? -diff : diff;
    });
  }
  const maxIn = Math.max(0, ...rows.map((r) => r.inTotal));
  const maxOut = Math.max(0, ...rows.map((r) => r.outTotal));
  // A column of zeros (e.g. ingresos of a slice of bills) is left out.
  const showIn = filter.direction !== "OUT" && maxIn > 0;
  const showOut = filter.direction !== "IN" && maxOut > 0;

  const toggleSort = (key: SortKey) =>
    setSort((current) =>
      current?.key === key
        ? { key, desc: !current.desc }
        : { key, desc: key !== "name" },
    );

  const header = (key: SortKey, label: string, alignRight = false) => (
    <TableHead className={cn(alignRight && "text-right")}>
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className={cn(
          "hover:text-foreground inline-flex items-center gap-1",
          alignRight && "flex-row-reverse",
        )}
      >
        {label}
        {sort?.key === key &&
          (sort.desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
      </button>
    </TableHead>
  );

  // The value over a bar as wide as its column's largest value.
  const amount = (value: number, max: number, color: string) => (
    <TableCell className="text-right">
      <div className="inline-flex min-w-24 flex-col gap-1">
        <span className="tabular-nums">{formatAmount(value, usd)}</span>
        <div className="bg-muted h-1 overflow-hidden rounded-full">
          <div
            className="h-full rounded-full"
            style={{
              width: `${max > 0 ? (value / max) * 100 : 0}%`,
              background: color,
            }}
          />
        </div>
      </div>
    </TableCell>
  );

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Por etiqueta</CardTitle>
        <CardDescription>
          {narrowing
            ? "Otras etiquetas de estas transacciones. "
            : "Cada transacción suma en cada una de sus etiquetas. "}
          Clic en una etiqueta para filtrar por ella.
        </CardDescription>
      </CardHeader>
      <CardContent
        className={cn("transition-opacity", isLoading && data && "opacity-60")}
      >
        {data === null ? (
          <Skeleton className="h-64 w-full" />
        ) : rows.length === 0 ? (
          <p className="text-muted-foreground py-12 text-center text-sm">
            No hay transacciones con estos filtros
          </p>
        ) : (
          <div className="max-h-[22rem] overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-card sticky top-0">
                  {header("name", "Etiqueta")}
                  {showIn && header("inTotal", "Ingresos", true)}
                  {showOut && header("outTotal", "Egresos", true)}
                  {header("count", "Cant.", true)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.tagId ?? "none"}>
                    <TableCell>
                      {row.tagId === null ? (
                        <span className="text-muted-foreground pl-6">
                          {row.name}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleTag(row.tagId!)}
                          title={
                            row.inFilter
                              ? "Quitar del filtro"
                              : "Filtrar por esta etiqueta"
                          }
                          className="hover:text-foreground group inline-flex items-center gap-2 font-medium"
                        >
                          <span
                            className={cn(
                              "flex size-4 items-center justify-center rounded border",
                              row.inFilter
                                ? "bg-primary text-primary-foreground border-primary"
                                : "text-muted-foreground group-hover:border-foreground",
                            )}
                          >
                            {row.inFilter ? (
                              <Check className="size-3" />
                            ) : (
                              <Plus className="size-3" />
                            )}
                          </span>
                          {row.name}
                        </button>
                      )}
                    </TableCell>
                    {showIn && amount(row.inTotal, maxIn, IN_COLOR)}
                    {showOut && amount(row.outTotal, maxOut, OUT_COLOR)}
                    <TableCell className="text-right tabular-nums">
                      {row.count}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TransactionTagBreakdown;
