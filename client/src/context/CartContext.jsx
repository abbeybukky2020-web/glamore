import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSocketEvent } from '../hooks/useSocketEvent';

const STORAGE_KEY = 'glamore_cart_v1';
const CartContext = createContext(null);

function readStoredCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => item && item.key && item.productId && item.variantId && Number(item.quantity) > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);
  const [isOpen, setIsOpen] = useState(false);
  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable — cart simply won't persist */
    }
  }, [items]);

  // Live inventory: keep cart lines in sync with stock changes from any device.
  const handleInventory = useCallback((payload) => {
    if (!payload?.productId) return;
    setItems((previous) => {
      let changed = false;
      let next = previous;

      if (payload.deleted) {
        next = previous.filter((item) => item.productId !== payload.productId);
        return next.length === previous.length ? previous : next;
      }

      const variantMap = new Map((payload.variants || []).map((variant) => [variant.id, variant.stock]));
      next = previous.map((item) => {
        if (item.productId !== payload.productId) return item;
        const stock = variantMap.get(item.variantId);
        if (stock === undefined) return item;
        const maxStock = Math.max(0, stock);
        const quantity = maxStock > 0 ? Math.min(item.quantity, maxStock) : item.quantity;
        if (maxStock === item.maxStock && quantity === item.quantity) return item;
        changed = true;
        return { ...item, maxStock, quantity };
      });
      return changed ? next : previous;
    });
  }, []);

  useSocketEvent('inventory:update', handleInventory);

  // Keep the bag in sync across tabs of the same browser.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) setItems(readStoredCart());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addItem = useCallback((product, variant, quantity = 1) => {
    const stock = Number(variant.stock) || 0;
    if (stock <= 0) return { ok: false, reason: 'out-of-stock' };

    const key = `${product.id}:${variant.id}`;
    const price = variant.effectivePrice ?? variant.price ?? product.price;
    let result = { ok: true, quantity };

    setItems((previous) => {
      const existing = previous.find((item) => item.key === key);
      const desired = (existing?.quantity || 0) + quantity;
      const nextQuantity = Math.min(desired, stock);
      result = { ok: true, quantity: nextQuantity, capped: desired > stock, stock };

      const line = {
        key,
        productId: product.id,
        variantId: variant.id,
        slug: product.slug,
        name: product.name,
        image: product.images?.[0]?.url || '',
        category: product.category,
        optionName: product.optionName || '',
        variantLabel: variant.label,
        price,
        compareAtPrice: product.compareAtPrice ?? null,
        quantity: nextQuantity,
        maxStock: stock,
      };

      if (existing) {
        return previous.map((item) => (item.key === key ? { ...line, quantity: nextQuantity } : item));
      }
      return [...previous, line];
    });

    return result;
  }, []);

  const updateQuantity = useCallback((key, quantity) => {
    setItems((previous) =>
      previous.map((item) => {
        if (item.key !== key) return item;
        const max = item.maxStock > 0 ? item.maxStock : 1;
        const next = Math.max(1, Math.min(Number(quantity) || 1, max));
        return { ...item, quantity: next };
      })
    );
  }, []);

  const removeItem = useCallback((key) => {
    setItems((previous) => previous.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const derived = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const hasStockIssues = items.some((item) => item.maxStock <= 0 || item.quantity > item.maxStock);
    const outOfStockItems = items.filter((item) => item.maxStock <= 0);
    return { count, subtotal, hasStockIssues, outOfStockItems };
  }, [items]);

  const value = useMemo(
    () => ({ items, addItem, updateQuantity, removeItem, clearCart, isOpen, openDrawer, closeDrawer, ...derived }),
    [items, addItem, updateQuantity, removeItem, clearCart, isOpen, openDrawer, closeDrawer, derived]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside a CartProvider');
  return context;
}
