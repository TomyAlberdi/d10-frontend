import { usePackContext } from "@/contexts/pack/UsePackContext";
import { useProductContext } from "@/contexts/product/UseProductContext";
import type { Pack } from "@/interfaces/PackInterfaces";
import type { Product } from "@/interfaces/ProductInterfaces";
import { useEffect, useState } from "react";

/** Catalog product of each pack item, null when it could not be loaded. */
export type PackProducts = Record<string, Product | null>;

interface PackWithProducts {
  pack: Pack | null;
  products: PackProducts;
  isLoading: boolean;
}

/**
 * Loads a pack together with the current catalog data of its products: the
 * pack only keeps their name and the price they had when it was saved.
 */
export function usePackWithProducts(id: string | undefined): PackWithProducts {
  const { getPackById } = usePackContext();
  const { getProductById } = useProductContext();
  const [state, setState] = useState<PackWithProducts>({
    pack: null,
    products: {},
    isLoading: true,
  });

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      let pack: Pack | null = null;
      const products: PackProducts = {};
      try {
        pack = await getPackById(id);
        if (pack) {
          const ids = [...new Set(pack.items.map((item) => item.productId))];
          const loaded = await Promise.all(
            ids.map((productId) =>
              getProductById(productId).catch(() => null),
            ),
          );
          ids.forEach((productId, i) => {
            products[productId] = loaded[i];
          });
        }
      } catch (error) {
        console.error("Error loading pack:", error);
      }
      if (!cancelled) setState({ pack, products, isLoading: false });
    };

    load();
    return () => {
      cancelled = true;
    };
    // The context functions are recreated on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return state;
}
