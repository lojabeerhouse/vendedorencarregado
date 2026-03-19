import type { ShopeeWalletRow, ShopeeOrderRow, MLOrderRow, MLStatementRow } from './xlsxParser';

export type Channel = 'shopee' | 'mercadolivre';

export interface CommissionEntry {
  id: string;
  channel: Channel;
  date: string;
  baseAmount: number;
  commissionPct: number;
  commissionValue: number;
  description: string;
  orderId?: string;
  releaseDate?: string;
  earnsCommission: boolean;
  noCommissionReason?: string;
  isPending?: boolean; // venda em aberto, ainda não liberada
}

export interface SellerPaymentEntry {
  date: string;
  amount: number;
  description: string;
  channel: Channel;
}

export interface CommissionPeriod {
  key: string;        // "2026-01"
  label: string;      // "Janeiro 2026"
  channel: Channel;
  releasedBase: number;
  commission: number;
  paid: number;
  balancePeriod: number;
  accumulatedBalance: number;
}

export interface CommissionReport {
  sellerId: string;
  sellerName: string;
  pct: number;
  entries: CommissionEntry[];
  payments: SellerPaymentEntry[];
  periods: CommissionPeriod[];
  totalEarned: number;
  totalPaid: number;
  currentBalance: number;       // positivo = devemos ao Wilson; negativo = adiantado
  pendingFutureCommission: number; // vendas em aberto, ainda não liberadas
}

// ── Helpers ────────────────────────────────────────────────────────────────

function dateKey(dateStr: string): string {
  // Suporta: "2026-01-08", "08-01-2026", "2026-01-08T..."
  const m4d = dateStr.match(/^(\d{4})-(\d{2})/);
  if (m4d) return `${m4d[1]}-${m4d[2]}`;
  const ddmm = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})/);
  if (ddmm) return `${ddmm[3]}-${ddmm[2]}`;
  const pt = dateStr.match(/(\d{1,2}) de (\w+) de (\d{4})/i);
  if (pt) {
    const months: Record<string, string> = {
      janeiro:'01',fevereiro:'02',março:'03',abril:'04',maio:'05',junho:'06',
      julho:'07',agosto:'08',setembro:'09',outubro:'10',novembro:'11',dezembro:'12',
    };
    return `${pt[3]}-${months[pt[2].toLowerCase()] ?? '01'}`;
  }
  return dateStr.slice(0, 7);
}

function monthLabel(key: string): string {
  const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const [y, m] = key.split('-');
  return `${months[parseInt(m) - 1] ?? m} ${y}`;
}

function r2(v: number) { return Math.round(v * 100) / 100; }

// ── SHOPEE: Comissão sobre as liberações (antecipações) ──────────────────────
//
// Regras apuradas:
//  - Antecipação (Shopee Antecipa, direction=Entrada) → gera comissão
//  - Ajuste crédito (Ajuste, direction=Entrada, não é débito) → gera comissão (reembolso fabricante)
//  - Ajuste débito (Ajuste, direction=Saída, devolução) → alíquota 0% (prejuízo)
//  - Pedido Cancelado → sem comissão
//
export function buildShopeeCommissions(
  walletRows: ShopeeWalletRow[],
  shopeeOrders: ShopeeOrderRow[],
  pct: number,
): CommissionEntry[] {
  const entries: CommissionEntry[] = [];
  let idx = 0;

  // Antecipações
  walletRows
    .filter((r) => r.direction === 'Entrada' && r.type.toLowerCase().includes('antecipa'))
    .forEach((row) => {
      const base = Math.abs(row.amount);
      entries.push({
        id: `shp-ant-${idx++}`,
        channel: 'shopee',
        date: row.date,
        baseAmount: base,
        commissionPct: pct,
        commissionValue: r2(base * pct),
        description: `Antecipação Shopee`,
        orderId: row.orderId && row.orderId !== '-' ? row.orderId : undefined,
        releaseDate: row.date,
        earnsCommission: true,
      });
    });

  // Ajustes de crédito (reembolso fabricante por dano transporte, etc.)
  walletRows
    .filter((r) =>
      r.direction === 'Entrada' &&
      r.type.toLowerCase().includes('ajuste') &&
      !r.description.toLowerCase().includes('débito')
    )
    .forEach((row) => {
      const base = Math.abs(row.amount);
      entries.push({
        id: `shp-adj-cred-${idx++}`,
        channel: 'shopee',
        date: row.date,
        baseAmount: base,
        commissionPct: pct,
        commissionValue: r2(base * pct),
        description: `Reembolso fabricante — ${row.description.slice(0, 60)}`,
        orderId: row.orderId && row.orderId !== '-' ? row.orderId : undefined,
        releaseDate: row.date,
        earnsCommission: true,
      });
    });

  // Ajustes de débito / devolução com prejuízo → alíquota 0%
  walletRows
    .filter((r) =>
      r.direction === 'Saída' &&
      r.type.toLowerCase().includes('ajuste') &&
      (r.description.toLowerCase().includes('devolução') ||
       r.description.toLowerCase().includes('reembolso'))
    )
    .forEach((row) => {
      entries.push({
        id: `shp-adj-deb-${idx++}`,
        channel: 'shopee',
        date: row.date,
        baseAmount: Math.abs(row.amount),
        commissionPct: 0,
        commissionValue: 0,
        description: `Devolução c/ prejuízo (alíquota 0%) — ${row.description.slice(0, 50)}`,
        orderId: row.orderId && row.orderId !== '-' ? row.orderId : undefined,
        earnsCommission: false,
        noCommissionReason: 'Devolução resultou em prejuízo líquido',
      });
    });

  // Pedidos cancelados
  shopeeOrders
    .filter((o) => o.status === 'Cancelado')
    .forEach((o) => {
      entries.push({
        id: `shp-can-${idx++}`,
        channel: 'shopee',
        date: '',
        baseAmount: o.agreedPrice,
        commissionPct: 0,
        commissionValue: 0,
        description: `Pedido cancelado — ${o.orderId}`,
        orderId: o.orderId,
        earnsCommission: false,
        noCommissionReason: `Pedido cancelado${o.cancelReason ? ': ' + o.cancelReason : ''}`,
      });
    });

  return entries;
}

// ── ML: Comissão sobre liberações do extrato Mercado Pago ────────────────────
//
// Regras apuradas:
//  - "Liberação de dinheiro" (não cancelada) → gera comissão
//  - "Reembolso Reclamações e devoluções" (positivo) → gera comissão (reembolso fabricante)
//  - "Liberação de dinheiro cancelada" → sem comissão
//  - "Débito por dívida" → sem comissão (é cobrança do ML)
//  - Pedidos em aberto → pendente (sem comissão ainda)
//  - Devoluções com total=0 → alíquota 0%
//
export function buildMLCommissions(
  mlStatements: MLStatementRow[],
  mlOrders: MLOrderRow[],
  pct: number,
): CommissionEntry[] {
  const entries: CommissionEntry[] = [];
  let idx = 0;

  // Mapa de total líquido → pedido entregue (para cruzar com liberações)
  const orderByNet = new Map<number, MLOrderRow>();
  mlOrders
    .filter((o) => o.status === 'Entregue')
    .forEach((o) => orderByNet.set(Math.round(o.totalNet * 100), o));

  // Liberações de dinheiro
  mlStatements
    .filter(
      (r) =>
        r.type.toLowerCase().includes('liberação de dinheiro') &&
        !r.type.toLowerCase().includes('cancelada')
    )
    .forEach((row) => {
      const base = Math.abs(row.amount);
      const matched = orderByNet.get(Math.round(base * 100));
      entries.push({
        id: `ml-lib-${idx++}`,
        channel: 'mercadolivre',
        date: row.date,
        baseAmount: base,
        commissionPct: pct,
        commissionValue: r2(base * pct),
        description: matched
          ? `Liberação ML — ${matched.variation || matched.productTitle.slice(0, 40)}`
          : `Liberação de dinheiro`,
        orderId: matched?.saleId,
        releaseDate: row.date,
        earnsCommission: true,
      });
    });

  // Reembolso fabricante (ML paga por dano no transporte etc.)
  mlStatements
    .filter(
      (r) =>
        r.type.toLowerCase().includes('reembolso') &&
        !r.type.toLowerCase().includes('liberação') &&
        r.amount > 0
    )
    .forEach((row) => {
      const base = Math.abs(row.amount);
      entries.push({
        id: `ml-reb-${idx++}`,
        channel: 'mercadolivre',
        date: row.date,
        baseAmount: base,
        commissionPct: pct,
        commissionValue: r2(base * pct),
        description: `Reembolso fabricante ML — ${row.type.slice(0, 50)}`,
        releaseDate: row.date,
        earnsCommission: true,
      });
    });

  // Liberações canceladas
  mlStatements
    .filter((r) => r.type.toLowerCase().includes('cancelada'))
    .forEach((row) => {
      entries.push({
        id: `ml-can-${idx++}`,
        channel: 'mercadolivre',
        date: row.date,
        baseAmount: Math.abs(row.amount),
        commissionPct: 0,
        commissionValue: 0,
        description: `Liberação cancelada`,
        earnsCommission: false,
        noCommissionReason: 'Venda cancelada',
      });
    });

  // Devoluções com total = 0 (prejuízo)
  mlOrders
    .filter(
      (o) =>
        o.status.toLowerCase().includes('devolução') && o.totalNet <= 0
    )
    .forEach((o) => {
      entries.push({
        id: `ml-dev-${idx++}`,
        channel: 'mercadolivre',
        date: o.saleDate,
        baseAmount: Math.abs(o.cancellation),
        commissionPct: 0,
        commissionValue: 0,
        description: `Devolução c/ prejuízo (alíquota 0%) — ${o.variation || o.productTitle.slice(0, 40)}`,
        orderId: o.saleId,
        earnsCommission: false,
        noCommissionReason: 'Devolução resultou em prejuízo líquido',
      });
    });

  // Pedidos em aberto (potencial futuro — não geram comissão ainda)
  mlOrders
    .filter(
      (o) =>
        !['Entregue'].includes(o.status) &&
        !o.status.toLowerCase().includes('devolução')
    )
    .forEach((o) => {
      entries.push({
        id: `ml-open-${idx++}`,
        channel: 'mercadolivre',
        date: o.saleDate,
        baseAmount: o.totalNet,
        commissionPct: pct,
        commissionValue: r2(o.totalNet * pct),
        description: `Em aberto — ${o.variation || o.productTitle.slice(0, 40)} (${o.status})`,
        orderId: o.saleId,
        earnsCommission: false,
        noCommissionReason: 'Venda ainda não entregue/liquidada',
        isPending: true,
      });
    });

  return entries;
}

// ── Extrai pagamentos ao vendedor do extrato MP ───────────────────────────────
export function extractSellerPayments(
  mlStatements: MLStatementRow[],
  sellerBankAliases: string[],
): SellerPaymentEntry[] {
  if (!sellerBankAliases.length) return [];

  return mlStatements
    .filter((row) => {
      const desc = row.type.toLowerCase();
      return (
        row.amount < 0 &&
        sellerBankAliases.some(
          (alias) => alias.trim() && desc.includes(alias.toLowerCase().trim())
        )
      );
    })
    .map((row) => ({
      date: row.date,
      amount: Math.abs(row.amount),
      description: row.type,
      channel: 'mercadolivre' as Channel,
    }));
}

// ── Detecta repasses Shopee no extrato MP (SHPP BRASIL) ──────────────────────
export function extractShopeeRepasses(
  mlStatements: MLStatementRow[],
): SellerPaymentEntry[] {
  return mlStatements
    .filter(
      (r) =>
        r.amount > 0 &&
        (r.type.toUpperCase().includes('SHPP') ||
          r.type.toLowerCase().includes('shopee'))
    )
    .map((row) => ({
      date: row.date,
      amount: row.amount,
      description: row.type,
      channel: 'shopee' as Channel,
    }));
}

// ── Monta relatório consolidado ────────────────────────────────────────────

export function buildCommissionReport(
  sellerId: string,
  sellerName: string,
  pct: number,
  shopeeEntries: CommissionEntry[],
  mlEntries: CommissionEntry[],
  payments: SellerPaymentEntry[],
): CommissionReport {
  const all = [...shopeeEntries, ...mlEntries];

  const earned = all
    .filter((e) => e.earnsCommission)
    .reduce((s, e) => s + e.commissionValue, 0);

  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  const balance = earned - totalPaid;

  const pending = all
    .filter((e) => e.isPending)
    .reduce((s, e) => s + e.commissionValue, 0);

  // Agrupar por período (mês + canal)
  const periodMap = new Map<string, CommissionPeriod>();

  const getOrCreate = (key: string, channel: Channel): CommissionPeriod => {
    const mapKey = `${key}-${channel}`;
    if (!periodMap.has(mapKey)) {
      periodMap.set(mapKey, {
        key,
        label: monthLabel(key),
        channel,
        releasedBase: 0,
        commission: 0,
        paid: 0,
        balancePeriod: 0,
        accumulatedBalance: 0,
      });
    }
    return periodMap.get(mapKey)!;
  };

  all
    .filter((e) => e.earnsCommission && e.releaseDate)
    .forEach((e) => {
      const p = getOrCreate(dateKey(e.releaseDate!), e.channel);
      p.releasedBase += e.baseAmount;
      p.commission += e.commissionValue;
    });

  payments.forEach((p) => {
    const period = getOrCreate(dateKey(p.date), p.channel);
    period.paid += p.amount;
  });

  // Ordenar cronologicamente e calcular saldo acumulado
  const sorted = Array.from(periodMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );

  let acc = 0;
  sorted.forEach((p) => {
    p.commission = r2(p.commission);
    p.paid = r2(p.paid);
    p.releasedBase = r2(p.releasedBase);
    p.balancePeriod = r2(p.commission - p.paid);
    acc = r2(acc + p.balancePeriod);
    p.accumulatedBalance = acc;
  });

  return {
    sellerId,
    sellerName,
    pct,
    entries: all,
    payments,
    periods: sorted,
    totalEarned: r2(earned),
    totalPaid: r2(totalPaid),
    currentBalance: r2(balance),
    pendingFutureCommission: r2(pending),
  };
}
