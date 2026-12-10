import { motion } from 'framer-motion';
import { ShoppingCart, Plus, Minus, Trash2 } from 'lucide-react';
import { Button as IconButton } from '@/components/ui/IconButton';
import { Button } from '@/components/ui/Button';
import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { useTranslation } from '@/i18n/useTranslation';
import { toPersianNumbers } from '@/utils/numberFormat';
import { cn } from '@/utils/cn';
import type { ProductDetail, ProductPrice } from '@/utils/shopApi';
import { useLangStore } from '@/stores/languageStore';
import { useLocalizedNavigate } from '@/hooks/useLocalizedNavigate';
import RemainingTime from '@/components/ui/RemainingTime';
import { resolveProductSaleOffer } from '@/utils/productOffer';
import type { PurchaseControls } from './ProductPurchaseOptions';

interface MobileStickyBarProps {
  product: ProductDetail | null;
  purchase: PurchaseControls;
  currentPrice: ProductPrice | null;
  languageCode?: string;
  selectedVariant: number | null;
}

export function MobileStickyBar({
  product,
  purchase,
  currentPrice,
  languageCode,
  selectedVariant,
}: MobileStickyBarProps) {
  const { t } = useTranslation();
  const navigate = useLocalizedNavigate();
  const dir = useLangStore((s) => s.dir);
  const isRTL = dir === 'rtl';
  const isPersian = languageCode === 'fa';

  const { cartItem, busy, canIncrease, options, availability } = purchase;
  const localQuantity = cartItem?.quantity;
  const saleOffer = resolveProductSaleOffer({
    product: selectedVariant === null ? product : null,
    currentPrice,
    selectedVariant,
    languageCode,
  });
  const saleEndDate = saleOffer.saleEndDate;
  const showSalePrice = saleOffer.showSalePrice;

  return (
    <motion.div
      className="fixed inset-x-0 bottom-0 z-[30] border-t border-gray-200/70 bg-color-for-layer-on-body px-4 pt-3 shadow-dark-sm lg:hidden"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.75rem)' }}
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        {options}
        <div className="rounded-2xl border border-first/10 bg-first/5 p-3">
          {availability}
          <div className="flex flex-col gap-3">
            {currentPrice && (
              <div className={cn('flex flex-col', isRTL && 'items-end')}>
                {showSalePrice && saleOffer.salePrice && saleOffer.regularPrice ? (
                  <>
                    <div className="mb-1 flex w-full flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-third/15 px-2 py-0.5 text-[0.65rem] font-s-bold text-third">
                        {t('product.specialOffer') || 'Special Offer'}
                      </span>
                      {saleOffer.discountPercent ? (
                        <span className="rounded-full bg-secound px-2 py-0.5 text-[0.65rem] font-s-bold text-white">
                          {isPersian
                            ? toPersianNumbers(saleOffer.discountPercent)
                            : saleOffer.discountPercent}
                          %
                        </span>
                      ) : null}
                    </div>
                    <span className="relative w-fit text-xs first-text-color-for-paragraph-low after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-current after:content-['']">
                      <PriceDisplay amount={saleOffer.regularPrice} languageCode={languageCode} />
                    </span>
                    <span className="text-lg font-s-sbold first-text-color">
                      <PriceDisplay amount={selectedVariant === null ? saleOffer.salePrice : currentPrice.displayPrice} languageCode={languageCode} />
                    </span>
                    {saleEndDate && (
                      <div className="mt-2 w-full max-w-xs">
                        <RemainingTime expireDate={saleEndDate} />
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-lg font-s-sbold first-text-color">
                    <PriceDisplay amount={selectedVariant === null ? currentPrice.price : currentPrice.displayPrice} languageCode={languageCode} />
                  </span>
                )}
              </div>
            )}

              {/* Quantity / Add-to-Cart */}
              {cartItem ? (
                <div className={cn('flex items-center gap-2', isRTL && 'flex-row-reverse')}>
                  <div className="flex flex-1 items-center rounded-xl border border-gray-300/60 bg-color-for-layer-on-body">
                    {localQuantity === 1 ? (
                      <IconButton
                        variant="ghost"
                        size="icon"
                        onClick={purchase.remove}
                        aria-label={t('stock.remove')}
                        disabled={busy}
                        className="first-text-color-red"
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    ) : (
                      <IconButton
                        variant="ghost"
                        size="icon"
                        onClick={purchase.decrease}
                        aria-label={t('stock.decrease')}
                        disabled={busy}
                      >
                        <Minus className="h-4 w-4" />
                      </IconButton>
                    )}

                    <span className="flex-1 px-3 text-center font-s-sbold first-text-color">
                      {isPersian ? toPersianNumbers(cartItem.quantity) : cartItem.quantity}
                    </span>

                    <IconButton
                      variant="ghost"
                      size="icon"
                      onClick={purchase.increase}
                      aria-label={t('stock.increase')}
                      disabled={!canIncrease}
                    >
                      <Plus className="h-4 w-4" />
                    </IconButton>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-xl bg-color-for-layer-on-body px-3 text-xs first-text-color"
                    onClick={() => navigate('/cart')}
                  >
                    {t('cart.viewCart') || 'View Cart'}
                  </Button>
                </div>
              ) : (
                <Button
                  size="md"
                  className="w-full bg-secound text-white hover:bg-secound-600"
                  disabled={!canIncrease}
                  onClick={purchase.add}
                >
                  <ShoppingCart className={cn('h-5 w-5', isRTL ? 'ml-2' : 'mr-2')} />
                  {t('product.addToCart') || 'Add to Cart'}
                </Button>
              )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
