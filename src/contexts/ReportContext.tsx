import {
  createContext, useContext, useState, useEffect, useCallback, type ReactNode,
} from 'react';
import type { CommissionReport } from '../lib/commissionEngine';
import { useAuth } from './AuthContext';

export type FileType = 'shopee_wallet' | 'shopee_orders' | 'ml_orders' | 'ml_statement';

export interface UploadedDataset {
  id: string;
  fileName: string;
  fileType: FileType;
  uploadedAt: string;
  periodKey: string;   // "2026-01"
  rowCount: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rawData: any[];
}

export interface SellerConfig {
  id: string;
  name: string;
  pct: number;             // ex: 0.06 = 6%
  bankAliases: string[];   // nomes no extrato bancário
}

interface ReportContextType {
  datasets: UploadedDataset[];
  addDataset: (ds: UploadedDataset) => void;
  removeDataset: (id: string) => void;
  clearDatasets: () => void;
  report: CommissionReport | null;
  setReport: (r: CommissionReport | null) => void;
  sellers: SellerConfig[];
  setSellers: (s: SellerConfig[]) => void;
  activeSellerId: string;
  setActiveSellerId: (id: string) => void;
}

const ReportContext = createContext<ReportContextType | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch { /* ignore */ }
  return fallback;
}

export function ReportProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid;

  const [datasets, setDatasets] = useState<UploadedDataset[]>(() =>
    uid ? load(`report_datasets_${uid}`, []) : [],
  );
  const [report, setReport] = useState<CommissionReport | null>(() =>
    uid ? load(`report_report_${uid}`, null) : null,
  );
  const [sellers, setSellers] = useState<SellerConfig[]>(() =>
    uid ? load(`report_sellers_${uid}`, []) : [],
  );
  const [activeSellerId, setActiveSellerId] = useState<string>(() =>
    uid ? load(`report_activeSeller_${uid}`, '') : '',
  );

  // Recarrega ao trocar de usuário
  useEffect(() => {
    setDatasets(uid ? load(`report_datasets_${uid}`, []) : []);
    setReport(uid ? load(`report_report_${uid}`, null) : null);
    setSellers(uid ? load(`report_sellers_${uid}`, []) : []);
    setActiveSellerId(uid ? load(`report_activeSeller_${uid}`, '') : '');
  }, [uid]);

  // Persiste ao mudar
  useEffect(() => {
    if (uid) localStorage.setItem(`report_datasets_${uid}`, JSON.stringify(datasets));
  }, [datasets, uid]);

  useEffect(() => {
    if (uid) localStorage.setItem(`report_report_${uid}`, JSON.stringify(report));
  }, [report, uid]);

  useEffect(() => {
    if (uid) localStorage.setItem(`report_sellers_${uid}`, JSON.stringify(sellers));
  }, [sellers, uid]);

  useEffect(() => {
    if (uid) localStorage.setItem(`report_activeSeller_${uid}`, JSON.stringify(activeSellerId));
  }, [activeSellerId, uid]);

  const addDataset = useCallback((ds: UploadedDataset) => {
    setDatasets((prev) => {
      // substitui se mesmo id, senão adiciona
      const exists = prev.findIndex((d) => d.id === ds.id);
      if (exists >= 0) {
        const next = [...prev];
        next[exists] = ds;
        return next;
      }
      return [...prev, ds];
    });
  }, []);

  const removeDataset = useCallback((id: string) => {
    setDatasets((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const clearDatasets = useCallback(() => setDatasets([]), []);

  return (
    <ReportContext.Provider
      value={{
        datasets, addDataset, removeDataset, clearDatasets,
        report, setReport,
        sellers, setSellers,
        activeSellerId, setActiveSellerId,
      }}
    >
      {children}
    </ReportContext.Provider>
  );
}

export function useReport() {
  const ctx = useContext(ReportContext);
  if (!ctx) throw new Error('useReport must be used inside ReportProvider');
  return ctx;
}
