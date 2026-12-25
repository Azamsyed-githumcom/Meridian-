import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/auth.js";
import type { Product } from "@/utils/types.js";
import type { CataloguePart } from "@/utils/catalogue.js";

export type CartProduct = Product | CataloguePart;
export type CartItem = { product: CartProduct; quantity: number };

type CartContextValue = {
  items: CartItem[];
  count: number;
  has: (id: string) => boolean;
  add: (product: CartProduct, quantity?: number) => void;
  remove: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const storageKey = "meridian-sourcing-list";
const MAX_QUANTITY = 99;
const clamp = (value: number) => Math.max(1, Math.min(MAX_QUANTITY, Math.floor(Number.isFinite(value) ? value : 1)));

function readStoredItems(): CartItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .map((entry) => {
        if (entry && typeof entry === "object" && "product" in entry) {
          const item = entry as CartItem;
          return item.product ? { product: item.product, quantity: clamp(item.quantity) } : null;
        }
        // Migrate the previous cart shape, which stored bare products.
        return entry && typeof entry === "object" && "id" in entry
          ? { product: entry as Product, quantity: 1 }
          : null;
      })
      .filter((item): item is CartItem => Boolean(item));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(readStoredItems);
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const userId = user?.id ?? null;
    if (previousUserId.current && previousUserId.current !== userId) {
      setItems([]);
    }
    previousUserId.current = userId;
  }, [user?.id]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items]);

  const value = useMemo<CartContextValue>(() => {
    const add = (product: CartProduct, quantity = 1) =>
      setItems((current) => {
        const amount = clamp(quantity);
        const existing = current.find((item) => item.product.id === product.id);
        if (existing) {
          return current.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: clamp(item.quantity + amount) }
              : item,
          );
        }
        return [...current, { product, quantity: amount }];
      });

    return {
      items,
      count: items.reduce((total, item) => total + item.quantity, 0),
      has: (id) => items.some((item) => item.product.id === id),
      add,
      remove: (id) => setItems((current) => current.filter((item) => item.product.id !== id)),
      setQuantity: (id, quantity) =>
        setItems((current) =>
          current.map((item) => (item.product.id === id ? { ...item, quantity: clamp(quantity) } : item)),
        ),
      clear: () => setItems([]),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
