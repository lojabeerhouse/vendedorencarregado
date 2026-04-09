export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: string;
}

export interface Seller {
  id: string;
  name: string;
  commission: number;
  bankIdentifier: string;
  bankAliases?: string[];
  status?: 'active' | 'inactive';
  createdAt?: Date;
}

export interface SellerConfig {
  id: string;
  name: string;
  pct: number;
  bankAliases: string[];
}

export interface UploadedFile {
  fileName: string;
  fileType: string;
  content: string;
}

export type DatasetFileType = 'shopee_wallet' | 'shopee_orders' | 'ml_orders' | 'ml_statement';

export interface UploadedDataset {
  id: string;
  fileName: string;
  fileType: DatasetFileType;
  uploadedAt: string;
  periodKey: string;
  rowCount: number;
  rawData: unknown[];
}

export interface ProcessedEntry {
  orderDate?: string;
  releaseDate?: string;
  periodKey?: string;
  commissionValue?: number;
  paidValue?: number;
  isFuture?: boolean;
  channel: string;
}

export interface ManualPayment {
  id: string;
  sellerId: string;
  amount: number;
  date: string;
}
