import { useState, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, Clock, CheckCircle,
  AlertCircle, ChevronDown, ChevronUp, BarChart2, List,
  CreditCard, GitMerge,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { Link } from 'react-router-dom';
import { useReport } from '../../contexts/ReportContext';
import type { CommissionPeriod, CommissionEntry, SellerPaymentEntry } from '../../lib/commissionEngine';

// ── Helpers ──────────────────────────────────────────────────────────────────

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pctFmt(v: number) {
  return `${(v * 100).toFixed(0)}%`;
}

type Tab = 'resumo' | 'periodos' | 'conciliacao' | 'entradas' | 'pagamentos';

// ── Conciliação ───────────────────────────────────────────────────────────────

type ConcilStatus = 'conciliado' | 'sem_pedido' | 'pendente' | 'sem_comissao';

interface ConcilRow {
  id: string;
  channel: 'shopee' | 'mercadolivre';
  releaseDate: string;
  releaseAmount: number;
  commissionValue: number;
  orderId?: string;
  description: string;
  status: ConcilStatus;
  statusLabel: string;
  noCommissionReason?: string;
  earnsCommission: boolean;
  isPending?: boolean;
}

function buildConcilRows(entries: CommissionEntry[]): ConcilRow[] {
  return entries.map((e): ConcilRow => {
    let status: ConcilStatus;
    let statusLabel: string;

    if (e.isPending) {
      status = 'pendente'; statusLabel = '⏳ Aguardando entrega';
    } else if (!e.earnsCommission) {
      status = 'sem_comissao'; statusLabel = '❌ Sem comissão';
    } else if (e.orderId) {
      status = 'conciliado'; statusLabel = '✅ Conciliado';
    } else {
      status = 'sem_pedido'; statusLabel = '⚠️ Anterior ao relatório';
    }

    return {
      id: e.id,
      channel: e.channel,
      releaseDate: e.releaseDate ?? e.date ?? '—',
      releaseAmount: e.baseAmount,
      commissionValue: e.commissionValue,
      orderId: e.orderId,
      description: e.description,
      status,
      statusLabel,
      noCommissionReason: e.noCommissionReason,
      earnsCommission: e.earnsCommission,
      isPending: e.isPending,
    };
  });
}

// ── Componente Principal ──────────────────────────────────────────────────────

export default function EncarregadoCommissions() {
  const { report } = useReport();
  const [tab, setTab] = useState<Tab>('resumo');
  const [showOnlyEarns, setShowOnlyEarns] = useState(false);

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center">
          <BarChart2 size={32} className="text-gray-300" />
        </div>
        <div>
          <p className="font-semibold text-gray-700">Nenhum relatório gerado</p>
          <p className="text-sm text-gray-400 mt-1">
            Vá para{' '}
            <Link to="/encarregado/upload" className="text-primary hover:underline font-medium">
              Upload
            </Link>
            , envie os arquivos e clique em "Gerar Relatório"
          </p>
        </div>
      </div>
    );
  }

  const { sellerName, pct: commPct, totalEarned, totalPaid, currentBalance,
    pendingFutureCommission, periods, entries, payments } = report;

  const isAdiantado = currentBalance <= 0;

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'resumo',      label: 'Resumo',       icon: <BarChart2  size={15} /> },
    { id: 'periodos',    label: 'Por Período',   icon: <TrendingUp size={15} /> },
    { id: 'conciliacao', label: 'Conciliação',   icon: <GitMerge   size={15} /> },
    { id: 'entradas',    label: 'Detalhes',      icon: <List       size={15} /> },
    { id: 'pagamentos',  label: 'Pagamentos',    icon: <CreditCard size={15} /> },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Comissões</h1>
          <p className="text-gray-500 text-sm mt-1">
            Vendedor: <strong>{sellerName}</strong> · {pctFmt(commPct)} sobre total líquido
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Comissão Total Gerada"       value={brl(totalEarned)}                    icon={<DollarSign size={20} />}                                           color="blue"   />
        <KpiCard label="Total Já Pago"               value={brl(totalPaid)}                      icon={<CheckCircle size={20} />}                                          color="green"  />
        <KpiCard label={isAdiantado ? 'Adiantado' : 'A Pagar'}
                 value={brl(Math.abs(currentBalance))}
                 icon={isAdiantado ? <TrendingDown size={20} /> : <TrendingUp size={20} />}
                 color={isAdiantado ? 'green' : 'red'}
                 note={isAdiantado ? 'Pagamentos cobrem período maior' : 'Devemos ao vendedor'} />
        <KpiCard label="Comissão Futura (em aberto)" value={brl(pendingFutureCommission)}         icon={<Clock size={20} />}      note="Vendas ainda não entregues"          color="orange" />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-100 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium whitespace-nowrap transition-colors ${
                tab === t.id ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-gray-500 hover:text-gray-800'
              }`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <div className="p-6">
          {tab === 'resumo'      && <TabResumo periods={periods} />}
          {tab === 'periodos'    && <TabPeriodos periods={periods} />}
          {tab === 'conciliacao' && <TabConciliacao entries={entries} payments={payments} totalEarned={totalEarned} totalPaid={totalPaid} currentBalance={currentBalance} />}
          {tab === 'entradas'    && <TabEntradas entries={entries} showOnlyEarns={showOnlyEarns} setShowOnlyEarns={setShowOnlyEarns} />}
          {tab === 'pagamentos'  && <TabPagamentos payments={payments} />}
        </div>
      </div>

      {/* Nota */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
        <p className="font-semibold mb-1">📌 Regras de cálculo</p>
        <ul className="text-xs space-y-1 text-amber-700 list-disc list-inside">
          <li><strong>Shopee:</strong> 6% sobre cada antecipação + reembolsos ao fabricante</li>
          <li><strong>ML:</strong> 6% sobre cada "Liberação de dinheiro" no extrato Mercado Pago</li>
          <li><strong>Devoluções com prejuízo:</strong> alíquota 0%</li>
          <li><strong>Reembolso ao fabricante</strong> (dano transporte): gera comissão normalmente</li>
          <li><strong>Saldo negativo</strong> = adiantado (pagamentos cobriram meses anteriores ao relatório)</li>
        </ul>
      </div>
    </div>
  );
}

// ── Aba Resumo ────────────────────────────────────────────────────────────────

function TabResumo({ periods }: { periods: CommissionPeriod[] }) {
  const chartData = periods.map((p) => ({
    name: p.label.slice(0, 3) + '/' + p.key.slice(2, 4),
    Comissão: p.commission,
    Pago: p.paid,
  }));
  const shopee = periods.filter((p) => p.channel === 'shopee');
  const ml     = periods.filter((p) => p.channel === 'mercadolivre');

  return (
    <div className="space-y-6">
      {chartData.length > 0 && (
        <>
          <p className="text-sm font-semibold text-gray-700">Comissão vs Pago por Período</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${v}`} />
              <Tooltip formatter={(v) => brl(Number(v ?? 0))} />
              <Legend />
              <Bar dataKey="Comissão" fill="#6366f1" radius={[4,4,0,0]} />
              <Bar dataKey="Pago"     fill="#22c55e" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ChannelSummary label="🟠 Shopee"        periods={shopee} />
        <ChannelSummary label="🟡 Mercado Livre" periods={ml}     />
      </div>
    </div>
  );
}

function ChannelSummary({ label, periods }: { label: string; periods: CommissionPeriod[] }) {
  const total = periods.reduce((s, p) => s + p.commission, 0);
  const paid  = periods.reduce((s, p) => s + p.paid, 0);
  const bal   = total - paid;
  return (
    <div className="rounded-xl border border-gray-200 p-4 space-y-2">
      <p className="font-semibold text-gray-800">{label}</p>
      <div className="space-y-1 text-sm">
        <div className="flex justify-between"><span className="text-gray-500">Comissão gerada</span><span className="font-medium">{brl(total)}</span></div>
        <div className="flex justify-between"><span className="text-gray-500">Pago</span><span className="font-medium text-green-600">{brl(paid)}</span></div>
        <div className="flex justify-between border-t border-gray-100 pt-1">
          <span className="text-gray-700 font-medium">Saldo</span>
          <span className={`font-bold ${bal <= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {bal <= 0 ? `(${brl(Math.abs(bal))} adiant.)` : brl(bal)}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Aba Por Período ───────────────────────────────────────────────────────────

function TabPeriodos({ periods }: { periods: CommissionPeriod[] }) {
  if (!periods.length) return <Empty />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
            {['Período','Canal','Base Liberada','Comissão 6%','Pago','Saldo Mês','Saldo Acum.'].map(h => (
              <th key={h} className={`pb-3 font-semibold ${h !== 'Período' && h !== 'Canal' ? 'text-right' : ''}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {periods.map((p, i) => (
            <tr key={i} className="hover:bg-gray-50">
              <td className="py-3 font-medium text-gray-900">{p.label}</td>
              <td className="py-3">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${p.channel === 'shopee' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  {p.channel === 'shopee' ? 'Shopee' : 'ML'}
                </span>
              </td>
              <td className="py-3 text-right text-gray-700">{brl(p.releasedBase)}</td>
              <td className="py-3 text-right font-semibold text-blue-700">{brl(p.commission)}</td>
              <td className="py-3 text-right text-green-600">{brl(p.paid)}</td>
              <td className={`py-3 text-right font-medium ${p.balancePeriod > 0.01 ? 'text-red-600' : p.balancePeriod < -0.01 ? 'text-green-600' : 'text-gray-400'}`}>
                {p.balancePeriod > 0 ? `+${brl(p.balancePeriod)}` : brl(p.balancePeriod)}
              </td>
              <td className={`py-3 text-right font-bold ${p.accumulatedBalance > 0.01 ? 'text-red-600' : 'text-green-600'}`}>
                {brl(p.accumulatedBalance)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-gray-400 mt-3">* Saldo positivo = devemos; negativo = adiantado</p>
    </div>
  );
}

// ── Aba Conciliação ───────────────────────────────────────────────────────────

function TabConciliacao({ entries, payments, totalEarned, totalPaid, currentBalance }: {
  entries: CommissionEntry[];
  payments: SellerPaymentEntry[];
  totalEarned: number;
  totalPaid: number;
  currentBalance: number;
}) {
  const [filterStatus,  setFilterStatus]  = useState<'all' | ConcilStatus>('all');
  const [filterChannel, setFilterChannel] = useState<'all' | 'shopee' | 'mercadolivre'>('all');

  const rows = useMemo(() => buildConcilRows(entries), [entries]);

  const filtered = useMemo(() => rows.filter((r) => {
    if (filterStatus  !== 'all' && r.status  !== filterStatus)  return false;
    if (filterChannel !== 'all' && r.channel !== filterChannel) return false;
    return true;
  }), [rows, filterStatus, filterChannel]);

  const counts = useMemo(() => ({
    conciliado:   rows.filter(r => r.status === 'conciliado').length,
    sem_pedido:   rows.filter(r => r.status === 'sem_pedido').length,
    pendente:     rows.filter(r => r.status === 'pendente').length,
    sem_comissao: rows.filter(r => r.status === 'sem_comissao').length,
  }), [rows]);

  const liberadosTotal   = filtered.filter(r => r.status !== 'sem_comissao' && r.status !== 'pendente');
  const baseTotal        = liberadosTotal.reduce((s, r) => s + r.releaseAmount, 0);
  const commTotal        = liberadosTotal.reduce((s, r) => s + r.commissionValue, 0);
  const isAdiantado      = currentBalance <= 0;

  return (
    <div className="space-y-5">

      {/* KPIs conciliação */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Base total liberada',  val: brl(rows.filter(r => r.earnsCommission).reduce((s,r)=>s+r.releaseAmount,0)), color:'border-blue-100 bg-blue-50 text-blue-700' },
          { label: 'Comissão gerada',      val: brl(totalEarned), color:'border-indigo-100 bg-indigo-50 text-indigo-700' },
          { label: 'Pago ao vendedor',     val: brl(totalPaid),   color:'border-green-100 bg-green-50 text-green-700' },
          { label: isAdiantado ? 'Adiantado' : 'A Pagar',
            val: brl(Math.abs(currentBalance)),
            color: isAdiantado ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-700' },
        ].map(({ label, val, color }) => (
          <div key={label} className={`rounded-xl border p-3 ${color}`}>
            <p className="text-xs text-gray-500 font-medium">{label}</p>
            <p className="text-lg font-bold mt-1">{val}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 flex-wrap">
          {([
            ['all',          `Todos (${rows.length})`],
            ['conciliado',   `✅ Conciliado (${counts.conciliado})`],
            ['sem_pedido',   `⚠️ Anterior (${counts.sem_pedido})`],
            ['pendente',     `⏳ Em aberto (${counts.pendente})`],
            ['sem_comissao', `❌ Sem comissão (${counts.sem_comissao})`],
          ] as const).map(([val, label]) => (
            <button key={val} onClick={() => setFilterStatus(val as typeof filterStatus)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                filterStatus === val ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          {(['all','shopee','mercadolivre'] as const).map((val) => (
            <button key={val} onClick={() => setFilterChannel(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterChannel === val ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}>
              {val === 'all' ? 'Todos' : val === 'shopee' ? '🟠 Shopee' : '🟡 ML'}
            </button>
          ))}
        </div>
      </div>

      {/* Tabela conciliação */}
      <div className="rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-xs text-gray-500">
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Canal</th>
                <th className="px-4 py-3 font-semibold">Data Liberação</th>
                <th className="px-4 py-3 font-semibold">Descrição / Pedido</th>
                <th className="px-4 py-3 font-semibold text-right">Base (R$)</th>
                <th className="px-4 py-3 font-semibold text-right">Comissão 6%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-10 text-gray-300 text-sm">Nenhuma entrada para este filtro</td></tr>
              ) : filtered.map((row) => (
                <tr key={row.id} className={`hover:bg-gray-50 ${row.status === 'sem_comissao' ? 'opacity-60' : ''}`}>
                  <td className="px-4 py-3">
                    <span className={`inline-flex text-xs font-medium px-2 py-1 rounded-lg border ${({
                      conciliado:   'bg-green-100 text-green-700 border-green-200',
                      sem_pedido:   'bg-amber-100 text-amber-700 border-amber-200',
                      pendente:     'bg-blue-100 text-blue-700 border-blue-200',
                      sem_comissao: 'bg-gray-100 text-gray-500 border-gray-200',
                    }[row.status])}`}>
                      {row.statusLabel}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${row.channel === 'shopee' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {row.channel === 'shopee' ? 'Shopee' : 'ML'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{row.releaseDate}</td>
                  <td className="px-4 py-3 max-w-xs">
                    <p className="text-gray-800 truncate">{row.description}</p>
                    {row.orderId && <p className="text-xs text-gray-400 font-mono mt-0.5">{row.orderId}</p>}
                    {row.noCommissionReason && <p className="text-xs text-amber-600 mt-0.5">{row.noCommissionReason}</p>}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-700">{brl(row.releaseAmount)}</td>
                  <td className="px-4 py-3 text-right">
                    {row.status === 'sem_comissao' ? <span className="text-gray-300">R$ 0,00</span>
                     : row.status === 'pendente'   ? <span className="text-amber-500 font-medium">{brl(row.commissionValue)} <span className="text-xs">(potencial)</span></span>
                     : <span className="text-green-600 font-bold">{brl(row.commissionValue)}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
            {filtered.length > 0 && (
              <tfoot className="bg-gray-900 text-white">
                <tr>
                  <td colSpan={4} className="px-4 py-3 text-sm font-semibold">
                    Subtotal ({liberadosTotal.length} liberações com comissão)
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{brl(baseTotal)}</td>
                  <td className="px-4 py-3 text-right font-bold text-green-400">{brl(commTotal)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Tabela de pagamentos */}
      {payments.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-800">Pagamentos identificados no extrato ({payments.length})</h3>
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="text-xs text-gray-500 text-left">
                  <th className="px-4 py-3 font-semibold">Data</th>
                  <th className="px-4 py-3 font-semibold">Descrição</th>
                  <th className="px-4 py-3 font-semibold text-right">Valor Pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {payments.map((p, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{p.date}</td>
                    <td className="px-4 py-3 text-gray-800 truncate max-w-xs">{p.description}</td>
                    <td className="px-4 py-3 text-right font-bold text-red-500">− {brl(p.amount)}</td>
                  </tr>
                ))}
                <tr className="bg-gray-900 text-white">
                  <td colSpan={2} className="px-4 py-3 text-sm font-semibold">Total pago</td>
                  <td className="px-4 py-3 text-right font-bold text-red-300">− {brl(payments.reduce((s,p) => s+p.amount, 0))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Equação final */}
      <div className={`rounded-xl border p-4 ${currentBalance <= 0 ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
        <p className="text-sm font-semibold text-gray-800 mb-2">Equação de saldo</p>
        <div className="flex items-center gap-3 text-sm flex-wrap">
          <span className="font-mono bg-white border border-gray-200 rounded px-2 py-1">
            Comissão: <strong>{brl(totalEarned)}</strong>
          </span>
          <span className="text-gray-400">−</span>
          <span className="font-mono bg-white border border-gray-200 rounded px-2 py-1">
            Pago: <strong>{brl(totalPaid)}</strong>
          </span>
          <span className="text-gray-400">=</span>
          <span className={`font-mono font-bold px-2 py-1 rounded border ${
            currentBalance <= 0
              ? 'bg-green-100 border-green-300 text-green-800'
              : 'bg-red-100 border-red-300 text-red-700'
          }`}>
            {currentBalance <= 0
              ? `Adiantado: ${brl(Math.abs(currentBalance))}`
              : `A pagar: ${brl(currentBalance)}`}
          </span>
        </div>
        {currentBalance < 0 && (
          <p className="text-xs text-green-700 mt-2">
            ℹ️ Saldo negativo: os pagamentos realizados cobriram comissões de períodos anteriores
            (fora deste relatório). Descontar este valor no próximo pagamento.
          </p>
        )}
      </div>
    </div>
  );
}

// ── Aba Detalhes ──────────────────────────────────────────────────────────────

function TabEntradas({ entries, showOnlyEarns, setShowOnlyEarns }: {
  entries: CommissionEntry[];
  showOnlyEarns: boolean;
  setShowOnlyEarns: (v: boolean) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const filtered = showOnlyEarns ? entries.filter((e) => e.earnsCommission) : entries;

  if (!filtered.length) return <Empty />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{filtered.length} entradas</p>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
          <input type="checkbox" checked={showOnlyEarns} onChange={(e) => setShowOnlyEarns(e.target.checked)} className="rounded" />
          Mostrar apenas com comissão
        </label>
      </div>
      <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
        {filtered.map((entry) => (
          <div key={entry.id}
            className={`rounded-xl border p-3 cursor-pointer transition-colors ${
              entry.earnsCommission ? 'border-green-100 bg-green-50 hover:bg-green-100'
              : entry.isPending     ? 'border-amber-100 bg-amber-50 hover:bg-amber-100'
              :                       'border-gray-100 bg-gray-50 hover:bg-gray-100'
            }`}
            onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}>
            <div className="flex items-center gap-3">
              <div className="shrink-0">
                {entry.earnsCommission ? <CheckCircle size={16} className="text-green-500" />
                 : entry.isPending     ? <Clock size={16} className="text-amber-400" />
                 :                       <AlertCircle size={16} className="text-gray-300" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{entry.description}</p>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                  <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${entry.channel === 'shopee' ? 'bg-orange-100 text-orange-600' : 'bg-yellow-100 text-yellow-600'}`}>
                    {entry.channel === 'shopee' ? 'Shopee' : 'ML'}
                  </span>
                  {entry.date && <span>{entry.date}</span>}
                  {entry.orderId && <span>· {entry.orderId}</span>}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-semibold text-gray-800">{brl(entry.baseAmount)}</p>
                {entry.earnsCommission
                  ? <p className="text-xs text-green-600 font-medium">{brl(entry.commissionValue)}</p>
                  : <p className="text-xs text-gray-400">R$ 0,00</p>}
              </div>
              <div className="shrink-0">
                {expanded === entry.id ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
              </div>
            </div>
            {expanded === entry.id && (
              <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-600">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <span className="text-gray-400">Base</span><span className="font-medium">{brl(entry.baseAmount)}</span>
                  <span className="text-gray-400">Alíquota</span><span className="font-medium">{pctFmt(entry.commissionPct)}</span>
                  <span className="text-gray-400">Comissão</span><span className="font-medium text-green-600">{brl(entry.commissionValue)}</span>
                  {entry.releaseDate && <><span className="text-gray-400">Liberação</span><span>{entry.releaseDate}</span></>}
                  {!entry.earnsCommission && entry.noCommissionReason && (
                    <><span className="text-gray-400">Motivo</span><span className="text-amber-600">{entry.noCommissionReason}</span></>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Aba Pagamentos ────────────────────────────────────────────────────────────

function TabPagamentos({ payments }: { payments: SellerPaymentEntry[] }) {
  if (!payments.length) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        Nenhum pagamento identificado no extrato.
        <p className="text-xs mt-1">
          Verifique o nome do vendedor em{' '}
          <Link to="/encarregado/seller-config" className="text-primary hover:underline">Config. Comissões</Link>.
        </p>
      </div>
    );
  }
  const total = payments.reduce((s, p) => s + p.amount, 0);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-500">{payments.length} pagamento(s)</span>
        <span className="font-bold text-green-700">Total: {brl(total)}</span>
      </div>
      <div className="space-y-2">
        {payments.map((p, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-green-50 border border-green-100">
            <CheckCircle size={16} className="text-green-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{p.description}</p>
              <p className="text-xs text-gray-500">{p.date}</p>
            </div>
            <p className="text-sm font-bold text-green-700 shrink-0">{brl(p.amount)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Aux ───────────────────────────────────────────────────────────────────────

function KpiCard({ label, value, icon, color, note }: {
  label: string; value: string; icon: React.ReactNode; color: string; note?: string;
}) {
  const cls: Record<string, string> = {
    blue:'bg-blue-50 text-blue-600', green:'bg-green-50 text-green-600',
    red:'bg-red-50 text-red-600',   orange:'bg-orange-50 text-orange-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cls[color]}`}>{icon}</div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-gray-900 mt-0.5">{value}</p>
        {note && <p className="text-xs text-gray-400 mt-0.5">{note}</p>}
      </div>
    </div>
  );
}

function Empty() {
  return <div className="text-center py-12 text-gray-400 text-sm">Nenhum dado para exibir</div>;
}
