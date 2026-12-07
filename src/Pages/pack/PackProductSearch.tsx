import { Input } from "@/components/ui/input";
import { useProductContext } from "@/contexts/product/UseProductContext";
import type { Product } from "@/interfaces/ProductInterfaces";
import { cn, formatPrice } from "@/lib/utils";
import { Check, Loader2, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";

const SEARCH_DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;
const RESULT_COUNT = 8;

interface PackProductSearchProps {
  /** Products already in the pack: listed as added and not offered again. */
  addedIds: ReadonlySet<string>;
  onAdd: (product: Product) => void;
}

/**
 * Catalog search to add products to a pack. Enter adds the first result that
 * is not in the pack yet, so a product can be added without the mouse.
 */
const PackProductSearch = ({ addedIds, onAdd }: PackProductSearchProps) => {
  const { listProducts } = useProductContext();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  // Query the results belong to; they stay listed while the next one loads.
  const [resultsQuery, setResultsQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const trimmedQuery = query.trim();
  const isActive = trimmedQuery.length >= MIN_QUERY_LENGTH;
  const isStale = isSearching || resultsQuery !== trimmedQuery;

  useEffect(() => {
    if (trimmedQuery.length < MIN_QUERY_LENGTH) return;
    let cancelled = false;
    const timeout = setTimeout(() => {
      setIsSearching(true);
      listProducts(trimmedQuery, 0, RESULT_COUNT)
        .then((result) => {
          if (cancelled) return;
          setResults(result.content);
          setResultsQuery(trimmedQuery);
        })
        .catch(() => {
          if (cancelled) return;
          setResults([]);
          setResultsQuery(trimmedQuery);
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
    // listProducts is recreated on every render of the product context.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmedQuery]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      // The search lives inside the pack form: Enter must not submit it.
      e.preventDefault();
      // Only from results of what is typed now, not of an earlier query.
      const first =
        isActive && !isStale && results.find((p) => !addedIds.has(p.id));
      if (first) onAdd(first);
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      setQuery("");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar por código, nombre o fabricante"
          aria-label="Buscar producto para agregar"
          className="pl-8 pr-8"
        />
        {isSearching && (
          <Loader2 className="absolute right-2.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>

      {isActive && results.length > 0 && (
        <ul
          className={cn(
            "divide-y overflow-hidden rounded-md border transition-opacity",
            isStale && "opacity-60",
          )}
        >
          {results.map((product) => {
            const isAdded = addedIds.has(product.id);
            return (
              <li key={product.id}>
                <button
                  type="button"
                  onClick={() => onAdd(product)}
                  disabled={isAdded}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors cursor-pointer hover:bg-accent disabled:cursor-default disabled:hover:bg-transparent outline-none focus-visible:bg-accent"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-sm font-medium",
                        isAdded && "text-muted-foreground",
                      )}
                    >
                      {product.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[product.code, product.providerName, product.dimensions]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <span className="shrink-0 text-right text-sm tabular-nums">
                    $ {formatPrice(product.priceBySaleUnit)}
                    <span className="block text-xs text-muted-foreground">
                      por {product.saleUnitType}
                    </span>
                  </span>
                  {isAdded ? (
                    <span className="flex w-20 shrink-0 items-center justify-end gap-1 text-xs text-muted-foreground">
                      <Check className="size-3.5" />
                      Agregado
                    </span>
                  ) : (
                    <span className="flex w-20 shrink-0 items-center justify-end gap-1 text-xs font-medium">
                      <Plus className="size-3.5" />
                      Agregar
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {isActive && !isStale && results.length === 0 && (
        <p className="px-1 text-sm text-muted-foreground">
          No se encontraron productos para “{trimmedQuery}”.
        </p>
      )}
    </div>
  );
};

export default PackProductSearch;
