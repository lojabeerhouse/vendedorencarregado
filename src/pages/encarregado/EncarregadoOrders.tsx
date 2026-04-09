import { useMemo } from 'react';
import { useState } from 'react';
import { ShoppingBag, Filter, X, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReport } from '../../contexts/ReportContext';
import type { CommissionEntry } from '../../lib/commissionEngine';

type OrderStatus = 'delivered' | 'cancelled' | 'returned' | 'partial_refund' | 'pending' | 'in_transit';
type CommissionStatus = 'released' | 'pending' | 'cancelled';

interface Order {
  id: string;
  orderNumber: string;
  seller: string;
  marketplace: 'Shopee' | 'Mercado Livre';
  saleDate: string;
  receiptDate: string;
  value: number;
  commission: number;
  status: OrderStatus;
  commissionStatus: CommissionStatus;
}

const STATUS_MAP: Record<OrderStatus, { label: string; color: string; bg: string }> = {
  delivered:     { label: 'Entregue',         color: 'text-success', bg: 'bg-success-light' },
  pending:       { label: 'Pendente',          color: 'text-warning', bg: 'bg-warning-light' },
  in_transit:    { label: 'Em Trânsito',       color: 'text-primary', bg: 'bg-primary-light' },
  cancelled:     { label: 'Cancelado',         color: 'text-danger',  bg: 'bg-danger-light'  },
  returned:      { label: 'Devolvido',         color: 'text-danger',  bg: 'bg-danger-light'  },
  partial_refund:{ label: 'Reembolso Parcial', color: 'text-warning', bg: 'bg-warning-light' },
};

const COMM_MAP: Record<CommissionStatus, { label: string; color: string; bg: string }> = {
  released:  { label: 'Liberada', color: 'text-success', bg: 'bg-success-light' },
  pending:   { label: 'Pendente', color: 'text-warning', bg: 'bg-warning-light' },
  cancelled: { label: 'Cancelada',color: 'text-danger',  bg: 'bg-danger-light'  },
};

function entryToOrder(e: CommissionEntry, sellerName: string): Order {
  let status: OrderStatus;
  if (e.isPending) {
    status = 'pending';
  } else if (!e.earnsCommission) {
    const reason = (e.noCommissionReason ?? '').toLowerCase();
    if (reason.includes('cancelad')) status = 'cancelled';
    else if (reason.includes('devoluç') || reason.includes('devolucao')) status = 'returned';
    else status = 'cancelled';
  } else {
    status = 'delivered';
  }

  const commissionStatus: CommissionStatus =
    e.earnsCommission && !e.isPending ? 'released' :
    e.isPending ? 'pending' :
    'cancelled';

  return {
    id: e.id,
    orderNumber: e.orderId ?? e.id,
    seller: sellerName,
    marketplace: e.channel === 'shopee' ? 'Shopee' : 'Mercado Livre',
    saleDate: e.date || '—',
    receiptDate: e.releaseDate ?? '—',
    value: e.baseAmount,
    commission: e.commissionValue,
    status,
    commissionStatus,
  };
}

function fmt(v: number) { return v.toLocaleString('pt-BR', { style:'currency', currency:'BRL' }); }
function Badge({ label, color, bg }: { label:string; color:string; bg:string }) {
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${color} ${bg}`}>{label}</span>;
}

export default function EncarregadoOrders() {
  const { report } = useReport();
  const [filterMP, setFilterMP] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterComm, setFilterComm] = useState('');
  const [filterSeller, setFilterSeller] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const orders: Order[] = useMemo(() => {
    if (!report) return [];
    return report.entries.map(e => entryToOrder(e, report.sellerName));
  }, [report]);

  const filtered = useMemo(() => orders.filter(o =>
    (!filterMP     || o.marketplace === filterMP) &&
    (!filterStatus || o.status === filterStatus) &&
    (!filterComm   || o.commissionStatus === filterComm) &&
    (!filterSeller || o.seller.toLowerCase().includes(filterSeller.toLowerCase()))
  ), [orders, filterMP, filterStatus, filterComm, filterSeller]);

  const totalValue      = filtered.reduce((s, o) => s + o.value, 0);
  const totalCommission = filtered.reduce((s, o) => s + o.commission, 0);
  const anyFilter = filterMP || filterStatus || filterComm || filterSeller;

  const clearFilters = () => { setFilterMP(''); setFilterStatus(''); setFilterComm(''); setFilterSeller(''); };

  const selectCls = 'text-sm px-3 py-2 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none bg-white';

  if (!report) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center px-4">
        <ShoppingBag size={40} className="text-gray-300" />
        <div>
          <h2 className="text-xl font-bold text-gray-900">Nenhum dado disponível</h2>
          <p className="text-gray-500 text-sm mt-1">
            Faça upload dos relatórios e gere o relatório de comissões para ver os pedidos.
          </p>
        </div>
        <Link
          to="/encarregado/upload"
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold px-5 py-2.5 rounded-xl transition-colors text-sm"
        >
          <Upload size={16} /> Fazer Upload
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
          <p className="text-gray-500 text-sm mt-1">{filtered.length} pedido{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowFilters(f => !f)}
          className={`flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl border transition-colors ${showFilters ? 'bg-primary text-white border-primary' : 'border-gray-300 text-gray-700 hover:border-gray-400'}`}
        >
          <Filter size={16} />
          Filtros {anyFilter ? `(${[filterMP,filterStatus,filterComm,filterSeller].filter(Boolean).length})` : ''}
        </button>
      </div>

      {/* Filtros */}
      {showFilters && (
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <input
              className={selectCls + ' min-w-[160px]'}
              placeholder="Buscar vendedor..."
              value={filterSeller}
              onChange={e => setFilterSeller(e.target.value)}
            />
            <select className={selectCls} value={filterMP} onChange={e => setFilterMP(e.target.value)}>
              <option value="">Todos os marketplaces</option>
              <option value="Shopee">Shopee</option>
              <option value="Mercado Livre">Mercado Livre</option>
            </select>
            <select className={selectCls} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">Todos os status</option>
              {Object.entries(STATUS_MAP).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select className={selectCls} value={filterComm} onChange={e => setFilterComm(e.target.value)}>
              <option value="">Comissão — todos</option>
              {Object.entries(COMM_MAP).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            {anyFilter && (
              <button onClick={clearFilters} className="flex items-center gap-1 text-sm text-danger hover:underline">
                <X size={14} /> Limpar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Totais */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label:'Pedidos',          value: filtered.length.toString() },
          { label:'Valor Total',       value: fmt(totalValue) },
          { label:'Total Comissões',   value: fmt(totalCommission) },
          { label:'Comissão Pendente', value: fmt(filtered.filter(o=>o.commissionStatus==='pending').reduce((s,o)=>s+o.commission,0)) },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500">{c.label}</p>
            <p className="text-lg font-bold text-gray-900 mt-0.5">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <ShoppingBag size={40} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm">Nenhum pedido encontrado com esses filtros.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100">
                <tr>
                  {['Pedido','Vendedor','Marketplace','Data Venda','Data Recebto.','Valor','Comissão','Status Pedido','Comissão'].map(h => (
                    <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(o => {
                  const st = STATUS_MAP[o.status];
                  const cs = COMM_MAP[o.commissionStatus];
                  return (
                    <tr key={o.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-gray-700">{o.orderNumber}</td>
                      <td className="py-3 px-4 font-medium text-gray-900">{o.seller}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${o.marketplace === 'Shopee' ? 'bg-orange-50 text-orange-600' : 'bg-yellow-50 text-yellow-700'}`}>
                          {o.marketplace}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">{o.saleDate}</td>
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">{o.receiptDate}</td>
                      <td className="py-3 px-4 text-right font-medium text-gray-900">{o.value > 0 ? fmt(o.value) : '—'}</td>
                      <td className="py-3 px-4 text-right font-medium text-gray-900">{o.commission > 0 ? fmt(o.commission) : '—'}</td>
                      <td className="py-3 px-4"><Badge {...st} /></td>
                      <td className="py-3 px-4"><Badge {...cs} /></td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-gray-200 bg-gray-50">
                <tr>
                  <td colSpan={5} className="py-3 px-4 text-xs font-semibold text-gray-500">TOTAL</td>
                  <td className="py-3 px-4 text-right font-bold text-gray-900">{fmt(totalValue)}</td>
                  <td className="py-3 px-4 text-right font-bold text-gray-900">{fmt(totalCommission)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
