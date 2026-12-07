import type { Client } from "@/interfaces/ClientInterfaces";
import type {
  CreateInvoiceDTO,
  Invoice,
  InvoiceStatus,
} from "@/interfaces/InvoiceInterfaces";
import type { ReactNode } from "react";
import {
  throwIfNegativeStock,
  withAllowNegativeStock,
} from "@/lib/negativeStock";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { InvoiceContext, type InvoiceContextType } from "./InvoiceContext";

const API_URL = `${import.meta.env.VITE_BASE_API_URL}/invoice`;

/** Latest invoices first: by date, then by invoice number. */
const sortNewestFirst = (invoices: Invoice[]): Invoice[] =>
  [...invoices].sort(
    (a, b) =>
      (b.date ?? "").localeCompare(a.date ?? "") ||
      (b.invoiceNumber ?? "").localeCompare(a.invoiceNumber ?? "", undefined, {
        numeric: true,
      }),
  );

interface InvoiceContextComponentProps {
  children: ReactNode;
}

const InvoiceContextComponent: React.FC<InvoiceContextComponentProps> = ({
  children,
}) => {
  const navigate = useNavigate();

  const createInvoice = async (
    dto: CreateInvoiceDTO,
    allowNegativeStock?: boolean,
  ): Promise<Invoice> => {
    const response = await fetch(
      withAllowNegativeStock(API_URL, allowNegativeStock),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dto),
      },
    );
    if (!response.ok) {
      await throwIfNegativeStock(response);
      let message: string | null = null;
      try {
        const contentType = response.headers.get("content-type");
        const text = await response.text();
        if (contentType?.includes("application/json")) {
          const body = JSON.parse(text) as {
            message?: string;
            error?: string;
            detail?: string;
          };
          message = body.message ?? body.error ?? body.detail ?? null;
        } else if (text && /stock\s*insuficiente|insuficiente/i.test(text)) {
          message = text;
        }
      } catch {
        // ignore parse errors
      }
      if (message && /stock\s*insuficiente|insuficiente/i.test(message)) {
        toast.error(message);
      } else {
        toast.error(message ?? `Error: ${response.status}`);
      }
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return (await response.json()) as Invoice;
  };

  const getInvoiceById = async (id: string): Promise<Invoice | null> => {
    const response = await fetch(`${API_URL}/${id}`);
    if (response.status === 404) return null;
    if (!response.ok) {
      toast.error(`Error: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return (await response.json()) as Invoice;
  };

  const updateInvoice = async (
    id: string,
    dto: CreateInvoiceDTO,
    allowNegativeStock?: boolean,
  ): Promise<Invoice> => {
    const response = await fetch(
      withAllowNegativeStock(`${API_URL}/${id}`, allowNegativeStock),
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dto),
      },
    );
    if (!response.ok) {
      await throwIfNegativeStock(response);
      let message: string | null = null;
      try {
        const contentType = response.headers.get("content-type");
        const text = await response.text();
        if (contentType?.includes("application/json")) {
          const body = JSON.parse(text) as {
            message?: string;
            error?: string;
            detail?: string;
          };
          message = body.message ?? body.error ?? body.detail ?? null;
        } else if (text) {
          message = text;
        }
      } catch {
        // ignore parse errors
      }
      if (message && /stock\s*insuficiente|insuficiente/i.test(message)) {
        toast.error(message);
      } else {
        toast.error(message ?? `Error: ${response.status}`);
      }
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return (await response.json()) as Invoice;
  };

  const deleteInvoiceById = async (id: string): Promise<void> => {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      toast.error(`Error: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    navigate(-1);
  };

  const searchInvoices = async (
    q: string,
    status?: InvoiceStatus,
    from?: string,
    to?: string,
    stockNotDecreased?: boolean,
  ): Promise<Invoice[]> => {
    const params = new URLSearchParams({ q });
    if (status) params.append('status', status);
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    if (stockNotDecreased) params.append('stockNotDecreased', 'true');
    const response = await fetch(`${API_URL}/search?${params.toString()}`);
    if (!response.ok) {
      toast.error(`Error: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return (await response.json()) as Invoice[];
  };

  const getRecentInvoices = async (
    status?: InvoiceStatus,
    from?: string,
    to?: string,
  ): Promise<Invoice[]> => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    const response = await fetch(`${API_URL}/search?${params.toString()}`);
    if (!response.ok) {
      toast.error(`Error: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return (await response.json()) as Invoice[];
  };

  const getInvoicesWithStockNotDecreased = async (): Promise<Invoice[]> => {
    const response = await fetch(`${API_URL}/stock-not-decreased`);
    if (!response.ok) {
      toast.error(`Error: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return (await response.json()) as Invoice[];
  };

  const updateInvoiceStatus = async (
    id: string,
    status: InvoiceStatus,
  ): Promise<void> => {
    const params = new URLSearchParams({ status });
    const response = await fetch(`${API_URL}/${id}/status?${params.toString()}`, {
      method: "PATCH",
    });
    if (!response.ok) {
      toast.error(`Error: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
  };

  const getInvoicesByProductId = async (productId: string): Promise<Invoice[]> => {
    const response = await fetch(`${API_URL}/product/${productId}`);
    if (!response.ok) {
      toast.error(`Error: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return sortNewestFirst((await response.json()) as Invoice[]);
  };

  /**
   * The backend has no lookup by client, so this searches by the client's
   * current CUIT/DNI and name and keeps the invoices whose client snapshot has
   * the same id. The backend matches search text literally, so the terms are
   * sent as they are.
   */
  const getInvoicesByClient = async (client: Client): Promise<Invoice[]> => {
    const terms = [client.cuitDni, client.name]
      .map((term) => term?.trim())
      .filter((term): term is string => !!term);
    const results = await Promise.all(
      terms.map(async (q) => {
        const params = new URLSearchParams({ q });
        const response = await fetch(`${API_URL}/search?${params.toString()}`);
        if (!response.ok) {
          toast.error(`Error: ${response.status}`);
          throw new Error(`HTTP Error: ${response.status}`);
        }
        return (await response.json()) as Invoice[];
      }),
    );
    const byId = new Map<string, Invoice>();
    for (const invoice of results.flat()) {
      if (invoice.client?.id === client.id) byId.set(invoice.id, invoice);
    }
    return sortNewestFirst([...byId.values()]);
  };

  const exportData: InvoiceContextType = {
    createInvoice,
    getInvoiceById,
    updateInvoice,
    deleteInvoiceById,
    searchInvoices,
    getRecentInvoices,
    getInvoicesWithStockNotDecreased,
    updateInvoiceStatus,
    getInvoicesByProductId,
    getInvoicesByClient,
  };

  return (
    <InvoiceContext.Provider value={exportData}>
      {children}
    </InvoiceContext.Provider>
  );
};

export default InvoiceContextComponent;
