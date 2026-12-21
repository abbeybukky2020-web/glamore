import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'glamore_wishlist_v1';
const WishlistContext = createContext(null);

function readWishlist() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id && item.slug) : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(readWishlist);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items]);

  const has = useCallback((productId) => items.some((item) => item.id === productId), [items]);

  const toggle = useCallback((product) => {
    let added = false;
    setItems((previous) => {
      const exists = previous.some((item) => item.id === product.id);
      if (exists) {
        added = false;
        return previous.filter((item) => item.id !== product.id);
      }
      added = true;
      return [
        {
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          compareAtPrice: product.compareAtPrice ?? null,
          image: product.images?.[0]?.url || '',
          totalStock: product.totalStock ?? 0,
          category: product.category,
        },
        ...previous,
      ];
    });
    return added;
  }, []);

  const remove = useCallback((productId) => {
    setItems((previous) => previous.filter((item) => item.id !== productId));
  }, []);

  const value = useMemo(() => ({ items, count: items.length, has, toggle, remove }), [items, has, toggle, remove]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used inside a WishlistProvider');
  return context;
}
