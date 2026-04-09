import { TrendingUp, DollarSign, Clock, CheckCircle, ShoppingBag } from 'lucide-react';
import { useReport } from '../../contexts/ReportContext';

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function SellerDashboard() {
  const { report } = useReport();

  if (!report) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center px-4">
        <ShoppingBag size={40} className="text-gray-300" />
        <div>
          <h2 className="text-xl font-bold text-gray-900">Nenhum dado disponível</h2>
          <p className="text-gray-500 text-sm mt-1">O relatório de comissões ainda não foi gerado.</p>
        </div>
      </div>
    );
  }

  const { entries, payments, totalEarned, totalPaid, currentBalance, pendingFutureCommission } = report;

  const totalSold = entries
    .filter(e => e.earnsCommission)
    .reduce((s, e) => s + e.baseAmount, 0);

  const releasedCommission = totalEarned;

  const myOrders = entries.filter(e => e.earnsCommission || e.isPending);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Meu Painel</h1>
        <p className="text-gray-500 text-sm mt-1">Resumo das suas comissões</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card icon={<ShoppingBag size={20} />} label="Total Vendido"       value={formatCurrency(totalSold)}                           color="bg-primary-light text-primary" />
        <Card icon={<TrendingUp size={20} />}  label="Comissão Gerada"     value={formatCurrency(totalEarned + pendingFutureCommission)} color="bg-primary-light text-primary" />
        <Card icon={<CheckCircle size={20} />} label="Comissão Liberada"   value={formatCurrency(releasedCommission)}                   color="bg-success-light text-success" />
        <Card icon={<DollarSign size={20} />}  label="Já Recebido"         value={formatCurrency(totalPaid)}                            color="bg-success-light text-success" />
        <Card icon={<Clock size={20} />}       label="Saldo a Receber"     value={formatCurrency(currentBalance)}                       color="bg-warning-light text-warning" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Meus Pedidos</h3>
        {myOrders.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">Nenhum pedido encontrado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-2 font-medium text-gray-500">Pedido</th>
                  <th className="text-left py-3 px-2 font-medium text-gray-500">Canal</th>
                  <th className="text-left py-3 px-2 font-medium text-gray-500">Descrição</th>
                  <th className="text-right py-3 px-2 font-medium text-gray-500">Base</th>
                  <th className="text-right py-3 px-2 font-medium text-gray-500">Comissão</th>
                  <th className="text-left py-3 px-2 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {myOrders.map(e => (
                  <tr key={e.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-2 font-mono text-xs">{e.orderId ?? e.id}</td>
                    <td className="py-3 px-2">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${e.channel === 'shopee' ? 'bg-orange-50 text-orange-600' : 'bg-yellow-50 text-yellow-700'}`}>
                        {e.channel === 'shopee' ? 'Shopee' : 'Mercado Livre'}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-gray-600 max-w-xs truncate">{e.description}</td>
                    <td className="py-3 px-2 text-right">{formatCurrency(e.baseAmount)}</td>
                    <td className="py-3 px-2 text-right font-medium">{formatCurrency(e.commissionValue)}</td>
                    <td className="py-3 px-2">
                      {e.isPending
                        ? <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium text-warning bg-warning-light">Pendente</span>
                        : e.earnsCommission
                        ? <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium text-success bg-success-light">Liberado</span>
                        : <span className="inline-block px-2.5 py-1 rounded-full text-xs font-medium text-danger bg-danger-light">Sem comissão</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Pagamentos Recebidos</h3>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">Nenhum pagamento registrado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-2 font-medium text-gray-500">Data</th>
                  <th className="text-right py-3 px-2 font-medium text-gray-500">Valor</th>
                  <th className="text-left py-3 px-2 font-medium text-gray-500">Descrição</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-2">{p.date}</td>
                    <td className="py-3 px-2 text-right font-medium text-success">{formatCurrency(p.amount)}</td>
                    <td className="py-3 px-2 text-gray-500">{p.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Card({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>{icon}</div>
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-lg font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}
