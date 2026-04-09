import { useState, type ReactNode } from 'react';
import type { SellerConfig, UploadedDataset } from '../types';
import type { CommissionReport } from '../lib/commissionEngine';
import { ReportContext } from './useReport';

export default function ReportProvider({ children }: { children: ReactNode }) {
  const [datasets, setDatasets] = useState<UploadedDataset[]>([]);
  const [report, setReport] = useState<CommissionReport | null>(null);
  const [sellers, setSellers] = useState<SellerConfig[]>([]);
  const [activeSellerId, setActiveSellerId] = useState<string>('');

  const addDataset = (ds: UploadedDataset) => {
    setDatasets(prev => [...prev.filter(d => d.id !== ds.id), ds]);
  };

  const removeDataset = (id: string) => {
    setDatasets(prev => prev.filter(d => d.id !== id));
  };

  const clearDatasets = () => {
    setDatasets([]);
    setReport(null);
  };

  return (
    <ReportContext.Provider value={{
      datasets,
      addDataset,
      removeDataset,
      clearDatasets,
      report,
      setReport,
      sellers,
      setSellers,
      activeSellerId,
      setActiveSellerId,
    }}>
      {children}
    </ReportContext.Provider>
  );
}
