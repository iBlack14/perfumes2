"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  priceCents: number;
  variantId: string | null;
  variantName: string | null;
  quantity: number;
  maxStock: number;
};

export type CartInput = Omit<CartItem, "key" | "quantity"> & { quantity?: number };

type CartContextValue = {
  items: CartItem[];
  hydrated: boolean;
  count: number;
  subtotal: number;
  add: (item: CartInput) => void;
  remove: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  has: (productId: string) => boolean;
};

const STORAGE_KEY = "fragnifique-cart-v1";

const CartContext = createContext<CartContextValue | null>(null);

function sanitize(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is CartItem => {
      return Boolean(
        item &&
          typeof item === "object" &&
          typeof (item as CartItem).productId === "string" &&
          typeof (item as CartItem).name === "string" &&
          typeof (item as CartItem).priceCents === "number" &&
          typeof (item as CartItem).quantity === "number",
      );
    })
    .map((item) => ({
      ...item,
      quantity: Math.max(1, Math.min(20, Math.trunc(item.quantity))),
      maxStock: Math.max(0, Math.trunc(item.maxStock ?? 1)),
    }))
    .filter((item) => item.maxStock > 0);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setItems(sanitize(JSON.parse(stored)));
    } catch {
      /* almacenamiento no disponible */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* almacenamiento no disponible */
    }
  }, [items, hydrated]);

  const add = useCallback((input: CartInput) => {
    const quantity = Math.max(1, Math.trunc(input.quantity ?? 1));
    const key = `${input.productId}:${input.variantId ?? "base"}`;
    setItems((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) {
        return current.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: Math.min(item.maxStock, item.quantity + quantity),
                maxStock: input.maxStock,
              }
            : item,
        );
      }
      return [
        ...current,
        {
          ...input,
          key,
          quantity: Math.min(Math.max(1, quantity), Math.max(1, input.maxStock)),
        },
      ];
    });
  }, []);

  const remove = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      current
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.max(1, Math.min(item.maxStock, Math.trunc(quantity))) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((total, item) => total + item.quantity, 0);
    const subtotal = items.reduce((total, item) => total + item.priceCents * item.quantity, 0);
    return {
      items,
      hydrated,
      count,
      subtotal,
      add,
      remove,
      setQuantity,
      clear,
      has: (productId: string) => items.some((item) => item.productId === productId),
    };
  }, [items, hydrated, add, remove, setQuantity, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart debe usarse dentro de CartProvider");
  return context;
}
