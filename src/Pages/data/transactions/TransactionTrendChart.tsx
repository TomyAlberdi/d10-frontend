import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  TransactionAnalytics,
  TransactionAnalyticsFilter,
} from "@/interfaces/DataInterfaces";
import { cn, getMonthName } from "@/lib/utils";
import { ChartColumn, Table2 } from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { CURRENT_YEAR, formatCompact, FULL_MONTH_NAMES } from "../components/format";
import { formatAmount, IN_COLOR, OUT_COLOR } from "./format";

type Mode = "PERIOD" | "CUMULATIVE";

const chartConfig = {
  inTotal: { label: "Ingresos", color: IN_COLOR },
  outTotal: { label: "Egresos", color: OUT_COLOR },
  cumIn: { label: "Ingresos", color: IN_COLOR },
  cumOut: { label: "Egresos", color: OUT_COLOR },
} satisfies ChartConfig;

interface Row {
  label: string;
  fullLabel: string;
  year: number;
  month: number;
  inTotal: number;
  outTotal: number;
  cumIn: number;
  cumOut: number;
  count: number;
}

interface TransactionTrendChartProps {
  data: TransactionAnalytics | null;
  filter: TransactionAnalyticsFilter;
  /** Dims the last render while the next one loads. */
  isLoading: boolean;
  /** Opens a month of the current year day by day. */
  onPickMonth: (month: number) => void;
  className?: string;
}

/**
 * The filtered transactions over time, per day for a month and per month
 * otherwise, either as each period's totals or as a running total. A table
 * view lists the same numbers.
 */
const TransactionTrendChart = ({
  data,
  filter,
  isLoading,
  onPickMonth,
  className,
}: TransactionTrendChartProps) => {
  const [mode, setMode] = useState<Mode>("PERIOD");
  const [showTable, setShowTable] = useState(false);

  const usd = filter.registerType === "USD";
  // A series with nothing in it (e.g. ingresos of a slice of bills) is left
  // out, legend included.
  const showIn =
    filter.direction !== "OUT" && !!data?.periods.some((p) => p.inTotal > 0);
  const showOut =
    filter.direction !== "IN" && !!data?.periods.some((p) => p.outTotal > 0);
  const byDay = data?.granularity === "DAY";
  const years = new Set(data?.periods.map((p) => p.year));
  // A month bar opens that month, which the period select only has for the
  // current year.
  const canPick = !byDay && filter.period.kind !== "MONTH";

  const rows: Row[] = [];
  for (const p of data?.periods ?? []) {
    const previous = rows[rows.length - 1];
    rows.push({
      label:
        p.day !== null
          ? String(p.day)
          : years.size > 1
            ? `${getMonthName(p.month)} ${String(p.year).slice(2)}`
            : getMonthName(p.month),
      fullLabel:
        p.day !== null
          ? `${p.day} de ${FULL_MONTH_NAMES[p.month - 1]}`
          : `${FULL_MONTH_NAMES[p.month - 1]} ${p.year}`,
      year: p.year,
      month: p.month,
      inTotal: p.inTotal,
      outTotal: p.outTotal,
      cumIn: Math.round(((previous?.cumIn ?? 0) + p.inTotal) * 100) / 100,
      cumOut: Math.round(((previous?.cumOut ?? 0) + p.outTotal) * 100) / 100,
      count: p.count,
    });
  }

  const pick = (index: number) => {
    const row = rows[index];
    if (canPick && row && row.year === CURRENT_YEAR) onPickMonth(row.month);
  };

  const tooltip = (
    <ChartTooltip
      cursor={false}
      content={
        <ChartTooltipContent
          labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel}
          formatter={(value, name, item) => (
            <div className="flex w-full items-center gap-2">
              <span
                className="h-0.5 w-3 shrink-0 rounded-full"
                style={{ background: item.color }}
              />
              <span className="font-mono font-medium tabular-nums">
                {formatAmount(Number(value), usd)}
              </span>
              <span className="text-muted-foreground ml-auto pl-3">
                {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
              </span>
            </div>
          )}
        />
      }
    />
  );
  const axes = (
    <>
      <CartesianGrid vertical={false} />
      <XAxis
        dataKey="label"
        tickLine={false}
        axisLine={false}
        tickMargin={8}
        minTickGap={6}
      />
      <YAxis
        tickLine={false}
        axisLine={false}
        width={48}
        tickFormatter={(v: number) => formatCompact(v)}
      />
    </>
  );
  // One series names itself through the title; two get a legend.
  const legend = showIn && showOut && (
    <ChartLegend content={<ChartLegendContent />} />
  );

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Evolución</CardTitle>
        <CardDescription>
          {byDay ? "Día por día" : "Mes a mes"}
          {mode === "CUMULATIVE" && ", acumulado"}
          {usd && " · en dólares"}
        </CardDescription>
        <CardAction className="flex gap-1">
          <Button
            size="sm"
            variant={mode === "PERIOD" ? "default" : "outline"}
            onClick={() => setMode("PERIOD")}
          >
            {byDay ? "Por día" : "Por mes"}
          </Button>
          <Button
            size="sm"
            variant={mode === "CUMULATIVE" ? "default" : "outline"}
            onClick={() => setMode("CUMULATIVE")}
          >
            Acumulado
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            onClick={() => setShowTable((v) => !v)}
            aria-label={showTable ? "Ver gráfico" : "Ver tabla"}
            title={showTable ? "Ver gráfico" : "Ver tabla"}
          >
            {showTable ? <ChartColumn /> : <Table2 />}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent
        className={cn("px-3 transition-opacity", isLoading && data && "opacity-60")}
      >
        {data === null ? (
          <Skeleton className="aspect-video w-full" />
        ) : !showIn && !showOut ? (
          <p className="text-muted-foreground flex aspect-video items-center justify-center text-sm">
            No hay transacciones con estos filtros
          </p>
        ) : showTable ? (
          <div className="max-h-[22rem] overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-card sticky top-0">
                  <TableHead>{byDay ? "Día" : "Mes"}</TableHead>
                  {showIn && <TableHead className="text-right">Ingresos</TableHead>}
                  {showOut && <TableHead className="text-right">Egresos</TableHead>}
                  {showIn && showOut && (
                    <TableHead className="text-right">Neto</TableHead>
                  )}
                  <TableHead className="text-right">Cant.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="tabular-nums">
                {rows.map((row) => (
                  <TableRow key={row.fullLabel}>
                    <TableCell>{row.fullLabel}</TableCell>
                    {showIn && (
                      <TableCell className="text-right">
                        {formatAmount(mode === "CUMULATIVE" ? row.cumIn : row.inTotal, usd)}
                      </TableCell>
                    )}
                    {showOut && (
                      <TableCell className="text-right">
                        {formatAmount(mode === "CUMULATIVE" ? row.cumOut : row.outTotal, usd)}
                      </TableCell>
                    )}
                    {showIn && showOut && (
                      <TableCell className="text-right">
                        {formatAmount(
                          mode === "CUMULATIVE"
                            ? row.cumIn - row.cumOut
                            : row.inTotal - row.outTotal,
                          usd,
                        )}
                      </TableCell>
                    )}
                    <TableCell className="text-right">{row.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : mode === "PERIOD" ? (
          <ChartContainer config={chartConfig} className="aspect-video w-full">
            <BarChart
              accessibilityLayer
              data={rows}
              barGap={2}
              margin={{ left: 0, right: 12, top: 8 }}
            >
              {axes}
              {tooltip}
              {legend}
              {showIn && (
                <Bar
                  dataKey="inTotal"
                  fill="var(--color-inTotal)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  activeBar={{ fillOpacity: 0.8 }}
                  className={cn(canPick && "cursor-pointer")}
                  onClick={(_, index) => pick(index)}
                />
              )}
              {showOut && (
                <Bar
                  dataKey="outTotal"
                  fill="var(--color-outTotal)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  activeBar={{ fillOpacity: 0.8 }}
                  className={cn(canPick && "cursor-pointer")}
                  onClick={(_, index) => pick(index)}
                />
              )}
            </BarChart>
          </ChartContainer>
        ) : (
          <ChartContainer config={chartConfig} className="aspect-video w-full">
            <LineChart
              accessibilityLayer
              data={rows}
              margin={{ left: 0, right: 12, top: 8 }}
            >
              {axes}
              {tooltip}
              {legend}
              {showIn && (
                <Line
                  dataKey="cumIn"
                  type="monotone"
                  stroke="var(--color-cumIn)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              )}
              {showOut && (
                <Line
                  dataKey="cumOut"
                  type="monotone"
                  stroke="var(--color-cumOut)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              )}
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
      {canPick && mode === "PERIOD" && !showTable && (showIn || showOut) && (
        <CardFooter className="text-muted-foreground text-xs">
          Clic en un mes de {CURRENT_YEAR} para verlo día por día.
        </CardFooter>
      )}
    </Card>
  );
};

export default TransactionTrendChart;
