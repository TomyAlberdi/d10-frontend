import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePackContext } from "@/contexts/pack/UsePackContext";
import type { Pack } from "@/interfaces/PackInterfaces";
import { formatMeasure } from "@/lib/measure";
import { formatPrice } from "@/lib/utils";
import { Boxes, CirclePlus, Search, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  formatPackDate,
  normalizeSearch,
  packTotal,
  productCountLabel,
} from "./packFormat";

/** Items listed on a tile; the rest are summed up as "y N más". */
const PREVIEW_ITEMS = 4;

const byName = (a: Pack, b: Pack) =>
  a.name.localeCompare(b.name, "es", { sensitivity: "base" });

const matchesSearch = (pack: Pack, query: string) =>
  [pack.name, ...pack.items.map((item) => item.productName)].some((text) =>
    normalizeSearch(text).includes(query),
  );

interface PackTileProps {
  pack: Pack;
  isDeleting: boolean;
  onDelete: (pack: Pack) => void;
}

const PackTile = ({ pack, isDeleting, onDelete }: PackTileProps) => {
  const navigate = useNavigate();
  const hiddenCount = pack.items.length - PREVIEW_ITEMS;

  return (
    <Card
      onClick={() => navigate(`/product/packs/${pack.id}`)}
      className="lift p-0 gap-0 cursor-pointer hover:shadow-md"
    >
      <div className="flex items-start gap-2 p-4 pb-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold" title={pack.name}>
            {pack.name}
          </h3>
          <p className="text-xs text-muted-foreground">
            {productCountLabel(pack.items.length)} · Editado el{" "}
            {formatPackDate(pack.updatedAt)}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          title="Eliminar pack"
          aria-label={`Eliminar el pack ${pack.name}`}
          disabled={isDeleting}
          className="-mr-1 -mt-1 text-muted-foreground hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(pack);
          }}
        >
          <Trash2 />
        </Button>
      </div>

      <ul className="flex-1 divide-y border-y bg-muted/40 px-4 text-sm">
        {pack.items.length === 0 && (
          <li className="py-1.5 text-muted-foreground">Sin productos</li>
        )}
        {pack.items.slice(0, PREVIEW_ITEMS).map((item, i) => (
          <li key={i} className="flex items-baseline gap-2 py-1.5">
            <span className="w-9 shrink-0 text-right font-medium tabular-nums">
              {formatMeasure(item.quantity)}
            </span>
            <span className="text-muted-foreground">×</span>
            <span className="truncate" title={item.productName}>
              {item.productName}
            </span>
          </li>
        ))}
        {hiddenCount > 0 && (
          <li className="py-1.5 pl-11 text-muted-foreground">
            y {hiddenCount} más
          </li>
        )}
      </ul>

      <div className="flex items-center justify-between gap-3 p-4 pt-3">
        <div
          className="flex flex-col"
          title="Con los precios que tenían los productos al guardar el pack"
        >
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="font-semibold tabular-nums">
            $ {formatPrice(packTotal(pack.items))}
          </span>
        </div>
        <Button
          disabled={pack.items.length === 0}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/product/packs/${pack.id}/add`);
          }}
        >
          <ShoppingCart />
          Al carrito
        </Button>
      </div>
    </Card>
  );
};

const PacksList = () => {
  const navigate = useNavigate();
  const { getAllPacks, deletePackById } = usePackContext();
  const [packs, setPacks] = useState<Pack[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    getAllPacks()
      .then((result) => {
        if (!cancelled) setPacks([...result].sort(byName));
      })
      .catch((error) => {
        toast.error("Error al cargar los packs");
        console.error(error);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // getAllPacks is recreated on every render of the pack context.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (pack: Pack) => {
    if (!window.confirm(`¿Eliminar el pack “${pack.name}”?`)) return;
    setDeletingId(pack.id);
    try {
      await deletePackById(pack.id);
      setPacks((prev) => prev.filter((p) => p.id !== pack.id));
      toast.success("Pack eliminado");
    } catch (error) {
      toast.error("Error al eliminar el pack");
      console.error(error);
    } finally {
      setDeletingId(null);
    }
  };

  const query = normalizeSearch(search.trim());
  const visiblePacks = query
    ? packs.filter((pack) => matchesSearch(pack, query))
    : packs;

  return (
    // Full height, so a short list starts at the top instead of being centered.
    <div className="min-h-[calc(100dvh-4rem)] md:min-h-[calc(100dvh-6.5rem)] flex flex-col gap-4 p-2 md:px-5 md:py-0">
      <header className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-1 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Boxes className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-tight">Packs</h1>
            <p className="text-sm text-muted-foreground">
              {isLoading
                ? "Cargando…"
                : query
                  ? `${visiblePacks.length} de ${packs.length} packs`
                  : `${packs.length} ${packs.length === 1 ? "pack" : "packs"}`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {packs.length > 0 && (
            <div className="relative flex-1 md:w-72 md:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar pack o producto"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
                aria-label="Buscar packs"
              />
            </div>
          )}
          <Button onClick={() => navigate("/product/packs/create")}>
            <CirclePlus />
            Nuevo pack
          </Button>
        </div>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : packs.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
          <Boxes className="size-10 text-muted-foreground/40" />
          <div>
            <p className="font-medium">Todavía no hay packs</p>
            <p className="text-sm text-muted-foreground">
              Un pack junta productos que se venden juntos para cargarlos al
              carrito de una vez.
            </p>
          </div>
          <Button onClick={() => navigate("/product/packs/create")}>
            <CirclePlus />
            Crear el primer pack
          </Button>
        </Card>
      ) : visiblePacks.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
          <Search className="size-10 text-muted-foreground/40" />
          <p className="text-muted-foreground">
            Ningún pack coincide con “{search.trim()}”
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visiblePacks.map((pack) => (
            <PackTile
              key={pack.id}
              pack={pack}
              isDeleting={deletingId === pack.id}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default PacksList;
