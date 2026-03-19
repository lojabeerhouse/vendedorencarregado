import * as XLSX from 'xlsx';

// ── Tipos de linha por planilha ───────────────────────────────────────────────

export interface ShopeeWalletRow {
  date: string;
  type: string;
  description: string;
  orderId: string;
  direction: string;
  amount: number;
  status: string;
  balanceAfter: number;
}

export interface ShopeeOrderRow {
  orderId: string;
  status: string;
  cancelReason: string;
  returnStatus: string;
  productName: string;
  variation: string;
  originalPrice: number;
  agreedPrice: number;
  qty: number;
  subtotal: number;
  sellerDiscount: number;
  sellerCoupon: number;
  shopeeCoupon: number;
  totalValue: number;
  shippingFee: number;
  shippingDiscount: number;
  commission: number;
  serviceFee: number;
  totalGlobal: number;
  estimatedShipping: number;
}

export interface MLOrderRow {
  saleId: string;
  saleDate: string;
  status: string;
  statusDesc: string;
  productTitle: string;
  variation: string;
  sku: string;
  unitPrice: number;
  qty: number;
  revenue: number;
  mlCommission: number;
  shippingRevenue: number;
  shippingFee: number;
  cancellation: number;
  totalNet: number;
  billingMonth: string;
  byAds: boolean;
  adType: string;
}

export interface MLStatementRow {
  date: string;
  type: string;
  referenceId: string;
  amount: number;
  balance: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function parseNum(v: unknown): number {
  if (v === null || v === undefined || v === '') return 0;
  const s = String(v).replace(/\s/g, '').replace(',', '.');
  return parseFloat(s) || 0;
}

function readSheet(file: File): Promise<XLSX.WorkBook> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        resolve(wb);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

// ── Shopee Wallet (my_balance_transaction_report_shopee_*.xlsx) ───────────────
// Estrutura: cabeçalho do relatório nas primeiras linhas, dados a partir de ~linha 18
export async function parseShopeeWallet(file: File): Promise<ShopeeWalletRow[]> {
  const wb = await readSheet(file);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 });

  // Encontra a linha de cabeçalho procurando por "Data"
  const headerIdx = raw.findIndex(
    (r) => Array.isArray(r) && String(r[0]).toLowerCase().includes('data')
  );
  const dataStart = headerIdx >= 0 ? headerIdx + 1 : 18;

  return (raw as unknown[][])
    .slice(dataStart)
    .filter((r) => Array.isArray(r) && r[0])
    .map((r) => ({
      date:        String(r[0] ?? ''),
      type:        String(r[1] ?? ''),
      description: String(r[2] ?? ''),
      orderId:     String(r[3] ?? ''),
      direction:   String(r[4] ?? ''),
      amount:      parseNum(r[5]),
      status:      String(r[6] ?? ''),
      balanceAfter: parseNum(r[7]),
    }));
}

// ── Shopee Orders (Order_all_*.xlsx) ──────────────────────────────────────────
// Cabeçalho na linha 0, dados a partir da linha 1
export async function parseShopeeOrders(file: File): Promise<ShopeeOrderRow[]> {
  const wb = await readSheet(file);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][];

  return raw
    .slice(1)
    .filter((r) => Array.isArray(r) && r[0])
    .map((r) => ({
      orderId:          String(r[0] ?? ''),
      status:           String(r[1] ?? ''),
      cancelReason:     String(r[3] ?? ''),
      returnStatus:     String(r[4] ?? ''),
      productName:      String(r[13] ?? ''),
      variation:        String(r[15] ?? ''),
      originalPrice:    parseNum(r[16]),
      agreedPrice:      parseNum(r[17]),
      qty:              parseNum(r[18]),
      subtotal:         parseNum(r[19]),
      sellerDiscount:   parseNum(r[20]),
      sellerCoupon:     parseNum(r[27]),
      shopeeCoupon:     parseNum(r[30]),
      totalValue:       parseNum(r[33]),
      shippingFee:      parseNum(r[34]),
      shippingDiscount: parseNum(r[35]),
      commission:       parseNum(r[39]),
      serviceFee:       parseNum(r[41]),
      totalGlobal:      parseNum(r[43]),
      estimatedShipping: parseNum(r[44]),
    }));
}

// ── ML Orders (vendas_do_mercado_livre_*.xlsx) ────────────────────────────────
// Cabeçalho na linha 5 (índice), dados a partir da linha 6
export async function parseMLOrders(file: File): Promise<MLOrderRow[]> {
  const wb = await readSheet(file);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][];

  return raw
    .slice(6)
    .filter((r) => Array.isArray(r) && r[0])
    .map((r) => ({
      saleId:         String(r[0] ?? ''),
      saleDate:       String(r[1] ?? ''),
      status:         String(r[2] ?? ''),
      statusDesc:     String(r[3] ?? ''),
      productTitle:   String(r[21] ?? ''),
      variation:      String(r[22] ?? ''),
      sku:            String(r[19] ?? ''),
      unitPrice:      parseNum(r[23]),
      qty:            parseNum(r[6]),
      revenue:        parseNum(r[7]),
      mlCommission:   parseNum(r[10]),
      shippingRevenue: parseNum(r[11]),
      shippingFee:    parseNum(r[12]),
      cancellation:   parseNum(r[15]),
      totalNet:       parseNum(r[16]),
      billingMonth:   String(r[17] ?? ''),
      byAds:          String(r[18] ?? '').toLowerCase() === 'sim',
      adType:         String(r[24] ?? ''),
    }));
}

// ── ML Statement (extrato_mercado_livre_pago_*.xlsx) ──────────────────────────
// Resumo nas linhas 0-1, cabeçalho na linha 3, dados a partir da linha 4
export async function parseMLStatement(file: File): Promise<MLStatementRow[]> {
  const wb = await readSheet(file);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][];

  return raw
    .slice(4)
    .filter((r) => Array.isArray(r) && r[0] && r[1])
    .map((r) => ({
      date:        String(r[0] ?? ''),
      type:        String(r[1] ?? ''),
      referenceId: String(r[2] ?? ''),
      amount:      parseNum(r[3]),
      balance:     parseNum(r[4]),
    }));
}

// ── Detecção automática do tipo de arquivo ────────────────────────────────────
export type FileType = 'shopee_wallet' | 'shopee_orders' | 'ml_orders' | 'ml_statement' | 'unknown';

export async function detectFileType(file: File): Promise<FileType> {
  try {
    const wb = await readSheet(file);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const raw = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][];
    const first5 = raw.slice(0, 8).map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').toLowerCase()) : []));
    const allText = first5.flat().join(' ');

    if (allText.includes('relatório') && allText.includes('brumage')) return 'shopee_wallet';
    if (allText.includes('id do pedido') && allText.includes('status do pedido')) return 'shopee_orders';
    if (allText.includes('n.º de venda') && allText.includes('receita por produtos')) return 'ml_orders';
    if (allText.includes('initial_balance') || allText.includes('transaction_type')) return 'ml_statement';
    if (allText.includes('liberação') || allText.includes('pix enviado')) return 'ml_statement';
    if (allText.includes('shopee antecipa') || allText.includes('saldo da carteira')) return 'shopee_wallet';
    if (allText.includes('a caminho') || allText.includes('entregue') && allText.includes('cancelado')) return 'shopee_orders';

    return 'unknown';
  } catch {
    return 'unknown';
  }
}
