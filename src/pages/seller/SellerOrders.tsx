import { useMemo, useState } from 'react';
import { useReport } from '../../contexts/ReportContext';
import { ShoppingBag, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

type FilterStatus = 'all' | 'earns' | 'pending' | 'no_commission';

export default function SellerOrders() {
  const { report } = useReport();
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3 text-center">
        <ShoppingBag size={40} className="text-gray-200" />
        <p className="font-semibold text-gray-600">Nenhum dado disponível</p>
        <p className="text-sm text-gray-400">
          Faça upload dos relatórios e gere o relatório de comissões primeiro.
        </p>
        <Link to="/admin/upload" className="text-sm text-primary hover:underline font-medium">
          Ir para Upload →
        </Link>
      </div>
    );
  }

  const { entries, sellerName } = report;

  const filtered = useMemo(() => {
    let list = entries;

    if (filter === 'earns')         list = list.filter(e => e.earnsCommission);
    if (filter === 'pending')       list = list.filter(e => e.isPending);
    if (filter === 'no_commission') list = list.filter(e => !e.earnsCommission && !e.isPending);

    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(e =>
        e.description.toLowerCase().includes(s) ||
        (e.orderId ?? '').toLowerCase().includes(s)
      );
    }

    return list;
  }, [entries, filter, search]);

  const earns    = entries.filter(e => e.earnsCommission).length;
  const pending  = entries.filter(e => e.isPending).length;
  const noComm   = entries.filter(e => !e.earnsCommission && !e.isPending).length;
  const totalBase = entries.filter(e => e.earnsCommission).reduce((s, e) => s + e.baseAmount, 0);
  const totalComm = entries.filter(e => e.earnsCommission).reduce((s, e) => s + e.commissionValue, 0);

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Detalhes de Comissão</h1>
        <p className="text-sm text-gray-500 mt-1">
          Vendedor: <strong>{sellerName}</strong> — todas as entradas do relatório
        </p>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Com comissão" value={earns} sub={brl(totalComm)} color="green" />
        <SummaryCard label="Em aberto" value={pending} sub="Aguardando entrega" color="orange" />
        <SummaryCard label="Sem comissão" value={noComm} sub="Cancel./prejuízo" color="gray" />
        <SummaryCard label="Base total liberada" value={brl(totalBase)} sub="" color="blue" isText />
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          {([
            ['all',           'Todos'],
            ['earns',         'Com comissão'],
            ['pending',       'Em aberto'],
            ['no_commission', 'Sem comissão'],
          ] as [FilterStatus, string][]).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilter(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === val ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Buscar por descrição ou ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border border-gray-200 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 text-xs text-gray-500">
          {filtered.length} entradas
        </div>
        <div className="divide-y divide-gray-50 max-h-[560px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-center py-12 text-gray-300 text-sm">
              Nenhuma entrada encontrada para o filtro selecionado.
            </p>
          ) : (
            filtered.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50">
                {/* Ícone status */}
                <div className="shrink-0">
                  {entry.earnsCommission ? (
                    <CheckCircle size={16} className="text-green-500" />
                  ) : entry.isPending ? (
                    <Clock size={16} className="text-amber-400" />
                  ) : (
                    <AlertCircle size={16} className="text-gray-300" />
                  )}
                </div>

                {/* Canal */}
                <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                  entry.channel === 'shopee'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {entry.channel === 'shopee' ? 'Shopee' : 'ML'}
                </span>

                {/* Descrição */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 truncate">{entry.description}</p>
                  <p className="text-xs text-gray-400">
                    {entry.date || entry.releaseDate || '—'}
                    {entry.orderId && ` · ${entry.orderId}`}
                    {!entry.earnsCommission && entry.noCommissionReason && (
                      <span className="text-amber-500"> · {entry.noCommissionReason}</span>
                    )}
                  </p>
                </div>

                {/* Valores */}
                <div className="text-right shrink-0">
                  <p className="text-sm font-medium text-gray-700">{brl(entry.baseAmount)}</p>
                  {entry.earnsCommission ? (
                    <p className="text-xs font-semibold text-green-600">{brl(entry.commissionValue)}</p>
                  ) : entry.isPending ? (
                    <p className="text-xs text-amber-500">{brl(entry.commissionValue)} (potencial)</p>
                  ) : (
                    <p className="text-xs text-gray-300">R$ 0,00</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  label, value, sub, color, isText,
}: {
  label: string; value: number | string; sub: string; color: string; isText?: boolean;
}) {
  const colors: Record<string, string> = {
    green:  'border-green-100 bg-green-50',
    orange: 'border-orange-100 bg-orange-50',
    gray:   'border-gray-100 bg-gray-50',
    blue:   'border-blue-100 bg-blue-50',
  };
  const txt: Record<string, string> = {
    green: 'text-green-700', orange: 'text-orange-600', gray: 'text-gray-400', blue: 'text-blue-700',
  };
  return (
    <div className={`rounded-xl border p-3 ${colors[color]}`}>
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className={`font-bold mt-1 ${isText ? 'text-base' : 'text-2xl'} ${txt[color]}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}
