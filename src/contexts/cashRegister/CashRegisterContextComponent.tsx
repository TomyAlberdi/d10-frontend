import type {
  CashRegisterContextType,
  CashRegisterDailyTotals,
  CashRegisterDTO,
  CashRegisterTransaction,
  CashRegisterTransactionPageResponse,
  CashRegisterTransactionType,
  CashRegisterType,
  CreateCashRegisterTransactionDTO,
  TransactionTag,
} from "@/interfaces/CashRegisterInterfaces";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CashRegisterContext } from "./CashRegisterContext";

const API_URL = `${import.meta.env.VITE_BASE_API_URL}/cash-register`;

/** The message of a failed response, whether it came as JSON or plain text. */
const errorMessageOf = async (response: Response): Promise<string | null> => {
  try {
    const contentType = response.headers.get("content-type");
    const text = await response.text();
    if (contentType?.includes("application/json")) {
      const body = JSON.parse(text) as {
        message?: string;
        error?: string;
        detail?: string;
      };
      return body.message ?? body.error ?? body.detail ?? null;
    }
    return text || null;
  } catch {
    // ignore parse errors
    return null;
  }
};

const byName = (a: TransactionTag, b: TransactionTag) =>
  a.name.localeCompare(b.name, "es", { sensitivity: "base" });

interface CashRegisterContextComponentProps {
  children: ReactNode;
}

const CashRegisterContextComponent: React.FC<
  CashRegisterContextComponentProps
> = ({ children }) => {
  const [paperAmount, setPaperAmount] = useState<number>(0);
  const [digitalAmount, setDigitalAmount] = useState<number>(0);
  const [usdAmount, setUsdAmount] = useState<number>(0);
  const [isLoadingAmount, setIsLoadingAmount] = useState<boolean>(true);
  const [transactions, setTransactions] = useState<CashRegisterTransaction[]>(
    [],
  );
  const [isLoadingTransactions, setIsLoadingTransactions] =
    useState<boolean>(false);
  const [selectedType, setSelectedType] = useState<CashRegisterType>("PAPER");

  const [dailyTotals, setDailyTotals] = useState<CashRegisterDailyTotals>({
    inTotal: 0,
    outTotal: 0,
  });
  const [isLoadingDailyTotals, setIsLoadingDailyTotals] =
    useState<boolean>(false);

  const [tags, setTags] = useState<TransactionTag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState<boolean>(true);

  const [paginatedTransactions, setPaginatedTransactions] = useState<
    CashRegisterTransaction[]
  >([]);
  const [paginatedCurrentPage, setPaginatedCurrentPage] = useState<number>(0);
  const [paginatedTotalPages, setPaginatedTotalPages] = useState<number>(0);
  const [paginatedTotalElements, setPaginatedTotalElements] =
    useState<number>(0);
  const [isPaginatedLoading, setIsPaginatedLoading] = useState<boolean>(false);
  const [paginatedRegisterTypeFilter, setPaginatedRegisterTypeFilterState] =
    useState<CashRegisterType | null>(null);
  const [paginatedDirectionFilter, setPaginatedDirectionFilterState] =
    useState<CashRegisterTransactionType | null>(null);
  const [paginatedTagFilter, setPaginatedTagFilterState] = useState<
    string[]
  >([]);
  // Mirror the filters so `fetchTransactionsPaginated` keeps a stable identity.
  const paginatedRegisterTypeFilterRef = useRef<CashRegisterType | null>(null);
  const paginatedDirectionFilterRef =
    useRef<CashRegisterTransactionType | null>(null);
  const paginatedTagFilterRef = useRef<string[]>([]);
  // Number of the latest paginated request; older responses are dropped so a
  // quick change of filters never mixes two lists.
  const paginatedRequestRef = useRef(0);

  const setPaginatedRegisterTypeFilter = useCallback(
    (type: CashRegisterType | null) => {
      paginatedRegisterTypeFilterRef.current = type;
      setPaginatedRegisterTypeFilterState(type);
    },
    [],
  );

  const setPaginatedDirectionFilter = useCallback(
    (direction: CashRegisterTransactionType | null) => {
      paginatedDirectionFilterRef.current = direction;
      setPaginatedDirectionFilterState(direction);
    },
    [],
  );

  const setPaginatedTagFilter = useCallback((tagIds: string[]) => {
    paginatedTagFilterRef.current = tagIds;
    setPaginatedTagFilterState(tagIds);
  }, []);

  const fetchCurrentAmounts = useCallback(async () => {
    setIsLoadingAmount(true);
    try {
      const [paperResponse, digitalResponse, usdResponse] = await Promise.all([
        fetch(`${API_URL}?type=PAPER`),
        fetch(`${API_URL}?type=DIGITAL`),
        fetch(`${API_URL}?type=USD`),
      ]);
      if (!paperResponse.ok || !digitalResponse.ok || !usdResponse.ok) {
        toast.error(`Error al obtener los montos actuales`);
        throw new Error(`HTTP Error`);
      }
      const paperData = (await paperResponse.json()) as CashRegisterDTO;
      const digitalData = (await digitalResponse.json()) as CashRegisterDTO;
      const usdData = (await usdResponse.json()) as CashRegisterDTO;
      setPaperAmount(paperData.currentAmount);
      setDigitalAmount(digitalData.currentAmount);
      setUsdAmount(usdData.currentAmount);
    } catch (error) {
      // Error already handled
    } finally {
      setIsLoadingAmount(false);
    }
  }, []);

  const fetchDailyTotals = useCallback(async (date?: string) => {
    setIsLoadingDailyTotals(true);
    try {
      const params = new URLSearchParams();
      params.append("date", date || new Date().toISOString().split("T")[0]);
      const url = `${API_URL}/transactions/summary?${params.toString()}`;
      const response = await fetch(url);
      if (!response.ok) {
        toast.error(`Error al obtener totales diarios: ${response.status}`);
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const data = (await response.json()) as CashRegisterDailyTotals;
      setDailyTotals({
        inTotal: data?.inTotal ?? 0,
        outTotal: data?.outTotal ?? 0,
      });
    } catch (error) {
      // Error already handled
    } finally {
      setIsLoadingDailyTotals(false);
    }
  }, []);

  const fetchTransactions = useCallback(
    async (date?: string) => {
      setIsLoadingTransactions(true);
      try {
        const params = new URLSearchParams();
        params.append("date", date || new Date().toISOString().split("T")[0]);
        const url = `${API_URL}/transactions?${params.toString()}`;
        const response = await fetch(url);
        if (!response.ok) {
          toast.error(`Error al obtener transacciones: ${response.status}`);
          throw new Error(`HTTP Error: ${response.status}`);
        }
        const data = (await response.json()) as CashRegisterTransaction[];
        setTransactions(data);
        // after obtaining transactions we also refresh the daily totals for the same date
        await fetchDailyTotals(date);
      } catch (error) {
        // Error already handled
      } finally {
        setIsLoadingTransactions(false);
      }
    },
    [fetchDailyTotals],
  );

  const addCash = useCallback(
    async (amount: number, description?: string, tagIds?: string[]) => {
      if (!Number.isFinite(amount) || amount <= 0) {
        toast.error("El monto debe ser mayor a 0");
        return;
      }
      try {
        const dto: CreateCashRegisterTransactionDTO = {
          amount,
          type: "IN",
          description: description || "Ingreso manual de caja",
          registerType: selectedType,
          tagIds: tagIds ?? [],
        };
        const response = await fetch(`${API_URL}/transactions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dto),
        });
        if (!response.ok) {
          const message = await errorMessageOf(response);
          toast.error(message ?? `Error: ${response.status}`);
          throw new Error(`HTTP Error: ${response.status}`);
        }
        toast.success("Monto agregado a la caja");
        await fetchCurrentAmounts();
      } catch (error) {
        // Error already handled
      }
    },
    [fetchCurrentAmounts, selectedType],
  );

  const removeCash = useCallback(
    async (amount: number, description?: string, tagIds?: string[]) => {
      if (!Number.isFinite(amount) || amount <= 0) {
        toast.error("El monto debe ser mayor a 0");
        return;
      }
      try {
        const dto: CreateCashRegisterTransactionDTO = {
          amount,
          type: "OUT",
          description: description || "Egreso manual de caja",
          registerType: selectedType,
          tagIds: tagIds ?? [],
        };
        const response = await fetch(`${API_URL}/transactions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dto),
        });
        if (!response.ok) {
          const message = await errorMessageOf(response);
          toast.error(message ?? `Error: ${response.status}`);
          throw new Error(`HTTP Error: ${response.status}`);
        }
        toast.success("Monto retirado de la caja");
        await fetchCurrentAmounts();
      } catch (error) {
        // Error already handled
      }
    },
    [fetchCurrentAmounts, selectedType],
  );

  // Rethrows on failure so the caller can keep its form open. The edited row
  // is patched into both lists in place, since they may be showing any date
  // or page.
  const updateTransaction = useCallback(
    async (id: string, dto: CreateCashRegisterTransactionDTO) => {
      const response = await fetch(`${API_URL}/transactions/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(dto),
      });
      if (!response.ok) {
        const message = await errorMessageOf(response);
        toast.error(message ?? `Error: ${response.status}`);
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const updated = (await response.json()) as CashRegisterTransaction;
      const patch = (list: CashRegisterTransaction[]) =>
        list.map((t) => (t.id === updated.id ? updated : t));
      setTransactions(patch);
      setPaginatedTransactions(patch);
      toast.success("Transacción actualizada");
      await fetchCurrentAmounts();
      return updated;
    },
    [fetchCurrentAmounts],
  );

  // The backend takes the transaction's amount back out of its register.
  // Rethrows on failure so the caller can keep its dialog open. The row is
  // dropped from both lists in place, since they may be showing any date or
  // page.
  const deleteTransaction = useCallback(
    async (id: string) => {
      const response = await fetch(`${API_URL}/transactions/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const message = await errorMessageOf(response);
        toast.error(message ?? `Error al eliminar transacción: ${response.status}`);
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const remove = (list: CashRegisterTransaction[]) =>
        list.filter((t) => t.id !== id);
      setTransactions(remove);
      setPaginatedTransactions(remove);
      toast.success("Transacción eliminada");
      await fetchCurrentAmounts();
    },
    [fetchCurrentAmounts],
  );

  const getInvoiceTransactions = useCallback(async (invoiceId: string) => {
    const response = await fetch(
      `${API_URL}/transactions/invoice/${invoiceId}`,
    );
    if (!response.ok) {
      toast.error(
        `Error al obtener movimientos de la venta: ${response.status}`,
      );
      throw new Error(`HTTP Error: ${response.status}`);
    }
    return (await response.json()) as CashRegisterTransaction[];
  }, []);

  const fetchTransactionsPaginated = useCallback(
    async (
      page: number = 0,
      type?: CashRegisterType | null,
      direction?: CashRegisterTransactionType | null,
      tagIds?: string[] | null,
    ) => {
      const activeType =
        type === undefined ? paginatedRegisterTypeFilterRef.current : type;
      const activeDirection =
        direction === undefined
          ? paginatedDirectionFilterRef.current
          : direction;
      const activeTags =
        tagIds === undefined ? paginatedTagFilterRef.current : (tagIds ?? []);
      const request = ++paginatedRequestRef.current;
      const isLatest = () => request === paginatedRequestRef.current;
      setIsPaginatedLoading(true);
      try {
        const params = new URLSearchParams();
        params.append("page", page.toString());
        params.append("size", "50");
        if (activeType) {
          params.append("type", activeType);
        }
        if (activeDirection) {
          params.append("direction", activeDirection);
        }
        for (const tagId of activeTags) {
          params.append("tag", tagId);
        }
        const url = `${API_URL}/transactions/paginated?${params.toString()}`;
        const response = await fetch(url);
        if (!isLatest()) return;
        if (!response.ok) {
          toast.error(
            `Error al obtener transacciones paginadas: ${response.status}`,
          );
          throw new Error(`HTTP Error: ${response.status}`);
        }
        const data =
          (await response.json()) as CashRegisterTransactionPageResponse;
        if (!isLatest()) return;
        setPaginatedTransactions((prev) => [
          ...prev,
          ...data.content,
        ]);
        setPaginatedCurrentPage(data.number);
        setPaginatedTotalPages(data.totalPages);
        setPaginatedTotalElements(data.totalElements);
      } catch (error) {
        // Error already handled
      } finally {
        if (isLatest()) setIsPaginatedLoading(false);
      }
    },
    [],
  );

  const resetPaginatedTransactions = useCallback(() => {
    setPaginatedTransactions([]);
    setPaginatedCurrentPage(0);
    setPaginatedTotalPages(0);
    setPaginatedTotalElements(0);
  }, []);

  const fetchTags = useCallback(async () => {
    setIsLoadingTags(true);
    try {
      const response = await fetch(`${API_URL}/tags`);
      if (!response.ok) {
        toast.error(`Error al obtener etiquetas: ${response.status}`);
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const data = (await response.json()) as TransactionTag[];
      setTags([...data].sort(byName));
    } catch {
      // Error already handled
    } finally {
      setIsLoadingTags(false);
    }
  }, []);

  const createTag = useCallback(async (name: string) => {
    const response = await fetch(`${API_URL}/tags`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      const message = await errorMessageOf(response);
      toast.error(message ?? `Error al crear etiqueta: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    const created = (await response.json()) as TransactionTag;
    setTags((prev) => [...prev, created].sort(byName));
    toast.success(`Etiqueta "${created.name}" creada`);
    return created;
  }, []);

  const updateTag = useCallback(async (id: string, name: string) => {
    const response = await fetch(`${API_URL}/tags/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      const message = await errorMessageOf(response);
      toast.error(message ?? `Error al editar etiqueta: ${response.status}`);
      throw new Error(`HTTP Error: ${response.status}`);
    }
    const updated = (await response.json()) as TransactionTag;
    setTags((prev) =>
      prev.map((tag) => (tag.id === updated.id ? updated : tag)).sort(byName),
    );
    toast.success("Etiqueta actualizada");
    return updated;
  }, []);

  // The backend also takes the tag off every transaction; the loaded lists
  // are patched the same way, and the tag is dropped from the list's filter.
  const deleteTag = useCallback(
    async (id: string) => {
      const response = await fetch(`${API_URL}/tags/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const message = await errorMessageOf(response);
        toast.error(
          message ?? `Error al eliminar etiqueta: ${response.status}`,
        );
        throw new Error(`HTTP Error: ${response.status}`);
      }
      setTags((prev) => prev.filter((tag) => tag.id !== id));
      const untag = (list: CashRegisterTransaction[]) =>
        list.map((t) =>
          t.tagIds?.includes(id)
            ? { ...t, tagIds: t.tagIds.filter((tagId) => tagId !== id) }
            : t,
        );
      setTransactions(untag);
      setPaginatedTransactions(untag);
      if (paginatedTagFilterRef.current.includes(id)) {
        setPaginatedTagFilter(
          paginatedTagFilterRef.current.filter((tagId) => tagId !== id),
        );
      }
      toast.success("Etiqueta eliminada");
    },
    [setPaginatedTagFilter],
  );

  useEffect(() => {
    fetchCurrentAmounts();
    // load today's totals on mount as well
    fetchDailyTotals();
    fetchTags();
  }, [fetchCurrentAmounts, fetchDailyTotals, fetchTags]);

  const exportData: CashRegisterContextType = useMemo(
    () => ({
      paperAmount,
      digitalAmount,
      usdAmount,
      isLoadingAmount,
      transactions,
      isLoadingTransactions,
      selectedType,
      setSelectedType,
      dailyTotals,
      isLoadingDailyTotals,
      fetchCurrentAmounts,
      addCash,
      removeCash,
      fetchTransactions,
      fetchDailyTotals,
      updateTransaction,
      deleteTransaction,
      getInvoiceTransactions,
      paginatedTransactions,
      paginatedCurrentPage,
      paginatedTotalPages,
      paginatedTotalElements,
      isPaginatedLoading,
      fetchTransactionsPaginated,
      resetPaginatedTransactions,
      paginatedRegisterTypeFilter,
      setPaginatedRegisterTypeFilter,
      paginatedDirectionFilter,
      setPaginatedDirectionFilter,
      paginatedTagFilter,
      setPaginatedTagFilter,
      tags,
      isLoadingTags,
      fetchTags,
      createTag,
      updateTag,
      deleteTag,
    }),
    [
      paperAmount,
      digitalAmount,
      usdAmount,
      isLoadingAmount,
      transactions,
      isLoadingTransactions,
      selectedType,
      setSelectedType,
      dailyTotals,
      isLoadingDailyTotals,
      fetchCurrentAmounts,
      addCash,
      removeCash,
      fetchTransactions,
      fetchDailyTotals,
      updateTransaction,
      deleteTransaction,
      getInvoiceTransactions,
      paginatedTransactions,
      paginatedCurrentPage,
      paginatedTotalPages,
      paginatedTotalElements,
      isPaginatedLoading,
      fetchTransactionsPaginated,
      resetPaginatedTransactions,
      paginatedRegisterTypeFilter,
      setPaginatedRegisterTypeFilter,
      paginatedDirectionFilter,
      setPaginatedDirectionFilter,
      paginatedTagFilter,
      setPaginatedTagFilter,
      tags,
      isLoadingTags,
      fetchTags,
      createTag,
      updateTag,
      deleteTag,
    ],
  );

  return (
    <CashRegisterContext.Provider value={exportData}>
      {children}
    </CashRegisterContext.Provider>
  );
};

export default CashRegisterContextComponent;
