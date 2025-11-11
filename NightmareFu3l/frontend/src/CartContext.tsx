import React, { createContext, useContext, useEffect, useState } from 'react';

export type CartItem = {
  id: string;
  name: string;
  price: number;
  img?: string;
  qty: number;
};

type CartContextType = {
  cart: CartItem[];
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
  remove: (id: string) => void;
  updateQty: (id: string, qty: number) => void;
  clear: () => void;
  subtotal: () => number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('nf_cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('nf_cart', JSON.stringify(cart));
  }, [cart]);

  function add(item: Omit<CartItem, 'qty'>, qty = 1) {
    setCart((c) => {
      const found = c.find((x) => x.id === item.id);
      if (found) return c.map((x) => (x.id === item.id ? { ...x, qty: x.qty + qty } : x));
      return [...c, { ...item, qty }];
    });
  }

  function remove(id: string) {
    setCart((c) => c.filter((x) => x.id !== id));
  }

  function updateQty(id: string, qty: number) {
    setCart((c) => c.map((x) => (x.id === id ? { ...x, qty } : x)));
  }

  function clear() {
    setCart([]);
  }

  function subtotal() {
    return cart.reduce((s, i) => s + i.price * i.qty, 0);
  }

  return (
    <CartContext.Provider value={{ cart, add, remove, updateQty, clear, subtotal }}>
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
