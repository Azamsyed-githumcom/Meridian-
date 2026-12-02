import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Product } from "@/utils/types.js";

type CartContextValue = {
  items: Product[];
  add: (product: Product) => void;
  remove: (id: string) => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const storageKey = "meridian-sourcing-list";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Product[]>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) ?? "[]") as Product[]; } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(items)); }, [items]);
  const value = useMemo(() => ({
    items,
    add: (product: Product) => setItems((current) => current.some((item) => item.id === product.id) ? current : [...current, product]),
    remove: (id: string) => setItems((current) => current.filter((item) => item.id !== id)),
  }), [items]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
