import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { Seller } from '../types';
import type { MatchedTransaction } from '../lib/transactionMatcher';
import { useAuth } from './AuthContext';

// ── Context type ─────────────────────────────────────────────────────────────
interface AppDataContextType {
  // Sellers
  sellers: Seller[];
  addSeller:    (data: Omit<Seller, 'id' | 'createdAt'>) => void;
  updateSeller: (seller: Seller) => void;
  deleteSeller: (id: string) => void;

  // Transactions
  transactions: MatchedTransaction[];
  addTransactions:    (txs: MatchedTransaction[]) => void;
  confirmMatch:       (id: string, sellerId: string) => void;
  rejectMatch:        (id: string) => void;
  reassignMatch:      (id: string, sellerId: string) => void;
}

const AppDataContext = createContext<AppDataContextType | null>(null);

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch { /* ignore */ }
  return fallback;
}

// ── Provider ─────────────────────────────────────────────────────────────────
export function AppDataProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid;

  const [sellers, setSellers] = useState<Seller[]>(() =>
    uid ? load(`app_sellers_${uid}`, []) : [],
  );
  const [transactions, setTransactions] = useState<MatchedTransaction[]>(() =>
    uid ? load(`app_transactions_${uid}`, []) : [],
  );

  // Recarrega dados ao trocar de usuário
  useEffect(() => {
    setSellers(uid ? load(`app_sellers_${uid}`, []) : []);
    setTransactions(uid ? load(`app_transactions_${uid}`, []) : []);
  }, [uid]);

  // Persiste apenas quando autenticado
  useEffect(() => {
    if (uid) localStorage.setItem(`app_sellers_${uid}`, JSON.stringify(sellers));
  }, [sellers, uid]);

  useEffect(() => {
    if (uid) localStorage.setItem(`app_transactions_${uid}`, JSON.stringify(transactions));
  }, [transactions, uid]);

  // ── Seller operations ────────────────────────────────────────────────────
  const addSeller = (data: Omit<Seller, 'id' | 'createdAt'>) =>
    setSellers(prev => [...prev, { ...data, id: Date.now().toString(), createdAt: new Date() }]);

  const updateSeller = (seller: Seller) =>
    setSellers(prev => prev.map(s => s.id === seller.id ? seller : s));

  const deleteSeller = (id: string) =>
    setSellers(prev => prev.filter(s => s.id !== id));

  // ── Transaction operations ───────────────────────────────────────────────
  const addTransactions = (txs: MatchedTransaction[]) =>
    setTransactions(prev => [...txs, ...prev]);

  const confirmMatch = (id: string, sellerId: string) => {
    const seller = sellers.find(s => s.id === sellerId);
    setTransactions(prev => prev.map(t =>
      t.id === id
        ? { ...t, matchStatus: 'matched', matchType: 'manual', matchedSellerId: sellerId, matchedSellerName: seller?.name, candidateSellers: undefined }
        : t,
    ));
  };

  const rejectMatch = (id: string) =>
    setTransactions(prev => prev.map(t =>
      t.id === id
        ? { ...t, matchStatus: 'unmatched', matchedSellerId: undefined, matchedSellerName: undefined, candidateSellers: undefined }
        : t,
    ));

  const reassignMatch = (id: string, sellerId: string) => confirmMatch(id, sellerId);

  return (
    <AppDataContext.Provider value={{
      sellers, addSeller, updateSeller, deleteSeller,
      transactions, addTransactions, confirmMatch, rejectMatch, reassignMatch,
    }}>
      {children}
    </AppDataContext.Provider>
  );
}
