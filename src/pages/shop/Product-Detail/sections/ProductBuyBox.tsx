import { motion } from 'framer-motion';
import {
  ShoppingCart,
  Shield,
  Truck,
  Minus,
  Plus,
  Store,
  Award,
  Trash2,
  Star,
  MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/IconButton';
import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/i18n/useTranslation';
import { toPersianNumbers } from '@/utils/numberFormat';
import type { ProductDetail, ProductPrice } from '@/utils/shopApi';
import { useLangStore } from '@/stores/languageStore';
import { Link } from 'react-router-dom';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import RemainingTime from '@/components/ui/RemainingTime';
import { resolveProductSaleOffer } from '@/utils/productOffer';
import type { PurchaseControls } from './ProductPurchaseOptions';

interface ProductBuyBoxProps {
  product?: ProductDetail | null;
  purchase: PurchaseControls;
  loading?: boolean;
  selectedVariant: number | null;
  currentPrice: ProductPrice | null;
  languageCode: string;
  className?: string;
  children?: React.ReactNode; // <--- این خط رو اضافه کن
  isCompact?: boolean;
}

export function ProductBuyBox({
  product,
  loading,
  selectedVariant,
  currentPrice,
  purchase,
  languageCode,
  className,
  isCompact = false,
  children,
}: ProductBuyBoxProps) {
  const { t } = useTranslation();
  const dir = useLangStore((s) => s.dir);
  const isRTL = dir == 'rtl';
  const isPersian = languageCode === 'fa';
  const localizedPath = useLocalizedPath();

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
  const discountPercent = saleOffer.discountPercent;

  if (loading || !product) {
    return (
      <div className="lg:sticky lg:top-4 lg:self-start">
        <div className="border rounded-lg shadow-sm bg-background p-6 space-y-6">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('lg:sticky lg:top-24 lg:self-start')}>
      <motion.div
        className={cn(
          'relative rounded-xl bg-first/5 p-4 sm:p-6',
          saleOffer.isTimedOffer &&
            'border border-third/25 bg-third/10 shadow-[0_18px_45px_rgba(194,86,45,0.12)]',
          className,
        )}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {!isCompact && (
          <>
            <div className="space-y-6 rounded-lg bg-color-for-layer-on-body p-4">
              {product.vendorName && (
                <div className="flex items-center justify-between ">
                  <span className="flex items-center gap-1 ">
                    <Store className="h-4 w-4 text-first" strokeWidth={1} />
                    <span className="text-sm first-text-color-for-paragraph ">
                      {t('product.seller') || 'Seller'}
                    </span>
                  </span>
                  <span className="text-sm text-first">{product.vendorName}</span>
                </div>
              )}
              <div className="flex items-center justify-between ">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Star className="h-4 w-4 text-first" strokeWidth={1} />
                  <span className="text-sm first-text-color-for-paragraph ">
                    {t('product.rating') || 'Seller'}
                  </span>
                </span>
                <span className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        'h-4 w-4',
                        product.averageRating && i < Math.round(product.averageRating)
                          ? 'fill-yellow-400 text-yellow-400 dark:fill-yellow-500 dark:text-yellow-500'
                          : 'text-gray-300 dark:text-gray-600',
                      )}
                    />
                  ))}
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between ">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <MessageCircle className="h-4 w-4 text-first" strokeWidth={1} />
                    <span className="text-sm first-text-color-for-paragraph ">
                      {t('product.reviews')}
                    </span>
                  </span>
                  <span className="text-sm text-first">
                    {product.reviewCount && product.reviewCount > 0
                      ? `${product.reviewCount} ${t('product.reviews') || 'reviews'}`
                      : '0 نظر'}
                  </span>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between ">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Award className="h-4 w-4 text-first" strokeWidth={1} />
                    <span className="text-sm first-text-color-for-paragraph ">
                      {t('product.brand')}
                    </span>
                  </span>
                  {product.brand && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-first">{product.brand?.name || '-'}</span>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between ">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Shield className="h-4 w-4 text-first" strokeWidth={1} />
                    <span className="text-sm first-text-color-for-paragraph ">
                      {t('product.warranty')}
                    </span>
                  </span>
                  {product.hasWarranty && product.warrantyType && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-first">{product.warrantyType}</span>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between ">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Truck className="h-4 w-4 text-first" strokeWidth={1} />
                    <span className="text-sm first-text-color-for-paragraph ">
                      {t('product.shippingMethod')}
                    </span>
                  </span>
                  {product.postalMethod && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-first">{product.postalMethod}</span>
                    </div>
                  )}
                </div>
              </div>

              {availability}
            </div>
          </>
        )}

        <div>
            {options}
            {isCompact && availability}
            {currentPrice && (
              <div className={cn('', isRTL && 'text-right')}>
                {showSalePrice && saleOffer.salePrice && saleOffer.regularPrice ? (
                  <div className='py-4' >
                    {!isCompact && (
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-third/15 px-3 py-1 text-xs font-s-bold text-third">
                          {t('product.specialOffer') || 'Special Offer'}
                        </span>
                        {discountPercent ? (
                          <span className="rounded-full bg-secound px-3 py-1 text-xs font-s-bold text-white">
                            {isPersian ? toPersianNumbers(discountPercent) : discountPercent}%{' '}
                            {t('product.discountBadge') || 'Discount'}
                          </span>
                        ) : null}
                      </div>
                    )}
                    <div
                      className={cn('justify-between flex my-2 flex-wrap', isRTL && 'items-end')}
                    >
                      <span
                        className={cn(
                          "relative text-xl font-s-sbold first-text-color-for-paragraph-low after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-current after:content-['']",
                          isRTL && 'text-left',
                        )}
                      >
                        <PriceDisplay amount={saleOffer.regularPrice} languageCode={languageCode} />
                      </span>
                      <span className={cn('flex items-center', isRTL && '')}>
                        <span className="relative text-2xl font-s-sbold first-text-color">
                          <PriceDisplay amount={selectedVariant === null ? saleOffer.salePrice : currentPrice.displayPrice} languageCode={languageCode} />
                        </span>
                      </span>
                    </div>
                    {saleEndDate && !isCompact && (
                      <div className="mt-3 rounded-xl border border-first/10 bg-color-for-layer-on-body p-3">
                        <p className="mb-2 text-xs font-s-medium first-text-color-for-paragraph-low">
                          {t('product.offerEndsIn') || 'Offer ends in'}
                        </p>
                        <RemainingTime expireDate={saleEndDate} />
                      </div>
                    )}
                    <div>
                      {!isCompact && discountPercent ? (
                        <motion.div
                          className={cn(
                            'absolute -right-4 -top-4 flex h-7 w-7 items-center justify-center rounded-sm bg-third text-white',
                          )}
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{
                            opacity: 1,
                            scale: 1,
                          }}
                          transition={{
                            delay: 0.2,
                            type: 'spring',
                            stiffness: 260,
                            damping: 20,
                          }}
                        >
                          <div className="soft-blink absolute -right-1 -top-1 h-2 w-2 rounded-full bg-third" />
                          <span className="text-sm leading-none">
                            {isPersian
                              ? toPersianNumbers(discountPercent ?? 0)
                              : (discountPercent ?? 0)}
                            %
                          </span>
                        </motion.div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <span className={cn('flex items-center my-2', isRTL && '')}>
                    <span className="text-2xl first-text-color relative font-s-sbold">
                      <PriceDisplay amount={selectedVariant === null ? currentPrice.price : currentPrice.displayPrice} languageCode={languageCode} />
                    </span>
                  </span>
                )}
              </div>
            )}
            {cartItem ? (
              <div className="flex justify-between flex-wrap">
                <div
                  className={cn(
                    'flex items-center py-2 rounded-lg bg-secound w-48/96',
                    isRTL && 'flex-row-reverse',
                  )}
                >
                  {localQuantity === 1 ? (
                    <div className="w-36/96">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={purchase.remove}
                        aria-label={t('stock.remove')}
                        disabled={busy}
                        className="text-white w-full "
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="w-36/96">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-full text-white"
                        onClick={purchase.decrease}
                        aria-label={t('stock.decrease')}
                        disabled={busy}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  <div className="w-36/96 flex items-center justify-center">
                    <span className="font-f-bold text-white">
                      {isPersian ? toPersianNumbers(cartItem.quantity) : cartItem.quantity}
                    </span>
                  </div>
                  <div className="w-36/96">
                    <Button
                      variant="ghost"
                      className="w-full text-white"
                      size="icon"
                      onClick={purchase.increase}
                      aria-label={t('stock.increase')}
                      disabled={!canIncrease}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <Link
                  to={localizedPath('/cart')}
                  className={cn(
                    'flex items-end flex-col justify-center gap-1 w-48/96',
                    isRTL && ' ',
                  )}
                >
                  <span className="flex gap-1 text-xs">
                    <span>{localQuantity}</span>
                    <span>{t('product.number')}</span>
                    <span>{t('product.Incart')}</span>
                  </span>
                  <span className="flex text-sm text-first  ">{t('product.view')}</span>
                </Link>
              </div>
            ) : (
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  size="lg"
                  className="w-full text-white font-s-bold text-lg gap-2 bg-secound"
                  disabled={!canIncrease}
                  onClick={purchase.add}
                >
                  {t('product.addToCart') || 'Add to Cart'}
                  <ShoppingCart className={cn('h-5 w-5', isRTL ? 'ml-2' : 'mr-2')} />
                </Button>
              </motion.div>
            )}
        </div>
        {children}
      </motion.div>
    </div>
  );
}
