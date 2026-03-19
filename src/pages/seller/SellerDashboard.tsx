import { TrendingUp, DollarSign, Clock, CheckCircle, ShoppingBag } from 'lucide-react';

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const summary = {
    totalSold: 11099.24,
    commissionGenerated: 3383.26,
    commissionReleased: 2927.22,
    totalReceived: 2927.22,
    balanceToReceive: 456.04,
};

// Vendas mensais por marketplace — base: relatório Wilson jan/2026
const myOrders = [
  { id: '1',  orderNumber: 'SHP-JUL', marketplace: 'Shopee',        value: 561.08,   commission: 48.12,   status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '2',  orderNumber: 'SHP-AGO', marketplace: 'Shopee',        value: 309.31,   commission: 670.97,  status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '3',  orderNumber: 'SHP-SET', marketplace: 'Shopee',        value: 555.72,   commission: 363.14,  status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '4',  orderNumber: 'SHP-OUT', marketplace: 'Shopee',        value: 991.84,   commission: 890.76,  status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '5',  orderNumber: 'SHP-NOV', marketplace: 'Shopee',        value: 346.13,   commission: 622.66,  status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '6',  orderNumber: 'SHP-DEZ', marketplace: 'Shopee',        value: 0,        commission: 295.10,  status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '7',  orderNumber: 'ML-OUT',  marketplace: 'Mercado Livre', value: 302.58,   commission: 18.15,   status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '8',  orderNumber: 'ML-NOV',  marketplace: 'Mercado Livre', value: 6855.27,  commission: 411.32,  status: 'Entregue', statusColor: 'text-success bg-success-light' },
  { id: '9',  orderNumber: 'ML-DEZ',  marketplace: 'Mercado Livre', value: 1050.64,  commission: 63.04,   status: 'Entregue', statusColor: 'text-success bg-success-light' },
];

// PIX recebidos — base: relatório Wilson jan/2026
const myPayments = [
  { id: '1', date: '30/09/2025', amount: 638.21,  notes: 'PIX Ref. Setembro' },
  { id: '2', date: '18/10/2025', amount: 680.71,  notes: 'PIX Ref. Outubro' },
  { id: '3', date: '07/11/2025', amount: 100.90,  notes: 'PIX Ref. Novembro' },
  { id: '4', date: '10/11/2025', amount: 890.76,  notes: 'PIX Ref. Novembro' },
  { id: '5', date: '05/12/2025', amount: 350.00,  notes: 'PIX Ref. Dezembro' },
  { id: '6', date: '12/12/2025', amount: 367.54,  notes: 'PIX Ref. Dezembro' },
];

export default function SellerDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Meu Painel</h1>
        <p className="text-gray-500 text-sm mt-1">Resumo das suas comissões</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card icon={<ShoppingBag size={20} />} label="Total Vendido" value={formatCurrency(summary.totalSold)} color="bg-primary-light text-primary" />
        <Card icon={<TrendingUp size={20} />} label="Comissão Gerada" value={formatCurrency(summary.commissionGenerated)} color="bg-primary-light text-primary" />
        <Card icon={<CheckCircle size={20} />} label="Comissão Liberada" value={formatCurrency(summary.commissionReleased)} color="bg-success-light text-success" />
        <Card icon={<DollarSign size={20} />} label="Já Recebido" value={formatCurrency(summary.totalReceived)} color="bg-success-light text-success" />
        <Card icon={<Clock size={20} />} label="Saldo a Receber" value={formatCurrency(summary.balanceToReceive)} color="bg-warning-light text-warning" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Meus Pedidos</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-2 font-medium text-gray-500">Pedido</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500">Marketplace</th>
                <th className="text-right py-3 px-2 font-medium text-gray-500">Valor</th>
                <th className="text-right py-3 px-2 font-medium text-gray-500">Comissão</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody>
              {myOrders.map(o => (
                <tr key={o.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-2 font-mono text-xs">{o.orderNumber}</td>
                  <td className="py-3 px-2">{o.marketplace}</td>
                  <td className="py-3 px-2 text-right">{formatCurrency(o.value)}</td>
                  <td className="py-3 px-2 text-right font-medium">{formatCurrency(o.commission)}</td>
                  <td className="py-3 px-2">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${o.statusColor}`}>{o.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Pagamentos Recebidos</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-2 font-medium text-gray-500">Data</th>
                <th className="text-right py-3 px-2 font-medium text-gray-500">Valor</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500">Observação</th>
              </tr>
            </thead>
            <tbody>
              {myPayments.map(p => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-2">{p.date}</td>
                  <td className="py-3 px-2 text-right font-medium text-success">{formatCurrency(p.amount)}</td>
                  <td className="py-3 px-2 text-gray-500">{p.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
