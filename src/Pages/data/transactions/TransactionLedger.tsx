import TransactionDescription from "@/components/invoice/TransactionDescription";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { useDataContext } from "@/contexts/data/UseDataContext";
import type { CashRegisterTransactionPageResponse } from "@/interfaces/CashRegisterInterfaces";
import type {
  SortOrder,
  TransactionAnalyticsFilter,
  TransactionSortField,
} from "@/interfaces/DataInterfaces";
import { REGISTER_TYPE_LABELS } from "@/lib/cashRegister";
import { cn } from "@/lib/utils";
import TransactionTagList from "@/Pages/cashRegister/TransactionTagList";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { formatAmount, IN_COLOR, OUT_COLOR } from "./format";

const PAGE_SIZE = 20;

interface TransactionLedgerProps {
  filter: TransactionAnalyticsFilter;
}

/**
 * The transactions behind the section's figures, by date or by amount, a
 * page at a time. Going back to the first page whenever the filters change.
 */
const TransactionLedger = ({ filter }: TransactionLedgerProps) => {
  const { getTransactionList } = useDataContext();
  const [sort, setSort] = useState<{
    field: TransactionSortField;
    order: SortOrder;
  }>({ field: "DATE", order: "DESC" });
  const [page, setPage] = useState(0);
  const [result, setResult] =
    useState<CashRegisterTransactionPageResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [shownFilter, setShownFilter] = useState(filter);

  // New filters start over from the first page.
  if (shownFilter !== filter) {
    setShownFilter(filter);
    setPage(0);
    setIsLoading(true);
  }

  useEffect(() => {
    let ignore = false;
    getTransactionList(filter, sort.field, sort.order, page, PAGE_SIZE)
      .then((data) => {
        if (!ignore) setResult(data);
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
  }, [getTransactionList, filter, sort, page]);

  const usd = filter.registerType === "USD";

  const changeSort = (field: TransactionSortField) => {
    setIsLoading(true);
    setPage(0);
    setSort((current) => ({
      field,
      order: current.field === field && current.order === "DESC" ? "ASC" : "DESC",
    }));
  };
  const changePage = (next: number) => {
    setIsLoading(true);
    setPage(next);
  };

  const sortHeader = (field: TransactionSortField, label: string, right = false) => (
    <TableHead className={cn(right && "text-right")}>
      <button
        type="button"
        onClick={() => changeSort(field)}
        className={cn(
          "hover:text-foreground inline-flex items-center gap-1",
          right && "flex-row-reverse",
        )}
      >
        {label}
        {sort.field === field &&
          (sort.order === "DESC" ? (
            <ArrowDown className="size-3" />
          ) : (
            <ArrowUp className="size-3" />
          ))}
      </button>
    </TableHead>
  );

  const total = result?.totalElements ?? 0;
  const from = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = Math.min(total, (page + 1) * PAGE_SIZE);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Transacciones</CardTitle>
        <CardDescription>
          Las transacciones detrás de estos números. Clic en Fecha o Monto
          para ordenar.
        </CardDescription>
      </CardHeader>
      <CardContent
        className={cn("transition-opacity", isLoading && result && "opacity-60")}
      >
        {result === null ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  {sortHeader("DATE", "Fecha")}
                  <TableHead>Tipo</TableHead>
                  <TableHead>Caja</TableHead>
                  {sortHeader("AMOUNT", "Monto", true)}
                  <TableHead>Descripción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.content.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-muted-foreground py-8 text-center"
                    >
                      No hay transacciones con estos filtros
                    </TableCell>
                  </TableRow>
                )}
                {result.content.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="tabular-nums">
                      {new Date(t.dateTime).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="size-2 rounded-full"
                          style={{
                            background: t.type === "IN" ? IN_COLOR : OUT_COLOR,
                          }}
                        />
                        {t.type === "IN" ? "Ingreso" : "Egreso"}
                      </span>
                    </TableCell>
                    <TableCell>
                      {REGISTER_TYPE_LABELS[t.registerType ?? "PAPER"]}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatAmount(t.amount, usd || t.registerType === "USD")}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <span>
                          <TransactionDescription transaction={t} />
                        </span>
                        <TransactionTagList tagIds={t.tagIds} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      {result && total > 0 && (
        <CardFooter className="text-muted-foreground flex items-center justify-between text-sm">
          <span>
            {from}–{to} de {total}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => changePage(page - 1)}
              disabled={page === 0 || isLoading}
            >
              <ChevronLeft />
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => changePage(page + 1)}
              disabled={to >= total || isLoading}
            >
              Siguiente
              <ChevronRight />
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
};

export default TransactionLedger;
