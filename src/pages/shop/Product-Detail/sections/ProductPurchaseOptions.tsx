import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import type { useProductDetails } from '@/hooks/useProductDetails';
import { localizeDigits } from '@/utils/numberFormat';
import type { CartItem } from '@/utils/cartApi';
import { cn } from '@/utils/cn';

export interface PurchaseControls {
  cartItem: CartItem | undefined;
  busy: boolean;
  canIncrease: boolean;
  add: () => void;
  increase: () => void;
  decrease: () => void;
  remove: () => void;
  options: ReactNode;
  availability: ReactNode;
}

export function ProductVariantPicker({
  picker, disabled, sku,
}: {
  picker: ReturnType<typeof useProductDetails>['picker'];
  disabled: boolean;
  sku?: string;
}) {
  const { t } = useTranslation();
  if (!picker.groups.length) return null;

  return (
    <div className="max-lg:max-h-[min(42dvh,18rem)] space-y-3 overflow-y-auto p-1 text-sm lg:pt-3">
      {picker.groups.map((group) => (
        <fieldset key={group.id} disabled={disabled || !group.enabled} className="min-w-0">
          <legend className="mb-1.5 font-s-medium first-text-color">{group.label}</legend>
          <div className="flex flex-wrap gap-2">
            {group.options.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={group.selectedId === option.id}
                onClick={() => picker.choose(group.id, option.id)}
                className={cn(
                  'min-h-11 max-w-full rounded-xl border px-3 py-1.5 text-start text-xs first-text-color',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-first disabled:opacity-50',
                  group.selectedId === option.id
                    ? 'border-first bg-first/10 font-s-bold'
                    : 'border-first/20 bg-color-for-layer-on-body hover:border-first',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {sku && <p className="first-text-color-for-paragraph">{t('stock.sku')} <bdi>{sku}</bdi></p>}
    </div>
  );
}

export function ProductAvailability({
  message, quantity, lang, retry, busy,
}: {
  message: string;
  quantity?: number;
  lang: string;
  retry?: () => void;
  busy: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg bg-color-for-layer-on-body p-2 text-xs first-text-color">
      <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>{t(message, { quantity: quantity == null ? '' : localizeDigits(quantity, lang) })}</span>
      {retry && <button type="button" className="font-s-bold text-first underline" disabled={busy}
        onClick={retry}>{t('common.retry')}</button>}
    </div>
  );
}
