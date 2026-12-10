import { motion } from 'framer-motion';
import { ShoppingCart, ArrowLeft, Package, ShoppingBag, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PriceDisplay } from '@/components/ui/PriceDisplay';
import { CartItem } from './sections/CartItem';
import { CartSummary } from './sections/CartSummary';
import useCartStore from '@/stores/cartStore';
import { useTranslation } from '@/i18n/useTranslation';
import { useLocalizedNavigate } from '@/hooks/useLocalizedNavigate';
import CheckoutStepper from '@/components/reusable-components/CheckoutStepper/CheckoutStepper';
import { useLangStore } from '@/stores/languageStore';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useCart from '@/hooks/cart/useCart';
import { useCartActions } from '@/hooks/cart/useCartActions';
import { cartQuantities, loadCartStock, stockKey, validateCartStock } from '@/utils/cartInventory';

const Cart = () => {
  const navigate = useLocalizedNavigate();
  const { cart } = useCartStore();
  const cartQuery = useCart();
  const actions = useCartActions();
  const client = useQueryClient();
  const { t } = useTranslation();
  const currentLanguage = useLangStore((s) => s.lang);
  const dir = useLangStore((s) => s.dir);
  const isRTL = dir === 'rtl';
  const effectiveLangCode = currentLanguage || 'fa';
  const showMobileContinueBar = Boolean(cart && cart.items.length > 0);
  const items = cart?.items ?? [];
  const stock = useQuery({
    queryKey: ['cart-stock', effectiveLangCode, items.map((item) => [stockKey(item), item.productSlug])],
    queryFn: () => loadCartStock(items, effectiveLangCode, client),
    enabled: items.length > 0,
  });
  const limits = stock.data ?? new Map();
  const quantities = cartQuantities(items);
  const validation = validateCartStock(items, limits);
  const checking = cartQuery.isPending || cartQuery.isFetching || (items.length > 0 && stock.isFetching);
  const needsRetry = cartQuery.isError || (!checking &&
    items.some((item) => limits.get(stockKey(item)) == null));
  const checkoutDisabled = !items.length || checking || needsRetry || actions.isWriting || validation !== 'valid';

  function handleCheckout() {
    if (!checkoutDisabled && !useCartStore.getState().isWriting) navigate('/checkout');
  }

  function retryStock() {
    void Promise.all([cartQuery.refetch(), ...(items.length ? [stock.refetch()] : [])]);
  }

  return (
    <main className="page-container page-section">
      <CheckoutStepper currentStep={1} />
      <div className="mb-6">
        <div className="flex items-center justify-between  gap-3 mb-2">
          <div className="flex items-center gap-3">
            <div>
              <h1 className=" font-s-bold first-text-color text-xl ">
                {t('cart.yourShoppingCart') || 'Your Shopping Cart'}
              </h1>
              {cart && cart.items.length > 0 && (
                <p className="  first-text-color   flex items-center gap-1 mt-1">
                  <Package className="h-4 w-4" />
                  <span>
                    {cart.items.length} {t('cart.shipment') || 'shipment'}
                  </span>
                </p>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate(`/products`)}
            className="bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400"
          >
            <ArrowLeft className={`h-4 w-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {t('common.back') || 'Back'}
          </Button>
        </div>
      </div>

      {checking && <p role="status" className="mb-4 text-sm first-text-color">{t('stock.checking')}</p>}
      {needsRetry && (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-2 text-sm first-text-color">
          <span>{t(cartQuery.isError ? 'stock.cartUnverified' : 'stock.unverified')}</span>
          <Button variant="outline" size="sm" disabled={checking || actions.isWriting}
            onClick={retryStock}>{t('common.retry')}</Button>
        </div>
      )}

      {!cart || cart.items.length === 0 ? (
        // Empty cart
        cartQuery.isSuccess ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-12"
        >
          <div className="flex flex-col items-center gap-4">
            <div className="p-6 bg-linear-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 rounded-full mb-2">
              <ShoppingCart className="h-24 w-24 text-gray-400 dark:text-gray-600" />
            </div>
            <h2 className="text-2xl first-text-color-for-paragraph font-s-bold mb-2">
              {t('cart.emptyCart') || 'Your cart is empty'}
            </h2>
            <p className="font-f-light mb-6 first-text-color-for-paragraph max-w-md">
              {t('cart.emptyCartMessage') || 'Add some products to your cart to get started.'}
            </p>
            <Button
              onClick={() => navigate(`/products`)}
              className="bg-linear-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-lg"
              size="lg"
            >
              <ShoppingBag className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
              {t('cart.continueShopping') || 'Continue Shopping'}
              <ArrowRight className={`h-5 w-5 ${isRTL ? 'mr-2 rotate-180' : 'ml-2'}`} />
            </Button>
          </div>
        </motion.div>
        ) : null
      ) : (
        // Cart with items
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Main Column - Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <CartItem
                  item={item}
                  limit={limits.get(stockKey(item)) ?? null}
                  groupQuantity={quantities.get(stockKey(item)) ?? item.quantity}
                  checking={checking}
                  busy={actions.isWriting}
                  canEditStock={cartQuery.isSuccess}
                  onChange={(delta) => void actions.change(item, delta)}
                  onRemove={() => void actions.remove(item)}
                />
              </motion.div>
            ))}
          </div>

          {/* Sidebar - Order Summary */}
          <div className="lg:col-span-4">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="sticky top-24"
            >
              <CartSummary
                cart={cart}
                languageCode={effectiveLangCode}
                onCheckout={handleCheckout}
                checkoutDisabled={checkoutDisabled}
              />
            </motion.div>
          </div>
        </motion.div>
      )}

      {showMobileContinueBar && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed inset-x-3 z-[40] lg:hidden"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 5.8rem)' }}
        >
          <div className="rounded-2xl border border-first/15 bg-color-for-layer-on-body p-3 shadow-dark-sm backdrop-blur-xl">
            <div
              className={`mb-3 flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <span className="text-xs first-text-color-for-paragraph">
                {t('cart.cartTotal') || 'Cart Total'}
              </span>
              <span className="text-lg font-s-bold text-first">
                <PriceDisplay amount={cart?.total} languageCode={effectiveLangCode} />
              </span>
            </div>
            <Button
              onClick={handleCheckout}
              disabled={checkoutDisabled}
              className="w-full bg-first text-white hover:bg-first-600"
              size="lg"
            >
              {t('checkout.continue') || 'Continue'}
              <ArrowRight className={`h-5 w-5 ${isRTL ? 'mr-2 rotate-180' : 'ml-2'}`} />
            </Button>
          </div>
        </motion.div>
      )}
    </main>
  );
};

export default Cart;
