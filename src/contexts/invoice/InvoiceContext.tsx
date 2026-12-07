import type { Client } from "@/interfaces/ClientInterfaces";
import type {
    CreateInvoiceDTO,
    Invoice,
    InvoiceStatus,
} from "@/interfaces/InvoiceInterfaces";
import { createContext } from "react";

export interface InvoiceContextType {
  createInvoice: (
    dto: CreateInvoiceDTO,
    allowNegativeStock?: boolean,
  ) => Promise<Invoice>;
  getInvoiceById: (id: string) => Promise<Invoice | null>;
  updateInvoice: (
    id: string,
    dto: CreateInvoiceDTO,
    allowNegativeStock?: boolean,
  ) => Promise<Invoice>;
  deleteInvoiceById: (id: string) => Promise<void>;
  searchInvoices: (
    q: string,
    status?: InvoiceStatus,
    from?: string,
    to?: string,
    stockNotDecreased?: boolean,
  ) => Promise<Invoice[]>;
  getRecentInvoices: (
    status?: InvoiceStatus,
    from?: string,
    to?: string,
  ) => Promise<Invoice[]>;
  getInvoicesWithStockNotDecreased: () => Promise<Invoice[]>;
  updateInvoiceStatus: (id: string, status: InvoiceStatus) => Promise<void>;
  getInvoicesByProductId: (productId: string) => Promise<Invoice[]>;
  getInvoicesByClient: (client: Client) => Promise<Invoice[]>;
}

export const InvoiceContext = createContext<InvoiceContextType | null>(null);
