import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProductDetail, type ProductPrice } from '@/utils/shopApi';
import { inventoryOptions, productStockLimit, stockLimit, variantOptions } from '@/utils/cartInventory';
import { getVariantPicker } from '@/utils/productVariants';

export function useProductDetails(slug: string | undefined, lang: string) {
  const key = JSON.stringify([slug, lang]);
  const [storedSelection, setSelection] = useState({ key, options: new Map<number, number>() });
  const selection = storedSelection.key === key ? storedSelection.options : new Map<number, number>();
  const detail = useQuery({
    queryKey: ['product-detail', slug, lang],
    queryFn: () => getProductDetail(slug!, lang),
    enabled: !!slug,
    staleTime: 1000 * 60 * 5,
  });
  const product = detail.data?.product ?? null;
  const variantsQuery = useQuery({ ...variantOptions(slug ?? '', lang), enabled: !!slug });
  const variants = variantsQuery.data?.filter((variant) => variant.productId === product?.id) ?? [];
  const hasVariants = Boolean(variants.length || product?.variants?.length ||
    detail.data?.selectedVariantId != null ||
    /^(variable|variant|configurable)$/i.test(product?.productType ?? ''));
  const { groups, variant, invalid } = getVariantPicker(variants, selection);
  const needsProductInventory = !hasVariants || variant?.inventory?.length === 0;
  const inventoryQuery = useQuery({
    ...inventoryOptions(slug ?? '', lang),
    enabled: Boolean(product && variantsQuery.isSuccess && needsProductInventory),
  });
  const limit = variantsQuery.isError ? null : needsProductInventory
    ? (inventoryQuery.isError ? null : productStockLimit(inventoryQuery.data))
    : stockLimit(variant?.inventory);
  const defaultPrice = detail.data?.pricing.current ?? null;
  const variantPrices = Array.isArray(variant?.prices) ? variant.prices : [];
  const usablePrice = (price: ProductPrice) =>
    (!defaultPrice?.currencyCode || price.currencyCode === defaultPrice.currencyCode) &&
    Number.isFinite(price.displayPrice);
  const localizedPrice = (price: ProductPrice) => price.languageCode?.toLowerCase() === lang.toLowerCase();
  const variantPrice = variantPrices.find((price) => localizedPrice(price) && usablePrice(price));
  const resolvedPrice = variant && detail.data?.pricing.byVariant[variant.id];
  const productPrice = product?.prices?.find((price) => price.variantId == null &&
    localizedPrice(price) && (!defaultPrice?.currencyCode || price.currencyCode === defaultPrice.currencyCode));
  const fallback = productPrice && {
    ...productPrice,
    displayPrice: productPrice.displayPrice ??
      (productPrice.isSaleActive ? productPrice.salePrice ?? productPrice.price : productPrice.price),
  };
  const currentPrice = variant
    ? variantPrice ?? (resolvedPrice && usablePrice(resolvedPrice) ? resolvedPrice : null)
      ?? (fallback && usablePrice(fallback) ? fallback : null)
    : defaultPrice;

  function choose(attributeId: number, optionId: number) {
    const index = groups.findIndex((group) => group.id === attributeId);
    const group = groups[index];
    if (!group?.enabled || !group.options.some((option) => option.id === optionId)) return;
    if (group.selectedId === optionId) return;

    const options = new Map<number, number>();
    for (const { id, selectedId } of groups.slice(0, index)) {
      if (selectedId != null) options.set(id, selectedId);
    }
    options.set(attributeId, optionId);
    setSelection({ key, options });
  }

  async function retryStock() {
    await Promise.all([
      variantsQuery.refetch(),
      ...(needsProductInventory ? [inventoryQuery.refetch()] : []),
    ]);
  }

  return {
    product,
    loading: detail.isLoading,
    error: detail.error,
    variant,
    currentPrice,
    limit,
    hasVariants,
    stockLoading: variantsQuery.isPending || (needsProductInventory && inventoryQuery.isPending),
    stockFailed: variantsQuery.isError || (needsProductInventory && inventoryQuery.isError),
    retryStock,
    picker: { groups, invalid, selection, choose },
  };
}
