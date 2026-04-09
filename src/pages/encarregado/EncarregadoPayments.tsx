import { useState, useEffect } from 'react';
import { Plus, DollarSign, X, TrendingDown, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/useAuth';
import { useAppData } from '../../contexts/useAppData';
import {
  fetchManualPayments, saveManualPayment, deleteManualPaymentDoc,
  type ManualPayment,
} from '../../lib/firestoreService';

const METHOD_MAP = {
  pix:      { label: 'PIX',           color: 'bg-blue-50 text-blue-600' },
  transfer: { label: 'Transferência', color: 'bg-purple-50 text-purple-600' },
  cash:     { label: 'Dinheiro',      color: 'bg-green-50 text-green-600' },
};

function fmt(v: number) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }

const inputCls = 'w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all';

function PaymentModal({ sellerNames, onSave, onClose }: {
  sellerNames: string[];
  onSave: (p: Omit<ManualPayment, 'id'>) => void;
  onClose: () => void;
}) {
  const emptyForm = {
    seller: sellerNames[0] ?? '',
    amount: '',
    method: 'pix' as ManualPayment['method'],
    notes: '',
    date: '',
  };
  const [form, setForm] = useState(emptyForm);
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) return;
    onSave({ ...form, amount });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Registrar Pagamento</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Vendedor *</label>
            <select className={inputCls} required value={form.seller} onChange={e => set('seller', e.target.value)}>
              {sellerNames.length === 0
                ? <option value="">Nenhum vendedor cadastrado</option>
                : sellerNames.map(s => <option key={s} value={s}>{s}</option>)
              }
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Valor (R$) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">R$</span>
                <input
                  className={inputCls + ' pl-9'}
                  required type="number" min="0.01" step="0.01"
                  placeholder="0,00"
                  value={form.amount}
                  onChange={e => set('amount', e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Data *</label>
              <input
                className={inputCls}
                required type="date"
                value={form.date}
                onChange={e => set('date', e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Forma de pagamento</label>
            <div className="flex gap-2">
              {(Object.entries(METHOD_MAP) as [ManualPayment['method'], typeof METHOD_MAP[keyof typeof METHOD_MAP]][]).map(([k, v]) => (
                <button
                  key={k} type="button"
                  onClick={() => set('method', k)}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium border-2 transition-colors ${
                    form.method === k ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Observação</label>
            <input
              className={inputCls}
              placeholder="Ex: Ref. Dezembro, adiantamento, etc."
              value={form.notes}
              onChange={e => set('notes', e.target.value)}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors">
              Cancelar
            </button>
            <button type="submit" className="flex-1 py-2 text-sm font-medium bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors">
              Registrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EncarregadoPayments() {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid;
  const { sellers } = useAppData();
  const sellerNames = sellers.map(s => s.name);

  const [payments, setPayments] = useState<ManualPayment[]>([]);
  const [modal, setModal]       = useState(false);
  const [filterSeller, setFilterSeller] = useState('');

  useEffect(() => {
    if (uid) {
      fetchManualPayments(uid).then(setPayments).catch(console.error);
    }
  }, [uid]);

  const filtered   = payments.filter(p => !filterSeller || p.seller === filterSeller);
  const totalPaid  = filtered.reduce((s, p) => s + p.amount, 0);
  const totalGeral = payments.reduce((s, p) => s + p.amount, 0);

  const handleSave = (data: Omit<ManualPayment, 'id'>) => {
    const [y, m, d] = data.date.split('-');
    const payment: ManualPayment = {
      ...data,
      id:   crypto.randomUUID(),
      date: `${d}/${m}/${y}`,
    };
    setPayments(prev => [payment, ...prev]);
    if (uid) saveManualPayment(uid, payment).catch(console.error);
    setModal(false);
  };

  const handleDelete = (id: string) => {
    setPayments(prev => prev.filter(p => p.id !== id));
    if (uid) deleteManualPaymentDoc(uid, id).catch(console.error);
  };

  const selectCls = 'text-sm px-3 py-2 rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none bg-white';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pagamentos</h1>
          <p className="text-gray-500 text-sm mt-1">Repasses realizados aos vendedores</p>
        </div>
        <button
          onClick={() => setModal(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          <Plus size={18}/>
          Registrar pagamento
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-success-light flex items-center justify-center shrink-0">
            <DollarSign size={20} className="text-success"/>
          </div>
          <div>
            <p className="text-xs text-gray-500">Total Pago (filtro)</p>
            <p className="text-xl font-bold text-gray-900">{fmt(totalPaid)}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-success-light flex items-center justify-center shrink-0">
            <TrendingDown size={20} className="text-success"/>
          </div>
          <div>
            <p className="text-xs text-gray-500">Total Pago (geral)</p>
            <p className="text-xl font-bold text-gray-900">{fmt(totalGeral)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <select className={selectCls} value={filterSeller} onChange={e => setFilterSeller(e.target.value)}>
            <option value="">Todos os vendedores</option>
            {sellerNames.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <span className="text-sm text-gray-500 ml-auto">{filtered.length} registro{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <DollarSign size={40} className="mx-auto mb-3 opacity-40"/>
            <p className="text-sm">Nenhum pagamento registrado.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100">
                <tr>
                  {['Data','Vendedor','Valor','Forma','Observação',''].map((h, i) => (
                    <th key={i} className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const method = METHOD_MAP[p.method];
                  return (
                    <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 text-gray-600 whitespace-nowrap">{p.date}</td>
                      <td className="py-3 px-4 font-medium text-gray-900">{p.seller}</td>
                      <td className="py-3 px-4 font-bold text-success whitespace-nowrap">{fmt(p.amount)}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${method.color}`}>
                          {method.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500">{p.notes || '—'}</td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="text-gray-300 hover:text-red-400 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={15}/>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-gray-200 bg-gray-50">
                <tr>
                  <td colSpan={2} className="py-3 px-4 text-xs font-semibold text-gray-500">TOTAL</td>
                  <td className="py-3 px-4 font-bold text-success">{fmt(totalPaid)}</td>
                  <td colSpan={3}/>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {modal && <PaymentModal sellerNames={sellerNames} onSave={handleSave} onClose={() => setModal(false)} />}
    </div>
  );
}
