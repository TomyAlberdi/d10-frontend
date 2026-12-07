import type {
  CashRegisterTransactionPageResponse,
  CashRegisterTransactionType,
  CashRegisterType,
} from "./CashRegisterInterfaces";
import type { Product } from "./ProductInterfaces";

export type TimeSpanEnum = "THIS_MONTH" | "THIS_YEAR" | "ALL_TIME";
export type SortByEnum = "UNITS_SOLD" | "GROSS_INCOME" | "NET_INCOME";

export interface MonthlySummaryRecord {
  month: number;
  year: number;
  /** Everything the month collected: settledIncome + debtPayments. */
  income: number;
  /** Invoices whose payment covered the total. */
  settledIncome: number;
  /** Money already paid on invoices that are still a debt. */
  debtPayments: number;
  // filled data
  monthName?: string;
}

export interface BestSellingProductDTO {
  product: Product;
  unitsSold: number;
  invoiceCount: number;
  totalSurface: number;
  totalIncome: number;
  netIncome: number | null;
  costBasisEstimated: boolean;
}

export interface TopSellingProductDTO {
  product: Product;
  unitsSold: number;
  totalIncome: number;
  timespan: TimeSpanEnum;
}

/**
 * Optional product filter for the ticket / m2 charts. Both fields empty
 * means the whole catalog; with both, a product must match both.
 */
export interface ProductFilter {
  category?: string;
  subcategory?: string;
}

/** One month of the ticket and m2 metrics (GET /data/sales/monthly-metrics). */
export interface MonthlySalesMetrics {
  year: number;
  month: number;
  /** Sales carrying at least one line that matches the filter. */
  invoiceCount: number;
  /** Invoice totals unfiltered; matching line subtotals when filtered. */
  revenue: number;
  /** revenue / invoiceCount */
  avgTicket: number;
  /** Sales carrying at least one m2 line that matches the filter. */
  m2InvoiceCount: number;
  surfaceM2: number;
  /** Subtotals of the m2 lines only. */
  m2Revenue: number;
  /** surfaceM2 / m2InvoiceCount */
  avgTicketM2: number;
  /** m2Revenue / surfaceM2 */
  avgPricePerM2: number;
  // filled data
  monthName?: string;
}

/** One month of the cash register ledger (GET /data/cash-flow/monthly). */
export interface MonthlyCashFlow {
  month: number;
  year: number;
  /** Sum of IN transactions. */
  inTotal: number;
  /** Sum of OUT transactions. */
  outTotal: number;
  /** inTotal - outTotal */
  net: number;
}

/**
 * A period of the data page: the current year to date, all time, or one month
 * of the current year.
 */
export type DataPeriod =
  | { kind: "YEAR" }
  | { kind: "ALL_TIME" }
  | { kind: "MONTH"; month: number };

/**
 * The same metrics folded over one period (GET /data/sales/metrics-summary).
 * year is null for all time; month is set only for a single month.
 */
export type SalesMetricsSummary = Omit<
  MonthlySalesMetrics,
  "year" | "month" | "monthName"
> & {
  year: number | null;
  month: number | null;
};

/** How several tags filter: transactions carrying all of them, or any. */
export type TransactionTagMatch = "ALL" | "ANY";

/** The slice of cash register transactions the data page's section reads. */
export interface TransactionAnalyticsFilter {
  period: DataPeriod;
  tagIds: string[];
  match: TransactionTagMatch;
  /** Null reads the peso registers (cash and digital); USD goes on its own. */
  registerType: CashRegisterType | null;
  direction: CashRegisterTransactionType | null;
}

/** Money moved in one day (`day` set) or one month (`day` null). */
export interface TransactionPeriodTotal {
  year: number;
  month: number;
  day: number | null;
  inTotal: number;
  outTotal: number;
  count: number;
}

/**
 * Money moved by the filtered transactions carrying a tag. `tagId` is null
 * for the ones with no tag besides those filtered by.
 */
export interface TransactionTagTotal {
  tagId: string | null;
  inTotal: number;
  outTotal: number;
  count: number;
}

/** GET /data/transactions/summary. */
export interface TransactionAnalytics {
  inTotal: number;
  outTotal: number;
  inCount: number;
  outCount: number;
  /** Same period, register and direction without the tag filter. */
  periodInTotal: number;
  periodOutTotal: number;
  granularity: "DAY" | "MONTH";
  /** Zero filled, oldest first, up to today. */
  periods: TransactionPeriodTotal[];
  /** Biggest first; the untagged bucket goes last. */
  byTag: TransactionTagTotal[];
}

export type TransactionSortField = "DATE" | "AMOUNT";
export type SortOrder = "ASC" | "DESC";

export interface DataContextType {
  getYearlySalesData: (year: number) => Promise<MonthlySummaryRecord[]>;
  getMonthlySalesMetrics: (
    year: number,
    filter: ProductFilter,
  ) => Promise<MonthlySalesMetrics[]>;
  getSalesMetricsSummary: (period: DataPeriod) => Promise<SalesMetricsSummary>;
  getMonthlyCashFlow: (
    year: number,
    registerType?: CashRegisterType,
  ) => Promise<MonthlyCashFlow[]>;
  getBestSellingProducts: (
    period: DataPeriod,
    sortBy: SortByEnum,
  ) => Promise<BestSellingProductDTO[]>;
  getTop5ByCategory: (
    category: string,
    sortBy: SortByEnum,
    timespan: TimeSpanEnum,
  ) => Promise<TopSellingProductDTO[]>;
  getTop5BySubcategory: (
    subcategory: string,
    sortBy: SortByEnum,
    timespan: TimeSpanEnum,
  ) => Promise<TopSellingProductDTO[]>;
  getTransactionAnalytics: (
    filter: TransactionAnalyticsFilter,
  ) => Promise<TransactionAnalytics>;
  getTransactionList: (
    filter: TransactionAnalyticsFilter,
    sort: TransactionSortField,
    order: SortOrder,
    page: number,
    size: number,
  ) => Promise<CashRegisterTransactionPageResponse>;
}
