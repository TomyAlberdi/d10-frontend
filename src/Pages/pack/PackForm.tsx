import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { CreatePackDTO, Pack } from "@/interfaces/PackInterfaces";
import type { Product } from "@/interfaces/ProductInterfaces";
import { saleUnitLabel } from "@/lib/measure";
import { formatPrice } from "@/lib/utils";
import { AlertCircle, ArrowLeft, PackagePlus, Trash2, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import PackProductSearch from "./PackProductSearch";
import QuantityStepper from "./QuantityStepper";
import {
  formatPackDate,
  packTotal,
  parseDecimal,
  productCountLabel,
} from "./packFormat";
import type { PackProducts } from "./usePackWithProducts";

type FormItem = {
  key: number;
  productId: string;
  /** Name saved with the pack, shown when the product could not be loaded. */
  productName: string;
  /** Current catalog data, null when the product could not be loaded. */
  product: Product | null;
  /** Price saved with the pack, kept when the product could not be loaded. */
  savedPrice: number;
  quantity: string;
};

let nextKey = 0;

const toFormItems = (pack: Pack, products: PackProducts): FormItem[] =>
  pack.items.map((item) => ({
    key: nextKey++,
    productId: item.productId,
    productName: item.productName,
    product: products[item.productId] ?? null,
    savedPrice: item.priceBySaleUnit,
    quantity: String(item.quantity),
  }));

const nameOf = (item: FormItem) => item.product?.name ?? item.productName;
const priceOf = (item: FormItem) =>
  item.product?.priceBySaleUnit ?? item.savedPrice;

const quantityOf = (item: FormItem) => {
  const quantity = parseDecimal(item.quantity);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null;
};

interface PackFormProps {
  title: string;
  submitLabel: string;
  /** Pack being edited. Left out when a new one is being put together. */
  pack?: Pack;
  /** Catalog data of the products of `pack`. */
  products?: PackProducts;
  /** Saves the pack. Reporting the result and navigating away is up to it. */
  onSubmit: (dto: CreatePackDTO) => Promise<void>;
  /** Deletes the pack being edited, after asking for confirmation. */
  onDelete?: () => Promise<void>;
}

/**
 * A pack's name and its products in a single form, shared by create and
 * edit. Items are saved with the current price of their product.
 */
const PackForm = ({
  title,
  submitLabel,
  pack,
  products = {},
  onSubmit,
  onDelete,
}: PackFormProps) => {
  const navigate = useNavigate();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(pack?.name ?? "");
  const [items, setItems] = useState<FormItem[]>(() =>
    pack ? toFormItems(pack, products) : [],
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isBusy = isSubmitting || isDeleting;

  const addedIds = useMemo(
    () => new Set(items.map((item) => item.productId)),
    [items],
  );

  const total = items.reduce((sum, item) => {
    const quantity = quantityOf(item);
    return sum + (quantity === null ? 0 : quantity * priceOf(item));
  }, 0);

  // Items keep the price their product had when the pack was saved; saving
  // again brings them up to date, which changes the pack's total.
  const hasOutdatedPrices = items.some(
    (item) =>
      item.product &&
      Math.abs(item.product.priceBySaleUnit - item.savedPrice) >= 0.01,
  );

  const handleAdd = (product: Product) => {
    if (addedIds.has(product.id)) return;
    setItems((prev) => [
      ...prev,
      {
        key: nextKey++,
        productId: product.id,
        productName: product.name,
        product,
        savedPrice: product.priceBySaleUnit,
        quantity: "1",
      },
    ]);
  };

  const handleQuantityChange = (key: number, quantity: string) => {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity } : item)),
    );
  };

  const handleRemove = (key: number) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("El nombre del pack no puede estar vacío");
      nameInputRef.current?.focus();
      return;
    }
    if (items.length === 0) {
      toast.error("Agregá al menos un producto al pack");
      return;
    }
    if (items.some((item) => quantityOf(item) === null)) {
      toast.error("Todas las cantidades deben ser mayores que 0");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        items: items.map((item) => ({
          productId: item.productId,
          productName: nameOf(item),
          quantity: quantityOf(item)!,
          priceBySaleUnit: priceOf(item),
        })),
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      await onDelete();
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="h-full w-full flex justify-center items-start px-3 md:px-0 pt-4 pb-6">
      <Card className="w-full md:w-2/3 xl:max-w-4xl flex flex-col gap-6 p-4 sm:p-6">
        <header className="flex items-start gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Volver"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight">{title}</h1>
            {pack && (
              <p className="text-sm text-muted-foreground">
                Creado el {formatPackDate(pack.createdAt)}
                {formatPackDate(pack.updatedAt) !==
                  formatPackDate(pack.createdAt) &&
                  ` · Editado el ${formatPackDate(pack.updatedAt)}`}
              </p>
            )}
          </div>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <Field>
            <FieldLabel htmlFor="pack-name">Nombre</FieldLabel>
            <Input
              ref={nameInputRef}
              id="pack-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Pack baño completo"
              autoFocus={!pack}
              autoComplete="off"
            />
          </Field>

          <section className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">Productos</h2>
              {items.length > 0 && (
                <span className="text-sm text-muted-foreground">
                  {productCountLabel(items.length)}
                </span>
              )}
            </div>

            <PackProductSearch addedIds={addedIds} onAdd={handleAdd} />

            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-md border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                <PackagePlus className="size-6 opacity-50" />
                Buscá productos para armar el pack.
              </div>
            ) : (
              <ul className="divide-y rounded-md border">
                {items.map((item) => {
                  const quantity = quantityOf(item);
                  const itemName = nameOf(item);
                  return (
                    <li
                      key={item.key}
                      className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium" title={itemName}>
                          {itemName}
                        </p>
                        {item.product ? (
                          <p className="text-xs text-muted-foreground">
                            {item.product.code} · $ {formatPrice(priceOf(item))}{" "}
                            por {item.product.saleUnitType}
                            {item.product.discontinued && (
                              <span className="text-amber-600 dark:text-amber-400">
                                {" "}
                                · Eliminado del catálogo
                              </span>
                            )}
                          </p>
                        ) : (
                          <p className="flex items-center gap-1 text-xs text-destructive">
                            <AlertCircle className="size-3 shrink-0" />
                            No se encontró en el catálogo: no se agrega al
                            carrito
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <QuantityStepper
                          value={item.quantity}
                          onChange={(value) =>
                            handleQuantityChange(item.key, value)
                          }
                          disabled={isBusy}
                          aria-label={`Cantidad de ${itemName}`}
                        />
                        <span className="text-xs text-muted-foreground sm:w-16">
                          {item.product
                            ? saleUnitLabel(
                                item.product.saleUnitType,
                                quantity ?? 0,
                              )
                            : ""}
                        </span>
                        <span className="ml-auto whitespace-nowrap text-right text-sm font-medium tabular-nums sm:w-28">
                          {quantity === null
                            ? "—"
                            : `$ ${formatPrice(quantity * priceOf(item))}`}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleRemove(item.key)}
                          disabled={isBusy}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Quitar ${itemName} del pack`}
                          title="Quitar del pack"
                        >
                          <X />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="flex flex-col gap-1 rounded-lg bg-muted/50 p-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted-foreground">Total del pack</span>
              <span
                key={total}
                className="value-in inline-block text-xl font-semibold tabular-nums"
              >
                $ {formatPrice(total)}
              </span>
            </div>
            {pack && hasOutdatedPrices && (
              <p className="text-xs text-muted-foreground">
                Algunos precios cambiaron desde que se guardó el pack (total
                guardado: $ {formatPrice(packTotal(pack.items))}). Al guardar
                se actualizan a los precios actuales.
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            {onDelete ? (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={isBusy}
                className="w-full sm:w-auto"
              >
                <Trash2 />
                {isDeleting ? "Eliminando…" : "Eliminar pack"}
              </Button>
            ) : (
              <span className="hidden sm:block" />
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                disabled={isBusy}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isBusy}
                className="w-full sm:w-auto"
              >
                {isSubmitting ? "Guardando…" : submitLabel}
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default PackForm;
