import type { TransactionAnalyticsFilter } from "@/interfaces/DataInterfaces";
import { formatPrice } from "@/lib/utils";

/**
 * Ingresos and egresos keep the app's green and red, in steps that stay apart
 * for colorblind readers (deuteranopia ΔE 9.6) and clear 3:1 on both the
 * light and the dark card. Plain red/green-600 does not (ΔE 5.0).
 */
export const IN_COLOR = "#059669";
export const OUT_COLOR = "#ef4444";

export const DEFAULT_FILTER: TransactionAnalyticsFilter = {
  period: { kind: "YEAR" },
  tagIds: [],
  match: "ALL",
  registerType: null,
  direction: null,
};

export const isDefaultFilter = (filter: TransactionAnalyticsFilter) =>
  filter.period.kind === "YEAR" &&
  filter.tagIds.length === 0 &&
  filter.registerType === null &&
  filter.direction === null;

/** "$ 1.234,00", or "US$ 1.234,00" for the USD register. */
export const formatAmount = (value: number, usd: boolean) =>
  `${usd ? "US$" : "$"} ${formatPrice(value)}`;

/** "12,4%" of the whole, or null when there is no whole to share. */
export const formatShare = (part: number, whole: number) =>
  whole > 0
    ? `${((part / whole) * 100).toLocaleString("es-ES", {
        maximumFractionDigits: 1,
      })}%`
    : null;
