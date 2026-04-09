import { useState, useMemo } from 'react';
import { FileSpreadsheet, CheckCircle, AlertCircle, Clock, X, ChevronDown } from 'lucide-react';
import { useAppData } from '../../contexts/useAppData';

function fmt(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-lg font-bold mt-0.5 ${color}`}>{value}</p>
    </div>
  );
}

// ── Pending review card ──────────────────────────────────────────────────────
function PendingCard({ tx, sellers, onConfirm, onReject, onReassign }: {
  tx: ReturnType<typeof useAppData>['transactions'][number];
  sellers: ReturnType<typeof useAppData>['sellers'];
  onConfirm: () => void;
  onReject: () => void;
  onReassign: (sellerId: string) => void;
}) {
  const [showOther, setShowOther] = useState(false);

  return (
    <div className="bg-white border border-warning/30 rounded-xl overflow-hidden">
      <div className="flex items-start gap-3 p-4">
        <Clock size={18} className="text-warning mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs text-gray-500">{tx.date}</span>
            <span className={`text-xs font-bold ${tx.amount >= 0 ? 'text-success' : 'text-danger'}`}>
              {tx.amount >= 0 ? '+' : ''}{fmt(tx.amount)}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-800 truncate" title={tx.description}>{tx.description}</p>
          <p className="text-xs text-gray-500 mt-1">
            Possível correspondência: <span className="font-semibold text-warning">{tx.matchedSellerName}</span>
            {tx.confidence !== undefined && (
              <span className="ml-1 text-gray-400">({Math.round(tx.confidence * 100)}% de confiança)</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onConfirm}
            className="flex items-center gap-1 text-xs font-medium text-success bg-success-light hover:bg-success hover:text-white px-3 py-1.5 rounded-lg transition-colors"
          >
            <CheckCircle size={13} /> Confirmar
          </button>
          <button
            onClick={onReject}
            className="flex items-center gap-1 text-xs font-medium text-gray-500 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors"
          >
            <X size={13} /> Rejeitar
          </button>
          <button
            onClick={() => setShowOther(o => !o)}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            title="Atribuir a outro vendedor"
          >
            <ChevronDown size={15} className={`transition-transform ${showOther ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Other sellers */}
      {showOther && (
        <div className="border-t border-gray-100 px-4 py-3 bg-gray-50 flex flex-wrap gap-2 items-center">
          <span className="text-xs text-gray-500">Atribuir a:</span>
          {sellers.map(s => (
            <button
              key={s.id}
              onClick={() => { onReassign(s.id); setShowOther(false); }}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                s.id === tx.matchedSellerId
                  ? 'border-warning bg-warning/10 text-warning font-medium'
                  : 'border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Candidates */}
      {tx.candidateSellers && tx.candidateSellers.length > 1 && (
        <div className="border-t border-gray-100 px-4 py-2 flex gap-2 items-center flex-wrap">
          <span className="text-xs text-gray-400">Outras sugestões:</span>
          {tx.candidateSellers.slice(1, 4).map(c => (
            <span key={c.id} className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
              {c.name} ({Math.round(c.confidence * 100)}%)
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function EncarregadoTransactions() {
  const { transactions, sellers, confirmMatch, rejectMatch, reassignMatch } = useAppData();
  const [filterSource, setFilterSource] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const pending = transactions.filter(t => t.matchStatus === 'pending_review');
  const rest     = transactions.filter(t => t.matchStatus !== 'pending_review');

  const filtered = useMemo(() => rest.filter(t =>
    (!filterSource || (t.source ?? '') === filterSource) &&
    (!filterStatus || t.matchStatus === filterStatus)
  ), [rest, filterSource, filterStatus]);

  const totalCredits   = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const totalMatched   = transactions.filter(t => t.matchStatus === 'matched').length;
  const totalUnmatched = transactions.filter(t => t.matchStatus === 'unmatched').length;
  const pendingAmount  = transactions.filter(t => t.matchStatus === 'unmatched' && t.amount > 0).reduce((s, t) => s + t.amount, 0);

  const selectCls = 'text-sm px-3 py-2 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none bg-white';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Transações</h1>
        <p className="text-gray-500 text-sm mt-1">Extrato bancário e conciliação de pagamentos</p>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <SummaryCard label="Total Entradas"   value={fmt(totalCredits)}         color="text-success" />
        <SummaryCard label="Conciliadas"      value={totalMatched.toString()}    color="text-success" />
        <SummaryCard label="Não Conciliadas"  value={totalUnmatched.toString()}  color="text-warning" />
        <SummaryCard label="Valor Pendente"   value={fmt(pendingAmount)}         color="text-warning" />
      </div>

      {/* Pendentes de revisão */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-warning" />
            <h2 className="font-semibold text-gray-900">Aguardando revisão ({pending.length})</h2>
            <span className="text-xs text-gray-500">— Detectadas automaticamente, confirme ou rejeite</span>
          </div>
          <div className="space-y-2">
            {pending.map(tx => (
              <PendingCard
                key={tx.id}
                tx={tx}
                sellers={sellers}
                onConfirm={() => confirmMatch(tx.id, tx.matchedSellerId!)}
                onReject={() => rejectMatch(tx.id)}
                onReassign={sid => reassignMatch(tx.id, sid)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 flex gap-3 flex-wrap items-center">
        <select className={selectCls} value={filterSource} onChange={e => setFilterSource(e.target.value)}>
          <option value="">Todas as origens</option>
          <option value="Shopee">Shopee</option>
          <option value="Mercado Livre">Mercado Livre</option>
          <option value="PIX">PIX</option>
          <option value="Outro">Outro</option>
        </select>
        <select className={selectCls} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">Todos os status</option>
          <option value="matched">Conciliadas</option>
          <option value="unmatched">Não conciliadas</option>
        </select>
        <span className="text-sm text-gray-500 ml-auto">{filtered.length} registro{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <FileSpreadsheet size={40} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm">Nenhuma transação encontrada.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100">
                <tr>
                  {['Data','Descrição','Origem','Tipo','Valor','Conciliação','Vendedor'].map(h => (
                    <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const isCredit = t.amount >= 0;
                  return (
                    <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">{t.date}</td>
                      <td className="py-3 px-4 text-gray-800 max-w-[220px] truncate" title={t.description}>{t.description}</td>
                      <td className="py-3 px-4">
                        {t.source && (
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                            t.source === 'Shopee'        ? 'bg-orange-50 text-orange-600' :
                            t.source === 'Mercado Livre' ? 'bg-yellow-50 text-yellow-700' :
                            t.source === 'PIX'           ? 'bg-blue-50 text-blue-600'     :
                            'bg-gray-100 text-gray-500'
                          }`}>{t.source}</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-medium ${isCredit ? 'text-success' : 'text-danger'}`}>
                          {isCredit ? 'Entrada' : 'Saída'}
                        </span>
                      </td>
                      <td className={`py-3 px-4 text-right font-medium whitespace-nowrap ${isCredit ? 'text-success' : 'text-danger'}`}>
                        {isCredit ? '+' : ''}{fmt(t.amount)}
                      </td>
                      <td className="py-3 px-4">
                        {t.matchStatus === 'matched'
                          ? <span className="inline-flex items-center gap-1 text-xs text-success"><CheckCircle size={13}/> Conciliada</span>
                          : <span className="inline-flex items-center gap-1 text-xs text-gray-400"><AlertCircle size={13}/> Pendente</span>
                        }
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-600">
                        {t.matchedSellerName
                          ? <span className="font-medium">{t.matchedSellerName}</span>
                          : <span className="text-gray-300">—</span>
                        }
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 text-center">
        Importe extratos bancários em <span className="font-medium">Upload de Relatórios</span> para popular esta tela automaticamente.
      </p>
    </div>
  );
}
