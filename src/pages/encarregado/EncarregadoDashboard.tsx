import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  DollarSign, TrendingUp, AlertTriangle, Upload,
  ShoppingBag, BarChart2, ArrowRight, Clock,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { useReport } from '../../contexts/ReportContext';

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Formatter tipado corretamente para o Recharts
const tooltipFormatter = (value: unknown) => {
  return [brl(Number(value ?? 0)), ''];
};

// ── Empty state ────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 text-center px-4">
      <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center">
        <BarChart2 size={40} className="text-primary" />
      </div>
      <div>
        <h2 className="text-xl font-bold text-gray-900">Nenhum dado disponível</h2>
        <p className="text-gray-500 text-sm mt-2 max-w-md">
          Para visualizar o dashboard, faça upload dos relatórios de vendas
          e extratos dos marketplaces e gere o relatório de comissões.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          to="/encarregado/upload"
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold px-6 py-3 rounded-xl transition-colors"
        >
          <Upload size={18} /> Fazer Upload Agora
        </Link>
        <Link
          to="/encarregado/seller-config"
          className="flex items-center gap-2 border border-gray-200 hover:border-gray-300 text-gray-700 font-medium px-6 py-3 rounded-xl transition-colors"
        >
          Configurar Vendedor <ArrowRight size={16} />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 max-w-lg w-full text-left">
        <StepCard step="1" title="Configure o vendedor"  desc="Defina nome, % de comissão e identificadores bancários em Config. Comissões." />
        <StepCard step="2" title="Faça o upload"         desc="Envie os relatórios da Shopee e do Mercado Livre. O sistema detecta o tipo automaticamente." />
        <StepCard step="3" title="Gere o relatório"      desc='Clique em "Gerar Relatório" para calcular as comissões com base nos dados enviados.' />
        <StepCard step="4" title="Acompanhe aqui"        desc="O dashboard exibe KPIs, gráficos e saldo consolidado após o relatório ser gerado." />
      </div>
    </div>
  );
}

function StepCard({ step, title, desc }: { step: string; title: string; desc: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-1">
      <div className="flex items-center gap-2">
        <span className="w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
          {step}
        </span>
        <p className="text-sm font-semibold text-gray-900">{title}</p>
      </div>
      <p className="text-xs text-gray-500 pl-8">{desc}</p>
    </div>
  );
}

// ── Dashboard com dados ────────────────────────────────────────────────────
export default function EncarregadoDashboard() {
  const { report, datasets } = useReport();

  if (!report) return <EmptyState />;

  const {
    totalEarned, totalPaid, currentBalance, pendingFutureCommission,
    periods, entries, sellerName, pct,
  } = report;

  const isAdiantado = currentBalance < 0;

  // Gráfico barras por período
  const chartData = useMemo(() =>
    periods.map((p) => ({
      name: p.label.slice(0, 3) + '/' + p.key.slice(2, 4),
      Comissão: p.commission,
      Pago: p.paid,
    })),
    [periods]
  );

  // Pizza por canal
  const shopeeTotal = periods
    .filter(p => p.channel === 'shopee')
    .reduce((s, p) => s + p.commission, 0);
  const mlTotal = periods
    .filter(p => p.channel === 'mercadolivre')
    .reduce((s, p) => s + p.commission, 0);
  const pieData = [
    { name: 'Shopee',         value: Math.round(shopeeTotal * 100) / 100 },
    { name: 'Mercado Livre',  value: Math.round(mlTotal    * 100) / 100 },
  ].filter(d => d.value > 0);
  const PIE_COLORS = ['#f97316', '#eab308'];

  // Últimas entradas com comissão
  const recentEntries = useMemo(() =>
    entries
      .filter(e => e.earnsCommission && e.releaseDate)
      .sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''))
      .slice(0, 8),
    [entries]
  );

  // Contadores de datasets
  const dsShopeeWallet = datasets.filter(d => d.fileType === 'shopee_wallet').length;
  const dsShopeeOrders = datasets.filter(d => d.fileType === 'shopee_orders').length;
  const dsMLOrders     = datasets.filter(d => d.fileType === 'ml_orders').length;
  const dsMLStatement  = datasets.filter(d => d.fileType === 'ml_statement').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Vendedor: <strong>{sellerName}</strong> · Comissão: {(pct * 100).toFixed(0)}% sobre total líquido
          </p>
        </div>
        <Link
          to="/encarregado/upload"
          className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <Upload size={15} /> Atualizar dados
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Comissão Gerada"
          value={brl(totalEarned)}
          icon={<TrendingUp size={20} />}
          color="blue"
          sub={`${periods.filter(p => p.commission > 0).length} períodos`}
        />
        <KpiCard
          label="Total Pago"
          value={brl(totalPaid)}
          icon={<DollarSign size={20} />}
          color="green"
          sub={`${report.payments.length} pagamento(s)`}
        />
        <KpiCard
          label={isAdiantado ? 'Adiantado' : 'A Pagar'}
          value={brl(Math.abs(currentBalance))}
          icon={<AlertTriangle size={20} />}
          color={isAdiantado ? 'green' : 'red'}
          sub={isAdiantado ? 'Vendedor está adiantado' : 'Devemos ao vendedor'}
        />
        <KpiCard
          label="Comissão Futura"
          value={brl(pendingFutureCommission)}
          icon={<Clock size={20} />}
          color="orange"
          sub="Vendas ainda em aberto"
        />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Barras */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Comissão vs Pago por Período</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `R$${v}`} />
                <Tooltip formatter={tooltipFormatter} />
                <Legend />
                <Bar dataKey="Comissão" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Pago"     fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-gray-300 text-sm">
              Sem dados suficientes para o gráfico
            </div>
          )}
        </div>

        {/* Pizza canal */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Por Canal</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  dataKey="value"
                  label={({ name, percent }: { name?: string; percent?: number }) =>
                    `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`
                  }
                  labelLine={false}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={tooltipFormatter} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-gray-300 text-sm">
              Sem dados
            </div>
          )}
        </div>
      </div>

      {/* Tabela liberações recentes */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Últimas Liberações com Comissão</h3>
          <Link
            to="/encarregado/commissions"
            className="text-sm text-primary hover:underline flex items-center gap-1"
          >
            Ver tudo <ArrowRight size={13} />
          </Link>
        </div>
        {recentEntries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                  <th className="pb-2 font-semibold">Data</th>
                  <th className="pb-2 font-semibold">Canal</th>
                  <th className="pb-2 font-semibold">Descrição</th>
                  <th className="pb-2 font-semibold text-right">Base</th>
                  <th className="pb-2 font-semibold text-right">Comissão</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentEntries.map((e) => (
                  <tr key={e.id} className="hover:bg-gray-50">
                    <td className="py-2.5 text-gray-500 whitespace-nowrap">{e.releaseDate}</td>
                    <td className="py-2.5">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        e.channel === 'shopee'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {e.channel === 'shopee' ? 'Shopee' : 'ML'}
                      </span>
                    </td>
                    <td className="py-2.5 text-gray-700 max-w-xs truncate">{e.description}</td>
                    <td className="py-2.5 text-right text-gray-700">{brl(e.baseAmount)}</td>
                    <td className="py-2.5 text-right font-semibold text-green-600">
                      {brl(e.commissionValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-8">
            Nenhuma liberação encontrada. Faça upload dos extratos para ver os dados.
          </p>
        )}
      </div>

      {/* Arquivos carregados */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <ShoppingBag size={18} className="text-primary" /> Arquivos Carregados
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {([
            { label: 'Carteira Shopee',    count: dsShopeeWallet, color: 'orange' },
            { label: 'Pedidos Shopee',     count: dsShopeeOrders, color: 'orange' },
            { label: 'Vendas ML',          count: dsMLOrders,     color: 'yellow' },
            { label: 'Extrato Merc. Pago', count: dsMLStatement,  color: 'blue'   },
          ] as const).map(({ label, count, color }) => {
            const bg: Record<string, string> = {
              orange: count > 0 ? 'border-orange-200 bg-orange-50' : 'border-gray-100 bg-gray-50',
              yellow: count > 0 ? 'border-yellow-200 bg-yellow-50' : 'border-gray-100 bg-gray-50',
              blue:   count > 0 ? 'border-blue-200 bg-blue-50'     : 'border-gray-100 bg-gray-50',
            };
            const txt: Record<string, string> = {
              orange: 'text-orange-600',
              yellow: 'text-yellow-600',
              blue:   'text-blue-600',
            };
            return (
              <div key={label} className={`rounded-xl p-3 border ${bg[color]}`}>
                <p className="text-xs font-medium text-gray-600">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${count > 0 ? txt[color] : 'text-gray-300'}`}>
                  {count}
                </p>
                <p className="text-xs text-gray-400">{count > 0 ? 'arquivo(s)' : 'nenhum'}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── KPI Card ────────────────────────────────────────────────────────────────
function KpiCard({ label, value, icon, color, sub }: {
  label: string; value: string; icon: React.ReactNode; color: string; sub?: string;
}) {
  const colors: Record<string, string> = {
    blue:   'bg-blue-50 text-blue-600',
    green:  'bg-green-50 text-green-600',
    red:    'bg-red-50 text-red-600',
    orange: 'bg-orange-50 text-orange-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
