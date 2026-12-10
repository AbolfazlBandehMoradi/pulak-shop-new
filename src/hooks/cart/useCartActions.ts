import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useTranslation } from '@/i18n/useTranslation';
import useCartStore from '@/stores/cartStore';
import { useLangStore } from '@/stores/languageStore';
import { addCartItem, getCart, removeCartItem, updateCartItem, type Cart, type CartItem } from '@/utils/cartApi';
import { cartQuantities, loadStock, stockIssue, stockKey, variantOptions, type StockTarget } from '@/utils/cartInventory';
import { getVariantPicker, type VariantSelection } from '@/utils/productVariants';

type AddTarget = StockTarget & {
  selection: VariantSelection;
  hasVariants: boolean;
};

export function useCartActions() {
  const client = useQueryClient();
  const lang = useLangStore((s) => s.lang);
  const { isAuthenticated, user, isLoading } = useAuth();
  const { t } = useTranslation();
  const toast = useToast();
  const isWriting = useCartStore((s) => s.isWriting);
  const cartKey = ['cart', lang, isAuthenticated ? `user:${user?.id ?? 'authenticated'}` : 'guest'];

  const publish = (cart: Cart) => {
    useCartStore.getState().setCart(cart);
    client.setQueryData(cartKey, cart);
  };

  async function verify(target: StockTarget, cart: Cart, delta: number, add?: AddTarget) {
    let variants;
    if (add) {
      variants = await client.fetchQuery(variantOptions(target.productSlug, lang));
      const productVariants = variants.filter((variant) => variant.productId === target.productId);
      if (add.hasVariants || productVariants.length) {
        const { variant } = getVariantPicker(productVariants, add.selection);
        if (!variant || variant.id !== target.variantId) return 'unavailable';
      }
    }
    const limit = await loadStock(target, lang, client, variants);
    return stockIssue(limit, (cartQuantities(cart.items).get(stockKey(target)) ?? 0) + delta);
  }

  async function write(target: StockTarget, request: () => Promise<Cart | null>) {
    const store = useCartStore.getState();
    if (isLoading || store.isWriting) return false;

    store.setWriting(true);
    try {
      await client.cancelQueries({ queryKey: cartKey, exact: true });
      const updated = await request();
      if (updated) publish(updated);
      return updated !== null;
    } catch (error) {
      const [result] = await Promise.allSettled([
        getCart(lang),
        loadStock(target, lang, client),
      ]);
      if (result.status === 'fulfilled') publish(result.value);
      else await client.invalidateQueries({ queryKey: cartKey, refetchType: 'none' });
      toast.error(result.status === 'fulfilled'
        ? (error instanceof Error ? error.message : t('stock.cartWriteFailed'))
        : t('stock.cartUnverified'));
      return false;
    } finally {
      await client.invalidateQueries({ queryKey: ['cart-stock'] });
      store.setWriting(false);
    }
  }

  function add(target: AddTarget) {
    return write(target, async () => {
      const cart = await getCart(lang);
      publish(cart);
      if (cart.items.some((line) => stockKey(line) === stockKey(target))) return null;
      const issue = await verify(target, cart, 1, target);
      if (issue) {
        toast.warning(t(issue === 'unverified' ? 'stock.unverified' : 'stock.changed'));
        return null;
      }
      return addCartItem({
        productId: target.productId,
        ...(target.variantId == null ? {} : { variantId: target.variantId }),
        quantity: 1,
      }, lang);
    });
  }

  function change(item: CartItem, delta: -1 | 1) {
    return write(item, async () => {
      const cart = delta === 1 ? await getCart(lang) : useCartStore.getState().cart;
      if (delta === 1 && cart) publish(cart);
      const line = cart?.items.find((entry) => entry.id === item.id);
      if (!cart || !line) return null;
      if (delta === 1) {
        const issue = await verify(line, cart, delta);
        if (issue) {
          toast.warning(t(issue === 'unverified' ? 'stock.unverified' : 'stock.changed'));
          return null;
        }
      }
      const quantity = line.quantity + delta;
      return quantity === 0 ? removeCartItem(line.id, lang) : updateCartItem(line.id, { quantity }, lang);
    });
  }

  return {
    isWriting,
    add,
    change,
    remove: (item: CartItem) => write(item, () => removeCartItem(item.id, lang)),
  };
}
