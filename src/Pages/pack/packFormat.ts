import type { PackItem } from "@/interfaces/PackInterfaces";

/** Total of the items at the prices saved with them. */
export const packTotal = (
  items: Pick<PackItem, "quantity" | "priceBySaleUnit">[],
): number =>
  items.reduce((sum, item) => sum + item.quantity * item.priceBySaleUnit, 0);

/** "1 producto", "3 productos". */
export const productCountLabel = (count: number): string =>
  `${count} ${count === 1 ? "producto" : "productos"}`;

/** Day of a pack's timestamp the way the screens show it: "02/11/2026". */
export const formatPackDate = (dateTime: string): string =>
  new Date(dateTime).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

/** Lowercased and without accents, so "baño" matches "BANO". */
export const normalizeSearch = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Reads a typed number, which may use a comma as decimal separator. */
export const parseDecimal = (text: string): number =>
  text.trim() === "" ? NaN : Number(text.replace(",", "."));
