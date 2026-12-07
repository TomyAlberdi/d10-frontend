import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  CashRegisterTransaction,
  CashRegisterType,
} from "@/interfaces/CashRegisterInterfaces";
import { REGISTER_TYPE_LABELS, REGISTER_TYPES } from "@/lib/cashRegister";
import { formatPrice } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  BanknoteArrowDown,
  BanknoteArrowUp,
  CreditCard,
  DollarSign,
  List,
  Pencil,
  RefreshCcw,
  Tags,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import EditTransactionDialog from "./EditTransactionDialog";
import TransactionDescription from "@/components/invoice/TransactionDescription";
import TransactionTagList from "./TransactionTagList";

const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  IN: "Ingreso",
  OUT: "Egreso",
};

const TRANSACTION_ROW_CLASSES: Record<string, string> = {
  IN: "bg-green-50 hover:bg-green-100 dark:bg-green-950/30 dark:hover:bg-green-900/40",
  OUT: "bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-900/40",
};

const REGISTER_TILE_ICONS: Record<CashRegisterType, LucideIcon> = {
  PAPER: Banknote,
  DIGITAL: CreditCard,
  USD: DollarSign,
};

const CashRegisterOverview = () => {
  const {
    paperAmount,
    digitalAmount,
    usdAmount,
    isLoadingAmount,
    fetchCurrentAmounts,
    transactions,
    isLoadingTransactions,
    fetchTransactions,
    dailyTotals,
    isLoadingDailyTotals,
    fetchDailyTotals,
  } = useCashRegisterContext();
  const navigate = useNavigate();
  const [editingTransaction, setEditingTransaction] =
    useState<CashRegisterTransaction | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });

  useEffect(() => {
    if (selectedDate) {
      fetchTransactions(selectedDate);
      fetchDailyTotals(selectedDate);
    }
  }, [selectedDate, fetchTransactions, fetchDailyTotals]);

  const amounts: Record<CashRegisterType, number> = {
    PAPER: paperAmount,
    DIGITAL: digitalAmount,
    USD: usdAmount,
  };

  return (
    <div className="flex flex-col gap-3 px-2 py-3 md:h-[calc(100dvh-6.5rem)] md:flex-row md:gap-5 md:px-5 md:py-0">
      {/* Left: balances + actions */}
      <aside className="w-full md:w-80 shrink-0">
        <Card className="p-5 md:p-6 flex flex-col gap-5 overflow-y-auto">
          <div>
            <h1 className="text-2xl font-bold">Caja</h1>
            <p className="text-sm text-muted-foreground">
              Montos actuales registrados.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {REGISTER_TYPES.map((type) => {
              const Icon = REGISTER_TILE_ICONS[type];
              return (
                <div
                  key={type}
                  className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {REGISTER_TYPE_LABELS[type]}
                    </p>
                    <p className="truncate text-xl font-bold tracking-tight">
                      {isLoadingAmount ? (
                        "…"
                      ) : (
                        <span key={amounts[type]} className="value-in inline-block">
                          $ {formatPrice(amounts[type])}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-auto flex flex-col gap-2">
            <Button onClick={() => navigate("/cash-register/adjust")}>
              <DollarSign />
              Ajustar saldo
            </Button>
            <Button variant="outline" onClick={fetchCurrentAmounts}>
              <RefreshCcw />
              Actualizar
            </Button>
            <Button onClick={() => navigate("/cash-register/transactions")}>
              <List />
              Ver transacciones
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/cash-register/tags")}
            >
              <Tags />
              Etiquetas
            </Button>
          </div>
        </Card>
      </aside>

      {/* Right: transactions */}
      <div className="flex-1 min-w-0 min-h-0">
        <Card className="p-4 md:p-6 flex flex-col gap-4 md:h-full md:overflow-hidden">
          <div>
            <h2 className="text-xl font-bold">Transacciones del día</h2>
            <p className="text-sm text-muted-foreground">
              Seleccione una fecha para ver los movimientos.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full sm:w-auto">
              <label
                className="block text-sm font-medium mb-1"
                htmlFor="transaction-date"
              >
                Fecha
              </label>
              <Input
                id="transaction-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full sm:w-48"
              />
            </div>
            <div className="flex items-center gap-3 text-sm font-medium">
              {isLoadingDailyTotals ? (
                <span className="text-muted-foreground">Cargando…</span>
              ) : (
                <>
                  <span className="value-in flex items-center gap-1.5">
                    <BanknoteArrowUp className="size-4 text-green-600" /> ${" "}
                    {formatPrice(dailyTotals.inTotal)}
                  </span>
                  <span
                    className="value-in flex items-center gap-1.5"
                    style={{ animationDelay: "60ms" }}
                  >
                    <BanknoteArrowDown className="size-4 text-red-600" /> ${" "}
                    {formatPrice(dailyTotals.outTotal)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="border rounded-md md:flex-1 md:overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="sticky top-0 z-10 bg-card shadow-[0_1px_0_0_hsl(var(--border))]">
                  <TableHead className="w-2/12 bg-card">Fecha y hora</TableHead>
                  <TableHead className="w-2/12 bg-card">Tipo</TableHead>
                  <TableHead className="w-2/12 bg-card">Caja</TableHead>
                  <TableHead className="w-2/12 bg-card">Monto</TableHead>
                  <TableHead className="w-4/12 bg-card">Descripción</TableHead>
                  <TableHead className="w-10 bg-card" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length === 0 && !isLoadingTransactions && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-muted-foreground py-8"
                    >
                      {selectedDate
                        ? "No hay transacciones para la fecha seleccionada"
                        : "Seleccione una fecha para ver transacciones"}
                    </TableCell>
                  </TableRow>
                )}
                {isLoadingTransactions && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-muted-foreground py-8"
                    >
                      Cargando transacciones...
                    </TableCell>
                  </TableRow>
                )}
                {transactions.map((transaction) => (
                  <TableRow
                    key={transaction.id}
                    className={TRANSACTION_ROW_CLASSES[transaction.type] ?? ""}
                  >
                    <TableCell>
                      {new Date(transaction.dateTime).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {TRANSACTION_TYPE_LABELS[transaction.type] ??
                        transaction.type}
                    </TableCell>
                    <TableCell>
                      {REGISTER_TYPE_LABELS[transaction.registerType] ??
                        transaction.registerType}
                    </TableCell>
                    <TableCell className="font-medium">
                      $ {formatPrice(transaction.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <span>
                          <TransactionDescription transaction={transaction} />
                        </span>
                        <TransactionTagList tagIds={transaction.tagIds} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setEditingTransaction(transaction)}
                        aria-label="Editar transacción"
                      >
                        <Pencil className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
      <EditTransactionDialog
        transaction={editingTransaction}
        onClose={() => setEditingTransaction(null)}
        onSaved={() => fetchDailyTotals(selectedDate)}
        onDeleted={() => fetchDailyTotals(selectedDate)}
      />
    </div>
  );
};

export default CashRegisterOverview;
