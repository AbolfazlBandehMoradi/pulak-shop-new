import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Trash2, Plus, Minus, Shield, Store } from 'lucide-react';
import { Button } from '@/components/ui/IconButton';
import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { localizeDigits, toPersianNumbers } from '@/utils/numberFormat';
import { useTranslation } from '@/i18n/useTranslation';
import type { CartItem as CartItemType } from '@/utils/cartApi';
import { stockIssue, type StockLimit } from '@/utils/cartInventory';
import getImageUrl from '@/utils/getImageUrl';
import { useLangStore } from '@/stores/languageStore';
import { useLocalizedPath } from '@/hooks/useLocalizedPath';
import { cn } from '@/utils/cn';
import { useState } from 'react';
import { AppModal } from '@/components/reusable-components/AppModal/AppModal';

interface CartItemProps {
  item: CartItemType;
  limit: StockLimit;
  groupQuantity: number;
  checking: boolean;
  busy: boolean;
  canEditStock: boolean;
  onChange: (delta: -1 | 1) => void;
  onRemove: () => void;
}
export function CartItem({ item, limit, groupQuantity, checking, busy, canEditStock, onChange, onRemove }: CartItemProps) {
  const currentLanguage = useLangStore((s) => s.lang);
  const dir = useLangStore((s) => s.dir);
  const localizedPath = useLocalizedPath();
  const { t } = useTranslation();
  const isRTL = dir === 'rtl';
  const languageCode = currentLanguage || 'fa';
  const isPersian = languageCode === 'fa';
  const image = item.variant?.image ?? item.productImage;
  const imageUrl = getImageUrl(image?.thumbnailPath || image?.filePath);
  const variantName = item.variantName || item.variant?.name;
  const [openConfirm, setOpenConfirm] = useState(false);
  const navigate = useNavigate();
  const issue = checking && limit === null ? null : stockIssue(limit, groupQuantity);
  const canIncreaseQuantity = !busy && !checking && canEditStock && !stockIssue(limit, groupQuantity + 1);
  const atLimit = !issue && limit != null && groupQuantity === limit;
  const productDetailsPath = localizedPath(`/products/${item.productSlug}`);

  const handleIncrease = () => {
    if (!canIncreaseQuantity) return;

    onChange(1);
  };
  const openProductDetailsConfirm = () => {
    setOpenConfirm(true);
  };

  const handleConfirmNavigation = () => {
    setOpenConfirm(false);
    navigate(productDetailsPath);
  };

  return (
    <>
      <motion.div
        className={cn('flex w-full items-center justify-between flex-wrap relative bg-color-for-layer-on-body p-4 rounded-2xl',
          issue && 'ring-1 ring-red-500 bg-red-50 dark:bg-red-900/20')}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <button
          type="button"
          className=" w-24/96 md:w-16/96 lg:w-16/96 xl:w-12/96 h-24  flex items-center border  p-2 md:p-4 rounded-xl border-gray-300 dark:border-gray-500 justify-center "
          onClick={openProductDetailsConfirm}
          aria-haspopup="dialog"
          aria-label={`${t('cart.productDetails') || 'View product details'}: ${item.productName}`}
        >
          {imageUrl ? (
            <div className="w-full h-full overflow-hidden">
              <img src={imageUrl} alt={item.productName} className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className="">
              <Store className="h-8 w-8" />
            </div>
          )}
        </button>
        <div className="w-68/96 md:w-54/96 lg:w-54/96 xl:w-62/96  ">
          <button
            type="button"
            onClick={openProductDetailsConfirm}
            className=" font-s-medium   first-text-color text-start"
            aria-haspopup="dialog"
          >
            {item.productName} {variantName && ` - ${variantName}`}
          </button>
          <div className={`flex flex-col gap-2 ${isRTL ? 'items-start' : 'items-end'}`}>
            {isRTL ? (
              // 🇮🇷 فارسی
              <div className="flex flex-col w-full items-start text-right mt-2 gap-1">
                {/* حالت تخفیف */}
                {item.unitSalePrice && item.unitDiscount > 0 ? (
                  <>
                    <div className="flex items-center justify-between md:justify-start w-full gap-2">
                      <PriceDisplay
                        currencyMode="symbol"
                        currencyClassName="w-6 h-6 text-secound dark:text-secound-400"
                        amount={item.lineFinalPrice}
                        languageCode={languageCode}
                        variant="primary"
                        className="font-s-sbold first-text-color "
                      />
                      <div className="flex items-center  gap-2">
                        <span className="first-text-color-for-paragraph text-sm relative">
                          <PriceDisplay
                            currencyMode="none"
                            amount={item.lineTotal}
                            languageCode={languageCode}
                            variant="secondary"
                          />
                          <span className="bg-color-for-red absolute h-0.5 opacity-30 rotate-15 top-2 left-0 right-0" />
                        </span>
                        <div className="bg-yellow-50 flex items-center gap-1 px-1.5 py-1 rounded">
                          <span className="text-yellow-600 text-[10px]">
                            {t('cart.specialSale') || 'Special Sale'}
                          </span>
                        </div>
                      </div>
                    </div>
                    {item.quantity > 1 && (
                      <span className="text-xs first-text-color-for-paragraph">
                        <PriceDisplay
                          amount={item.unitSalePrice} // ✅ فقط قیمت تخفیف‌خورده
                          languageCode={languageCode}
                          currencyMode="none"
                        />{' '}
                        × {toPersianNumbers(item.quantity)}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    {/* قیمت بدون تخفیف */}
                    <PriceDisplay
                      currencyMode="symbol"
                      currencyClassName="w-6 h-6 text-secound dark:text-secound-400"
                      amount={item.lineFinalPrice}
                      languageCode={languageCode}
                      variant="primary"
                      className="font-s-sbold first-text-color"
                    />

                    {/* quantity × unit */}
                    {item.quantity > 1 && (
                      <span className="text-xs first-text-color-for-paragraph">
                        <PriceDisplay
                          amount={item.unitPrice}
                          languageCode={languageCode}
                          currencyMode="none"
                        />{' '}
                        × {toPersianNumbers(item.quantity)}
                      </span>
                    )}
                  </>
                )}
              </div>
            ) : (
              // 🇬🇧 English
              <div className="flex flex-col items-start text-left gap-1">
                {/* Discount */}
                {item.unitSalePrice && item.unitDiscount > 0 ? (
                  <>
                    {/* Original price */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400 line-through">
                        <PriceDisplay
                          amount={item.lineTotal}
                          languageCode={languageCode}
                          currency={item.currencyCode}
                          currencyMode="symbol"
                          variant="secondary"
                        />
                      </span>

                      <div className="bg-yellow-50 flex items-center gap-1 px-1.5 py-1 rounded">
                        <span className="text-yellow-600 text-[10px]">
                          {t('cart.specialSale') || 'Special Sale'}
                        </span>
                      </div>
                    </div>

                    {/* Final price */}
                    <PriceDisplay
                      amount={item.lineFinalPrice}
                      languageCode={languageCode}
                      currency={item.currencyCode}
                      currencyMode="symbol"
                      variant="primary"
                      className="text-lg font-bold"
                    />

                    {/* quantity × unit */}
                    {item.quantity > 1 && (
                      <span className="text-xs text-gray-400">
                        <PriceDisplay
                          amount={item.unitSalePrice} // ✅ درست
                          languageCode={languageCode}
                          currency={item.currencyCode}
                          currencyMode="none"
                        />{' '}
                        × {item.quantity}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    {/* normal price */}
                    <PriceDisplay
                      amount={item.lineFinalPrice}
                      languageCode={languageCode}
                      currency={item.currencyCode}
                      currencyMode="symbol"
                      variant="primary"
                      className="text-lg font-bold"
                    />

                    {/* quantity × unit */}
                    {item.quantity > 1 && (
                      <span className="text-xs text-gray-400">
                        <PriceDisplay
                          amount={item.unitPrice}
                          languageCode={languageCode}
                          currency={item.currencyCode}
                          currencyMode="none"
                        />{' '}
                        × {item.quantity}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-between items-center  w-full md:w-24/96 xl:w-20/96">
          <div
            className={cn(
              'flex items-center md:py-2 rounded-lg bg-secound w-full mt-4',
              isRTL && 'flex-row-reverse',
            )}
          >
            {item.quantity === 1 ? (
              <div className="w-36/96">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onRemove}
                  aria-label={t('stock.remove')}
                  disabled={busy}
                  className="text-white w-full"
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
                  onClick={() => onChange(-1)}
                  aria-label={t('stock.decrease')}
                  disabled={busy}
                >
                  <Minus className="h-4 w-4" />
                </Button>
              </div>
            )}
            <div className="w-36/96 flex items-center justify-center">
              <span className="font-f-bold text-white">
                {isPersian ? toPersianNumbers(item.quantity) : item.quantity}{' '}
              </span>
            </div>
            <div className="w-36/96">
              <Button
                variant="ghost"
                className="w-full text-white"
                size="icon"
                onClick={handleIncrease}
                aria-label={t('stock.increase')}
                disabled={!canIncreaseQuantity}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
        {(issue || atLimit) && (
          <div role="status" className="mt-3 flex w-full flex-wrap items-center gap-2 text-xs first-text-color-red">
            <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>{t(issue ? `stock.cart.${issue}` : 'stock.atLimit', {
              quantity: limit == null ? '' : localizeDigits(limit, languageCode),
            })}</span>
            {issue && item.quantity > 1 && (
              <button type="button" className="font-s-bold underline" onClick={onRemove} disabled={busy}>
                {t('stock.remove')}
              </button>
            )}
          </div>
        )}
      </motion.div>
      <AppModal
        isOpen={openConfirm}
        onClose={() => setOpenConfirm(false)}
        icon={<Shield className="w-12 h-12 text-yellow-500" />}
        title={t('cart.confirmNavigationTitle') || 'Are you sure?'}
        description={
          t('cart.confirmNavigationDescription') || 'Do you want to go back to product details?'
        }
        buttons={[
          {
            label: t('cart.no') || 'No',
            variant: 'outline',
            onClick: () => setOpenConfirm(false),
          },
          {
            label: t('cart.yes') || 'Yes',
            variant: 'primary',
            onClick: handleConfirmNavigation,
          },
        ]}
      />
    </>
  );
}
