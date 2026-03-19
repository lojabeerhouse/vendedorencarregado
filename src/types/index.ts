export interface AppUser {
  uid: string;
  name: string;
  email: string;
  createdAt: Date;
}

export interface Seller {
  id: string;
  name: string;
  email: string;
  phone: string;
  commissionRates: {
    shopee: number;
    mercadoLivre: number;
    [key: string]: number;
  };
  /** Base de cálculo da comissão: bruto (valor da venda) ou líquido (valor recebido do marketplace) */
  commissionBase: 'gross' | 'net';
  /** Quando a comissão é contabilizada: na data da venda ou na data do recebimento */
  commissionTrigger: 'sale_date' | 'receipt_date';
  /** Inadimplência (cancelamentos/devoluções) desconta de comissões futuras */
  deductDefaults: boolean;
  /** Valor mínimo acumulado para realizar repasse */
  minPaymentThreshold: number;
  /** Dia fixo do mês para pagamento (0 = sem dia fixo) */
  paymentDayOfMonth: number;
  /** Observações internas */
  notes: string;
  /** Nomes que aparecem no extrato bancário para identificação automática */
  bankAliases: string[];
  status: 'active' | 'inactive';
  userId?: string;
  createdAt: Date;
}

export type OrderStatus = 'delivered' | 'cancelled' | 'returned' | 'partial_refund' | 'pending' | 'in_transit';
export type Marketplace = 'shopee' | 'mercadoLivre';
export type CommissionStatus = 'released' | 'pending' | 'cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  sellerId: string;
  sellerName?: string;
  marketplace: Marketplace;
  saleDate: Date;
  orderValue: number;
  status: OrderStatus;
  refundAmount?: number;
  commission: number;
  commissionStatus: CommissionStatus;
  importBatchId: string;
  createdAt: Date;
}

export interface Transaction {
  id: string;
  date: Date;
  amount: number;
  reference: string;
  marketplace: Marketplace;
  matched: boolean;
  importBatchId: string;
  createdAt: Date;
}

export interface Payment {
  id: string;
  sellerId: string;
  sellerName?: string;
  amount: number;
  date: Date;
  notes?: string;
  createdAt: Date;
}

export interface ImportBatch {
  id: string;
  type: 'sales' | 'bankStatement';
  marketplace?: Marketplace;
  fileName: string;
  uploadDate: Date;
  recordCount: number;
  uploadedBy: string;
}

export interface DashboardSummary {
  totalSales: number;
  totalCommissions: number;
  releasedCommissions: number;
  pendingCommissions: number;
  totalPaid: number;
  balanceDue: number;
}
