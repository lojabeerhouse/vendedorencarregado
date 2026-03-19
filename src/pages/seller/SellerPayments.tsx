import { useReport } from '../../contexts/ReportContext';
import { DollarSign, CheckCircle, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

function brl(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function SellerPayments() {
  const { report } = useReport();

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3 text-center">
        <DollarSign size={40} className="text-gray-200" />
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

  const { payments, totalPaid, totalEarned, currentBalance, sellerName } = report;
  const isAdiantado = currentBalance < 0;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Pagamentos</h1>
        <p className="text-sm text-gray-500 mt-1">
          Histórico de pagamentos ao vendedor: <strong>{sellerName}</strong>
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 font-medium">Comissão Total Gerada</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{brl(totalEarned)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 font-medium">Total Pago</p>
          <p className="text-xl font-bold text-green-600 mt-1">{brl(totalPaid)}</p>
        </div>
        <div className={`rounded-2xl border p-4 ${isAdiantado ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <p className="text-xs font-medium text-gray-600">{isAdiantado ? 'Adiantado' : 'A Pagar'}</p>
          <p className={`text-xl font-bold mt-1 ${isAdiantado ? 'text-green-700' : 'text-red-600'}`}>
            {brl(Math.abs(currentBalance))}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {isAdiantado ? 'Pagamentos cobrem períodos anteriores' : 'Devemos ao vendedor'}
          </p>
        </div>
      </div>

      {/* Lista de pagamentos */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h2 className="font-semibold text-gray-900 mb-4">
          Pagamentos Realizados ({payments.length})
        </h2>

        {payments.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm space-y-1">
            <Clock size={32} className="mx-auto text-gray-200 mb-2" />
            <p>Nenhum pagamento identificado no extrato.</p>
            <p className="text-xs">
              Verifique se o nome do vendedor está configurado corretamente em{' '}
              <Link to="/admin/seller-config" className="text-primary hover:underline">
                Config. Comissões
              </Link>.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {payments.map((p, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-4 rounded-xl bg-green-50 border border-green-100"
              >
                <CheckCircle size={18} className="text-green-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {p.description}
                  </p>
                  <p className="text-xs text-gray-500">{p.date}</p>
                </div>
                <p className="text-sm font-bold text-green-700 shrink-0">
                  {brl(p.amount)}
                </p>
              </div>
            ))}

            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-gray-900 text-white mt-2">
              <span className="text-sm font-semibold">Total pago</span>
              <span className="text-base font-bold">{brl(totalPaid)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-700 space-y-1">
        <p className="font-semibold text-sm">Como os pagamentos são identificados</p>
        <p>
          O sistema busca no extrato do Mercado Pago por transações Pix cujo campo
          "Tipo" contém o nome do vendedor cadastrado em{' '}
          <Link to="/admin/seller-config" className="font-medium underline">
            Config. Comissões
          </Link>.
          Exemplo: <em>"Pix enviado Wilson Cruz de Andrade Junior"</em>
        </p>
      </div>
    </div>
  );
}
