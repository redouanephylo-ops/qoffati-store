import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

interface CustomerContextValue {
  phone: string | null;
  signIn: (phone: string) => void;
  signOut: () => void;
  walletBalance: number | null;
  setWalletBalance: (b: number | null) => void;
}

const CustomerContext = createContext<CustomerContextValue | null>(null);

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [phone, setPhone] = useState<string | null>(
    () => localStorage.getItem('goufti-phone')
  );
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  const signIn = useCallback((p: string) => {
    localStorage.setItem('goufti-phone', p);
    setPhone(p);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem('goufti-phone');
    setPhone(null);
    setWalletBalance(null);
  }, []);

  return (
    <CustomerContext.Provider
      value={{ phone, signIn, signOut, walletBalance, setWalletBalance }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer(): CustomerContextValue {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer must be used within CustomerProvider');
  return ctx;
}
