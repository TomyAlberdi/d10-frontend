import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type ChangeEntry = {
  /** Section of the system the change belongs to. */
  area: string;
  description: string;
};

type Release = {
  /** `YYYY-MM-DD` of the update. */
  date: string;
  changes: ChangeEntry[];
};

/**
 * Written by hand on every update: replace the date and the changes with the
 * ones of the new update, keeping each description user-facing.
 */
const LATEST_RELEASE: Release = {
  date: "2026-12-07",
  changes: [
    {
      area: "Caja",
      description:
        "Las transacciones de caja pueden tener etiquetas, todas las que hagan falta. Se asignan al cargar o editar una transacción (escribiendo un nombre nuevo se crea la etiqueta ahí mismo) y se administran en Caja > Etiquetas.",
    },
    {
      area: "Caja",
      description:
        "Los cobros de las ventas se etiquetan solos como \"Venta\". La lista de transacciones se puede filtrar por una o varias etiquetas: muestra las que tengan alguna de ellas.",
    },
    {
      area: "Caja",
      description:
        "Una transacción se puede eliminar desde su ventana de edición. Antes de confirmar se muestra cómo queda el monto de la caja.",
    },
    {
      area: "Ventas",
      description:
        "En la búsqueda de ventas, el filtro de fechas trae todas las ventas del período (antes podían faltar las más viejas), la búsqueda por texto no distingue mayúsculas ni acentos, y \"Sin retirar\" también se aplica al buscar por texto.",
    },
    {
      area: "Ventas",
      description:
        "Borrar la cantidad de un producto al editar una venta ya no deja la venta con errores, y no se puede guardar una venta con un producto en 0.",
    },
    {
      area: "Productos",
      description:
        "Nueva página de Packs: se buscan por nombre del pack o de sus productos y se muestran en tarjetas. Al agregar un pack al carrito, el descuento se elige con los botones del carrito, se pueden dejar productos afuera y se ve el stock de cada uno.",
    },
    {
      area: "Datos",
      description:
        "El Resumen del Año y los Productos Más Vendidos se pueden ver por un mes del año o de todos los tiempos. Se quitaron las tarjetas y gráficos de precio por m2.",
    },
    {
      area: "Datos",
      description:
        "Ingresos Mensuales, en modo transacciones, muestra también los dólares recibidos cada mes.",
    },
  ],
};

const formatDate = (date: string) => {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
};

export function HomeChangelog() {
  return (
    <Card className="p-5 md:p-6 flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold">Novedades</h2>
        <p className="text-sm text-muted-foreground">
          Cambios de la última actualización ({formatDate(LATEST_RELEASE.date)}).
        </p>
      </div>
      <ul className="stagger-in flex flex-col gap-3 max-h-80 overflow-y-auto">
        {LATEST_RELEASE.changes.map((change, i) => (
          <li
            key={i}
            className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 rounded-lg border p-3"
          >
            <Badge
              variant="secondary"
              className="shrink-0 sm:w-24 justify-center"
            >
              {change.area}
            </Badge>
            <p className="text-sm">{change.description}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
