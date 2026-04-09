import { useContext, createContext } from 'react';
import type { Seller } from '../types';
import type { MatchedTransaction } from '../lib/transactionMatcher';

export interface AppDataContextType {
  sellers: Seller[];
  loading: boolean;
  addSeller: (seller: Omit<Seller, 'id'>) => Promise<void>;
  updateSeller: (seller: Seller) => Promise<void>;
  deleteSeller: (id: string) => Promise<void>;
  transactions: MatchedTransaction[];
  confirmMatch: (id: string, sellerId?: string) => void;
  rejectMatch: (id: string) => void;
  reassignMatch: (id: string, sellerId: string) => void;
}

export const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export function useAppData() {
  const context = useContext(AppDataContext);
  if (context === undefined) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
