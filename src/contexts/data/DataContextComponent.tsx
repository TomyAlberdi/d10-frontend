import type {
  CashRegisterTransactionPageResponse,
  CashRegisterType,
} from "@/interfaces/CashRegisterInterfaces";
import type {
  BestSellingProductDTO,
  DataContextType,
  DataPeriod,
  MonthlyCashFlow,
  MonthlySalesMetrics,
  MonthlySummaryRecord,
  ProductFilter,
  SalesMetricsSummary,
  SortByEnum,
  SortOrder,
  TimeSpanEnum,
  TopSellingProductDTO,
  TransactionAnalytics,
  TransactionAnalyticsFilter,
  TransactionSortField,
} from "@/interfaces/DataInterfaces";
import { useCallback, useMemo, type ReactNode } from "react";
import { toast } from "sonner";
import { DataContext } from "./DataContext";

interface DataContextComponentProps {
  children: ReactNode;
}

const API_URL = `${import.meta.env.VITE_BASE_API_URL}/data`;

/** GET against /data, dropping empty query params. Arrays repeat the param. */
const getData = async <T,>(
  path: string,
  params: Record<string, string | number | string[] | undefined> = {},
): Promise<T> => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => query.append(key, item));
    } else if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  const response = await fetch(`${API_URL}${path}${qs ? `?${qs}` : ""}`);
  if (!response.ok) {
    toast.error(`Error: ${response.status}`);
    throw new Error(`HTTP Error: ${response.status}`);
  }
  return (await response.json()) as T;
};

/** Query params of /transactions/summary and /transactions/list. */
const transactionParams = (filter: TransactionAnalyticsFilter) => ({
  ...(filter.period.kind === "ALL_TIME"
    ? { allTime: "true" }
    : {
        year: new Date().getFullYear(),
        month: filter.period.kind === "MONTH" ? filter.period.month : undefined,
      }),
  tag: filter.tagIds,
  match: filter.match,
  registerType: filter.registerType ?? undefined,
  direction: filter.direction ?? undefined,
});

const DataContextComponent: React.FC<DataContextComponentProps> = ({
  children,
}) => {
  const getYearlySalesData = useCallback(
    (year: number) =>
      getData<MonthlySummaryRecord[]>(`/yearly-sales/${year}`),
    [],
  );

  const getMonthlySalesMetrics = useCallback(
    (year: number, filter: ProductFilter) =>
      getData<MonthlySalesMetrics[]>("/sales/monthly-metrics", {
        year,
        category: filter.category,
        subcategory: filter.subcategory,
      }),
    [],
  );

  const getSalesMetricsSummary = useCallback(
    (period: DataPeriod) =>
      getData<SalesMetricsSummary>(
        "/sales/metrics-summary",
        period.kind === "ALL_TIME"
          ? { allTime: "true" }
          : {
              year: new Date().getFullYear(),
              month: period.kind === "MONTH" ? period.month : undefined,
            },
      ),
    [],
  );

  const getMonthlyCashFlow = useCallback(
    (year: number, registerType?: CashRegisterType) =>
      getData<MonthlyCashFlow[]>("/cash-flow/monthly", { year, registerType }),
    [],
  );

  const getBestSellingProducts = useCallback(
    (period: DataPeriod, sortBy: SortByEnum) => {
      // A month of the current year goes as ?month=, which the backend reads
      // in place of the time span.
      const timeSpan: TimeSpanEnum =
        period.kind === "ALL_TIME"
          ? "ALL_TIME"
          : period.kind === "YEAR"
            ? "THIS_YEAR"
            : "THIS_MONTH";
      return getData<BestSellingProductDTO[]>(
        `/best-selling-products/${timeSpan}/${sortBy}`,
        { month: period.kind === "MONTH" ? period.month : undefined },
      );
    },
    [],
  );

  const getTop5ByCategory = useCallback(
    (category: string, sortBy: SortByEnum, timespan: TimeSpanEnum) =>
      getData<TopSellingProductDTO[]>("/top-by-category", {
        category,
        sortBy,
        timespan,
      }),
    [],
  );

  const getTop5BySubcategory = useCallback(
    (subcategory: string, sortBy: SortByEnum, timespan: TimeSpanEnum) =>
      getData<TopSellingProductDTO[]>("/top-by-subcategory", {
        subcategory,
        sortBy,
        timespan,
      }),
    [],
  );

  const getTransactionAnalytics = useCallback(
    (filter: TransactionAnalyticsFilter) =>
      getData<TransactionAnalytics>(
        "/transactions/summary",
        transactionParams(filter),
      ),
    [],
  );

  const getTransactionList = useCallback(
    (
      filter: TransactionAnalyticsFilter,
      sort: TransactionSortField,
      order: SortOrder,
      page: number,
      size: number,
    ) =>
      getData<CashRegisterTransactionPageResponse>("/transactions/list", {
        ...transactionParams(filter),
        sort,
        order,
        page,
        size,
      }),
    [],
  );

  const value: DataContextType = useMemo(
    () => ({
      getYearlySalesData,
      getMonthlySalesMetrics,
      getSalesMetricsSummary,
      getMonthlyCashFlow,
      getBestSellingProducts,
      getTop5ByCategory,
      getTop5BySubcategory,
      getTransactionAnalytics,
      getTransactionList,
    }),
    [
      getYearlySalesData,
      getMonthlySalesMetrics,
      getSalesMetricsSummary,
      getMonthlyCashFlow,
      getBestSellingProducts,
      getTop5ByCategory,
      getTop5BySubcategory,
      getTransactionAnalytics,
      getTransactionList,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export default DataContextComponent;
