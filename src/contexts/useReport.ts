import { useContext, createContext } from 'react';
import type { SellerConfig, UploadedDataset } from '../types';
import type { CommissionReport } from '../lib/commissionEngine';

export interface ReportContextType {
  // Datasets (arquivos carregados)
  datasets: UploadedDataset[];
  addDataset: (ds: UploadedDataset) => void;
  removeDataset: (id: string) => void;
  clearDatasets: () => void;

  // Relatório gerado
  report: CommissionReport | null;
  setReport: (report: CommissionReport | null) => void;

  // Configuração de vendedores (para geração de relatório)
  sellers: SellerConfig[];
  setSellers: (sellers: SellerConfig[]) => void;
  activeSellerId: string;
  setActiveSellerId: (id: string) => void;
}

export const ReportContext = createContext<ReportContextType | undefined>(undefined);

export function useReport() {
  const context = useContext(ReportContext);
  if (context === undefined) {
    throw new Error('useReport must be used within a ReportProvider');
  }
  return context;
}
