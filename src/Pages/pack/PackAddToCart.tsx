import DiscountPercentPicker from "@/components/invoice/DiscountPercentPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCartContext } from "@/contexts/cart/UseCartContext";
import type { CartProduct } from "@/interfaces/CartInterfaces";
import type { Pack } from "@/interfaces/PackInterfaces";
import type { Product } from "@/interfaces/ProductInterfaces";
import {
  canSellByMeasure,
  formatMeasure,
  roundMeasure,
  saleUnitLabel,
} from "@/lib/measure";
import { cn, formatPrice } from "@/lib/utils";
import { AlertCircle, ArrowLeft, ShoppingCart } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import QuantityStepper from "./QuantityStepper";
import { parseDecimal, productCountLabel } from "./packFormat";
import {
  usePackWithProducts,
  type PackProducts,
} from "./usePackWithProducts";

/** A pack item as it is about to go to the cart. */
type Line = {
  /** Position of the item in the pack. */
  key: number;
  product: Product;
  /** Lines left out are not added this time; the pack is not changed. */
  included: boolean;
  quantity: string;
  /** Discount percentage over the line, as typed. */
  discount: string;
};

const quantityOf = (line: Line) => {
  const quantity = parseDecimal(line.quantity);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null;
};

const percentOf = (line: Line) => {
  const percent = parseDecimal(line.discount);
  return Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
};

/** "12,5" for 12.5, and "" for no discount. */
const percentText = (percent: number) =>
  percent > 0 ? String(Number(percent.toFixed(2))).replace(".", ",") : "";

const toCartProduct = (line: Line): CartProduct => {
  const { product } = line;
  const quantity = quantityOf(line)!;
  const rawSubtotal = quantity * product.priceBySaleUnit;
  const individualDiscount = rawSubtotal * (percentOf(line) / 100);
  return {
    id: product.id,
    name: product.name,
    measureType: product.measureType,
    priceByMeasureUnit: product.priceByMeasureUnit,
    measureUnitQuantity: roundMeasure(quantity * product.measurePerSaleUnit),
    saleUnitType: product.saleUnitType,
    priceBySaleUnit: product.priceBySaleUnit,
    dimensions: product.dimensions,
    saleUnitQuantity: quantity,
    individualDiscount,
    subtotal: Math.max(0, rawSubtotal - individualDiscount),
    measurePerSaleUnit: product.measurePerSaleUnit,
  };
};

interface PackCartFormProps {
  pack: Pack;
  products: PackProducts;
}

/**
 * Adds the products of a pack to the cart at their current price. Quantities
 * and discounts can be changed for this sale only, and lines left out.
 */
const PackCartForm = ({ pack, products }: PackCartFormProps) => {
  const navigate = useNavigate();
  const { cart, addProduct } = useCartContext();

  const [lines, setLines] = useState<Line[]>(() =>
    pack.items.flatMap((item, index) => {
      const product = products[item.productId];
      return product
        ? [
            {
              key: index,
              product,
              included: true,
              quantity: String(item.quantity),
              discount: "",
            },
          ]
        : [];
    }),
  );
  // Last discount applied to every line from the picker.
  const [packPercent, setPackPercent] = useState(0);

  const missingItems = pack.items.filter((item) => !products[item.productId]);
  const cartProductIds = useMemo(
    () => new Set(cart.products.map((p) => p.id)),
    [cart.products],
  );

  const includedLines = lines.filter((line) => line.included);
  let rawTotal = 0;
  let total = 0;
  for (const line of includedLines) {
    const quantity = quantityOf(line);
    if (quantity === null) continue;
    const raw = quantity * line.product.priceBySaleUnit;
    rawTotal += raw;
    total += raw * (1 - percentOf(line) / 100);
  }
  const discountTotal = rawTotal - total;

  const updateLine = (key: number, changes: Partial<Line>) => {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, ...changes } : line)),
    );
  };

  const applyDiscountToAll = (percent: number) => {
    setPackPercent(percent);
    setLines((prev) =>
      prev.map((line) => ({ ...line, discount: percentText(percent) })),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (includedLines.length === 0) {
      toast.error("Elegí al menos un producto para agregar al carrito");
      return;
    }
    if (includedLines.some((line) => quantityOf(line) === null)) {
      toast.error("Todas las cantidades deben ser mayores que 0");
      return;
    }

    includedLines.forEach((line) => addProduct(toCartProduct(line)));
    const count = includedLines.length;
    toast(
      `${productCountLabel(count)} ${count === 1 ? "agregado" : "agregados"} al carrito`,
      {
        action: {
          label: "Ver carrito",
          onClick: () => navigate("/cart"),
        },
      },
    );
    navigate("/product/packs");
  };

  return (
    <div className="h-full w-full flex justify-center items-start px-3 md:px-0 pt-4 pb-6">
      <Card className="w-full md:max-w-2xl flex flex-col gap-6 p-4 sm:p-6">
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
            <h1 className="text-2xl font-bold leading-tight">
              Agregar al carrito
            </h1>
            <p className="text-sm text-muted-foreground">
              Pack “{pack.name}” · {productCountLabel(pack.items.length)}
            </p>
          </div>
        </header>

        {missingItems.length > 0 && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>
              {missingItems.length === 1
                ? "Un producto no se pudo cargar y no se va a agregar: "
                : `${missingItems.length} productos no se pudieron cargar y no se van a agregar: `}
              {missingItems.map((item) => item.productName).join(", ")}.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {lines.length === 0 ? (
            <p className="rounded-md border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
              Ningún producto del pack está disponible.
            </p>
          ) : (
            <ul className="divide-y rounded-md border">
              {lines.map((line) => {
                const { product } = line;
                const quantity = quantityOf(line);
                const percent = percentOf(line);
                const raw =
                  quantity === null ? null : quantity * product.priceBySaleUnit;
                const isShortOfStock =
                  quantity !== null && product.stock.quantity < quantity;
                const quantityId = `quantity-${line.key}`;
                return (
                  <li
                    key={line.key}
                    className={cn(
                      "flex gap-3 p-3 transition-colors sm:p-4",
                      !line.included && "bg-muted/40",
                    )}
                  >
                    <Checkbox
                      checked={line.included}
                      onCheckedChange={(checked) =>
                        updateLine(line.key, { included: checked === true })
                      }
                      aria-label={`Agregar ${product.name}`}
                      className="mt-1"
                    />
                    <div
                      className={cn(
                        "flex min-w-0 flex-1 flex-col gap-2 transition-opacity",
                        !line.included && "opacity-50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <label
                            htmlFor={quantityId}
                            className="block font-medium line-clamp-2 break-words"
                          >
                            {product.name}
                          </label>
                          <p className="text-xs text-muted-foreground">
                            {product.code} · ${" "}
                            {formatPrice(product.priceBySaleUnit)} por{" "}
                            {product.saleUnitType} ·{" "}
                            <span
                              className={cn(
                                isShortOfStock &&
                                  "font-medium text-amber-600 dark:text-amber-400",
                              )}
                              title={
                                isShortOfStock
                                  ? "No alcanza el stock para esta cantidad"
                                  : undefined
                              }
                            >
                              Stock {formatMeasure(product.stock.quantity)}
                            </span>
                          </p>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          {raw !== null && percent > 0 && (
                            <p className="text-xs text-muted-foreground line-through">
                              $ {formatPrice(raw)}
                            </p>
                          )}
                          <p className="font-semibold">
                            {raw === null
                              ? "—"
                              : `$ ${formatPrice(raw * (1 - percent / 100))}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="flex items-center gap-2">
                          <QuantityStepper
                            id={quantityId}
                            value={line.quantity}
                            onChange={(value) =>
                              updateLine(line.key, { quantity: value })
                            }
                            disabled={!line.included}
                          />
                          <span className="text-xs text-muted-foreground">
                            {saleUnitLabel(product.saleUnitType, quantity ?? 0)}
                            {quantity !== null &&
                              canSellByMeasure(product) &&
                              ` = ${formatMeasure(
                                roundMeasure(
                                  quantity * product.measurePerSaleUnit,
                                ),
                              )} ${product.measureType}`}
                          </span>
                        </div>
                        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          Descuento
                          <Input
                            type="text"
                            inputMode="decimal"
                            value={line.discount}
                            onChange={(e) =>
                              updateLine(line.key, { discount: e.target.value })
                            }
                            onFocus={(e) => e.target.select()}
                            placeholder="0"
                            disabled={!line.included}
                            className="h-8 w-16 text-right tabular-nums"
                          />
                          %
                        </label>
                      </div>

                      {(cartProductIds.has(product.id) ||
                        product.discontinued) && (
                        <div className="flex flex-wrap gap-1">
                          {cartProductIds.has(product.id) && (
                            <Badge
                              variant="secondary"
                              title="Se va a agregar como otra línea del carrito"
                            >
                              Ya está en el carrito
                            </Badge>
                          )}
                          {product.discontinued && (
                            <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                              Eliminado del catálogo
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {lines.length > 0 && (
            <div className="flex flex-col gap-4 rounded-lg bg-muted/50 p-4">
              <DiscountPercentPicker
                label="Mismo descuento para todos los productos"
                percent={packPercent}
                onChange={applyDiscountToAll}
              />
              <div className="flex flex-col gap-1 text-sm">
                {discountTotal > 0.005 && (
                  <>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span className="tabular-nums">
                        $ {formatPrice(rawTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Descuentos</span>
                      <span className="tabular-nums">
                        − $ {formatPrice(discountTotal)}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex items-baseline justify-between">
                  <span className="text-base font-medium">Total</span>
                  <span
                    key={total}
                    className="value-in inline-block text-xl font-semibold tabular-nums"
                  >
                    $ {formatPrice(total)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={includedLines.length === 0}
              className="w-full sm:w-auto"
            >
              <ShoppingCart />
              {includedLines.length === lines.length
                ? "Agregar al carrito"
                : `Agregar ${productCountLabel(includedLines.length)}`}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const PackAddToCart = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pack, products, isLoading } = usePackWithProducts(id);

  if (isLoading) {
    return (
      <div className="h-full w-full flex justify-center items-start px-3 md:px-0 pt-4">
        <Card className="w-full md:max-w-2xl flex flex-col gap-6 p-4 sm:p-6">
          <Skeleton className="h-8 w-56" />
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
          <Skeleton className="h-32 w-full" />
        </Card>
      </div>
    );
  }

  if (!pack) {
    return (
      <div className="p-6 flex flex-col items-start gap-3">
        <p className="text-muted-foreground">Pack no encontrado</p>
        <Button variant="outline" onClick={() => navigate("/product/packs")}>
          Volver a packs
        </Button>
      </div>
    );
  }

  return <PackCartForm key={pack.id} pack={pack} products={products} />;
};

export default PackAddToCart;
