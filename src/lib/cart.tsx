import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { CartItem } from './types';

interface CartContextValue {
  items: CartItem[];
  subtotal: number;
  count: number;
  addItem: (item: CartItem) => void;
  removeItem: (key: string) => void;
  updateAmount: (key: string, amount: number) => void;
  clear: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('goufti-cart');
      if (saved) setItems(JSON.parse(saved));
    } catch {
      // ignore corrupted storage
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('goufti-cart', JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((p) => p.key === item.key);
      if (existing) {
        return prev.map((p) =>
          p.key === item.key
            ? {
                ...p,
                quantity_value:
                  p.mode === 'piece'
                    ? p.quantity_value + item.quantity_value
                    : p.quantity_value,
                amount:
                  p.mode === 'piece'
                    ? p.amount + item.amount
                    : p.amount,
              }
            : p
        );
      }
      return [...prev, item];
    });
    setIsOpen(true);
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((p) => p.key !== key));
  }, []);

  const updateAmount = useCallback((key: string, amount: number) => {
    setItems((prev) =>
      prev
        .map((p) => (p.key === key ? { ...p, amount: Math.max(0, amount) } : p))
        .filter((p) => p.amount > 0)
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.amount, 0),
    [items]
  );
  const count = items.length;

  return (
    <CartContext.Provider
      value={{
        items,
        subtotal,
        count,
        addItem,
        removeItem,
        updateAmount,
        clear,
        isOpen,
        openCart,
        closeCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
