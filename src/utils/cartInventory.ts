import type { QueryClient } from '@tanstack/react-query';
import type { CartItem } from './cartApi';
import { getProductInventory, getProductVariants, type ProductInventory, type ProductVariant } from './shopApi';

export type StockTarget = Pick<CartItem, 'productId' | 'productSlug' | 'variantId'>;
export type StockLimit = number | null;

export function stockKey({ productId, variantId }: StockTarget) {
  return variantId == null ? String(productId) : `${productId}:${variantId}`;
}

export function cartQuantities(items: CartItem[]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    const key = stockKey(item);
    quantities.set(key, (quantities.get(key) ?? 0) + item.quantity);
  }
  return quantities;
}

export function stockLimit(rows: ProductInventory[] | undefined): StockLimit {
  if (!Array.isArray(rows) || !rows.length ||
      rows.some((row) => typeof row?.trackInventory !== 'boolean')) return null;

  const tracked = rows.filter((row) => row.trackInventory);
  if (tracked.some((row) => typeof row.allowBackorders !== 'boolean')) return null;
  if (!tracked.length || tracked.some((row) => row.allowBackorders)) return Infinity;
  if (tracked.some((row) => !Number.isFinite(row.availableQuantity))) return null;

  return tracked.reduce((total, row) => total + Math.max(0, row.availableQuantity), 0);
}

export function stockIssue(limit: StockLimit, quantity: number) {
  if (limit === null) return 'unverified';
  if (quantity > limit) return limit === 0 ? 'unavailable' : 'insufficient';
  return null;
}

export function productStockLimit(rows: ProductInventory[] | undefined) {
  return stockLimit(rows?.filter((row) => row?.variantId == null));
}

export function variantOptions(slug: string, lang: string) {
  return {
    queryKey: ['product-variants', slug, lang],
    queryFn: async () => {
      const variants = await getProductVariants(slug, lang);
      if (!Array.isArray(variants) || variants.some((variant) =>
        !Number.isInteger(variant?.id) || !Number.isInteger(variant.productId) ||
        typeof variant.isActive !== 'boolean')) throw new Error('Invalid variants response');
      return variants;
    },
    retry: false as const,
  };
}

export function inventoryOptions(slug: string, lang: string) {
  return {
    queryKey: ['product-inventory', slug, lang],
    queryFn: async () => {
      const rows = await getProductInventory(slug, lang);
      if (!Array.isArray(rows)) throw new Error('Invalid inventory response');
      return rows;
    },
    retry: false as const,
  };
}

export async function loadStock(
  target: StockTarget, lang: string, client: QueryClient, variants?: ProductVariant[],
): Promise<StockLimit> {
  try {
    if (!target.productSlug) return null;

    if (target.variantId != null) {
      const currentVariants = variants ?? await client.fetchQuery<ProductVariant[]>(
        variantOptions(target.productSlug, lang),
      );
      const variant = currentVariants.find(({ id, productId }) =>
        id === target.variantId && productId === target.productId);
      if (!variant?.isActive) return 0;
      if (!Array.isArray(variant.inventory) || variant.inventory.length) return stockLimit(variant.inventory);
    }

    const rows = await client.fetchQuery(inventoryOptions(target.productSlug, lang));
    return productStockLimit(rows);
  } catch (error) {
    return (error as { status?: number })?.status === 404 ? 0 : null;
  }
}

export async function loadCartStock(items: CartItem[], lang: string, client: QueryClient) {
  const targets = new Map(items.map((item) => [stockKey(item), item]));
  const entries = await Promise.all([...targets].map(async ([key, target]) =>
    [key, await loadStock(target, lang, client)] as const));
  return new Map(entries);
}

export function validateCartStock(items: CartItem[], limits: Map<string, StockLimit>) {
  const quantities = cartQuantities(items);
  let unverified = false;
  for (const [key, quantity] of quantities) {
    const issue = stockIssue(limits.get(key) ?? null, quantity);
    if (issue === 'unavailable' || issue === 'insufficient') return 'conflict';
    if (issue === 'unverified') unverified = true;
  }
  return unverified ? 'unverified' : 'valid';
}
