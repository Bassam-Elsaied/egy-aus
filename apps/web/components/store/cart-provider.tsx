'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Product } from '@/lib/types';

const KEY = 'egy-aus-quote';

type CartContextValue = {
  cart: Record<string, number>;
  count: number;
  total: number;
  open: boolean;
  setOpen: (open: boolean) => void;
  add: (id: string) => void;
  adjust: (id: string, change: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, number>;
      const next: Record<string, number> = {};
      for (const product of products) {
        if (Number.isSafeInteger(saved[product.id]) && saved[product.id] > 0) next[product.id] = saved[product.id];
      }
      setCart(next);
    } catch {
      setCart({});
    }
  }, [products]);

  const persist = (next: Record<string, number>) => {
    setCart(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore quota errors */
    }
  };

  const value = useMemo<CartContextValue>(() => {
    const count = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
    const total = products.reduce((sum, product) => sum + (cart[product.id] || 0) * product.price, 0);
    return {
      cart,
      count,
      total,
      open,
      setOpen,
      add: (id) => persist({ ...cart, [id]: (cart[id] || 0) + 1 }),
      adjust: (id, change) => {
        const amount = (cart[id] || 0) + change;
        const next = { ...cart };
        if (amount > 0) next[id] = amount;
        else delete next[id];
        persist(next);
      },
      clear: () => persist({}),
    };
  }, [cart, open, products]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('CartProvider missing');
  return value;
}

export function selectedItems(products: Product[], cart: Record<string, number>) {
  return products.filter((product) => cart[product.id]);
}
