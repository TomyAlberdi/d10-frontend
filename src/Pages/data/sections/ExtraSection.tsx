import { useDataContext } from "@/contexts/data/UseDataContext";
import type {
  DataPeriod,
  SalesMetricsSummary,
} from "@/interfaces/DataInterfaces";
import { Grid2x2, Receipt, ShoppingCart, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import DataSection from "../components/DataSection";
import PeriodSelect from "../components/PeriodSelect";
import StatCard from "../components/StatCard";
import {
  CURRENT_YEAR,
  formatM2,
  formatMoney,
  formatPeriod,
  isOngoingPeriod,
} from "../components/format";

const TITLES: Record<DataPeriod["kind"], string> = {
  YEAR: "Resumen del Año",
  MONTH: "Resumen del Mes",
  ALL_TIME: "Resumen General",
};

const describe = (period: DataPeriod) => {
  if (period.kind === "ALL_TIME") return "Todas las ventas registradas";
  const label =
    period.kind === "YEAR" ? `Acumulado ${CURRENT_YEAR}` : formatPeriod(period);
  return isOngoingPeriod(period) ? `${label} hasta hoy` : label;
};

const ExtraSection = () => {
  const { getSalesMetricsSummary } = useDataContext();
  const [period, setPeriod] = useState<DataPeriod>({ kind: "YEAR" });
  const [summary, setSummary] = useState<SalesMetricsSummary | null>(null);

  // Back to the skeletons while the new period loads.
  const changePeriod = (next: DataPeriod) => {
    setSummary(null);
    setPeriod(next);
  };

  useEffect(() => {
    let ignore = false;
    getSalesMetricsSummary(period).then((data) => {
      if (!ignore) setSummary(data);
    });
    return () => {
      ignore = true;
    };
  }, [getSalesMetricsSummary, period]);

  return (
    <DataSection
      title={TITLES[period.kind]}
      description={describe(period)}
      icon={Sparkles}
      actions={<PeriodSelect value={period} onChange={changePeriod} />}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Ticket promedio ($)"
          icon={Receipt}
          value={summary && formatMoney(summary.avgTicket)}
          hint="Facturación / ventas"
        />
        <StatCard
          label="Superficie vendida"
          icon={Grid2x2}
          value={summary && formatM2(summary.surfaceM2)}
          hint={summary ? `${summary.m2InvoiceCount} ventas con m²` : undefined}
        />
        <StatCard
          label="Ventas realizadas"
          icon={ShoppingCart}
          value={summary && summary.invoiceCount.toLocaleString("es-ES")}
          hint={
            summary ? `${formatMoney(summary.revenue)} facturados` : undefined
          }
        />
      </div>
    </DataSection>
  );
};
export default ExtraSection;
