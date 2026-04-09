import { useState, useEffect, type ReactNode, useCallback } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './useAuth';
import type { Seller } from '../types';
import type { MatchedTransaction } from '../lib/transactionMatcher';
import { AppDataContext } from './useAppData';
import {
  fetchTransactions,
  saveTransactionDoc,
} from '../lib/firestoreService';

export default function AppDataProvider({ children }: { children: ReactNode }) {
  const { appUser, loading: authLoading } = useAuth();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [transactions, setTransactions] = useState<MatchedTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const getSellersCollection = useCallback(() => {
    if (!appUser) return null;
    return collection(db, 'users', appUser.uid, 'sellers');
  }, [appUser]);

  useEffect(() => {
    const coll = getSellersCollection();
    if (!coll) {
      setSellers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = onSnapshot(coll, (snap) => {
      const docs: Seller[] = snap.docs.map(d => ({ id: d.id, ...d.data() } as Seller));
      setSellers(docs);
      setLoading(false);
    }, (err) => {
      console.error('Snapshot error:', err);
      setSellers([]);
      setLoading(false);
    });

    return unsub;
  }, [getSellersCollection]);

  useEffect(() => {
    if (!appUser) {
      setTransactions([]);
      return;
    }
    fetchTransactions(appUser.uid)
      .then(setTransactions)
      .catch(err => console.error('fetchTransactions error:', err));
  }, [appUser]);

  const addSeller = async (sellerData: Omit<Seller, 'id'>) => {
    const coll = getSellersCollection();
    if (!coll) throw new Error('User not authenticated');
    await addDoc(coll, sellerData);
  };

  const updateSeller = async (sellerData: Seller) => {
    const coll = getSellersCollection();
    if (!coll) throw new Error('User not authenticated');
    const { id, ...data } = sellerData;
    await updateDoc(doc(coll, id), data);
  };

  const deleteSeller = async (sellerId: string) => {
    const coll = getSellersCollection();
    if (!coll) throw new Error('User not authenticated');
    await deleteDoc(doc(coll, sellerId));
  };

  const confirmMatch = (id: string, _sellerId?: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      const updated: MatchedTransaction = { ...t, matchStatus: 'matched', matchType: 'manual' };
      if (appUser) saveTransactionDoc(appUser.uid, updated).catch(console.error);
      return updated;
    }));
  };

  const rejectMatch = (id: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      const updated: MatchedTransaction = {
        ...t,
        matchStatus: 'unmatched',
        matchedSellerId: undefined,
        matchedSellerName: undefined,
        confidence: undefined,
        candidateSellers: undefined,
      };
      if (appUser) saveTransactionDoc(appUser.uid, updated).catch(console.error);
      return updated;
    }));
  };

  const reassignMatch = (id: string, sellerId: string) => {
    const seller = sellers.find(s => s.id === sellerId);
    if (!seller) return;
    setTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      const updated: MatchedTransaction = {
        ...t,
        matchStatus: 'matched',
        matchType: 'manual',
        matchedSellerId: sellerId,
        matchedSellerName: seller.name,
        confidence: 1,
      };
      if (appUser) saveTransactionDoc(appUser.uid, updated).catch(console.error);
      return updated;
    }));
  };

  return (
    <AppDataContext.Provider value={{
      sellers,
      loading: authLoading || loading,
      addSeller,
      updateSeller,
      deleteSeller,
      transactions,
      confirmMatch,
      rejectMatch,
      reassignMatch,
    }}>
      {children}
    </AppDataContext.Provider>
  );
}
