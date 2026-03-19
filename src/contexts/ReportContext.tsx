import {
  createContext, useContext, useState, useCallback, type ReactNode,
} from 'react';
import type { CommissionReport } from '../lib/commissionEngine';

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

const DEFAULT_SELLERS: SellerConfig[] = [
  {
    id: 'wilson',
    name: 'Wilson Cruz de Andrade Junior',
    pct: 0.06,
    bankAliases: ['Wilson Cruz de Andrade Junior'],
  },
];

export function ReportProvider({ children }: { children: ReactNode }) {
  const [datasets, setDatasets] = useState<UploadedDataset[]>([]);
  const [report, setReport] = useState<CommissionReport | null>(null);
  const [sellers, setSellers] = useState<SellerConfig[]>(DEFAULT_SELLERS);
  const [activeSellerId, setActiveSellerId] = useState('wilson');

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
