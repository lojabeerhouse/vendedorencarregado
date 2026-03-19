import { useState } from 'react';
import { Plus, X, Save, User } from 'lucide-react';
import { useReport } from '../../contexts/ReportContext';

export default function AdminSellerConfig() {
  const { sellers, setSellers, activeSellerId, setActiveSellerId } = useReport();
  const [editing, setEditing] = useState<string | null>(null);

  const activeSeller = sellers.find((s) => s.id === activeSellerId) ?? sellers[0];
  const [form, setForm] = useState(activeSeller);
  const [aliasInput, setAliasInput] = useState('');

  function save() {
    setSellers(sellers.map((s) => (s.id === form.id ? form : s)));
    setEditing(null);
    alert('Configurações salvas!');
  }

  function addAlias() {
    if (!aliasInput.trim()) return;
    setForm((f) => ({ ...f, bankAliases: [...f.bankAliases, aliasInput.trim()] }));
    setAliasInput('');
  }

  function removeAlias(alias: string) {
    setForm((f) => ({ ...f, bankAliases: f.bankAliases.filter((a) => a !== alias) }));
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configuração do Vendedor</h1>
        <p className="text-gray-500 text-sm mt-1">
          Configure a taxa de comissão e identificadores bancários do vendedor
        </p>
      </div>

      {sellers.map((seller) => (
        <div
          key={seller.id}
          className={`bg-white rounded-2xl border p-5 space-y-5 ${
            seller.id === activeSellerId ? 'border-primary' : 'border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <User size={20} className="text-primary" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">{seller.name}</p>
                <p className="text-xs text-gray-500">
                  Comissão: {(seller.pct * 100).toFixed(0)}% sobre total líquido
                </p>
              </div>
            </div>
            <button
              onClick={() => { setEditing(seller.id); setForm(seller); setActiveSellerId(seller.id); }}
              className="text-sm text-primary hover:underline font-medium"
            >
              Editar
            </button>
          </div>

          {editing === seller.id && (
            <div className="space-y-4 border-t border-gray-100 pt-4">
              {/* Nome */}
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">Nome completo</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* % Comissão */}
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Taxa de comissão (%)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={(form.pct * 100).toFixed(1)}
                    onChange={(e) => setForm((f) => ({ ...f, pct: parseFloat(e.target.value) / 100 }))}
                    className="w-32 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <span className="text-sm text-gray-500">% sobre total líquido de cada canal</span>
                </div>
              </div>

              {/* Identificadores bancários */}
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Identificadores bancários
                  <span className="text-gray-400 font-normal ml-1">
                    (como o nome aparece no extrato Mercado Pago)
                  </span>
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.bankAliases.map((alias) => (
                    <span
                      key={alias}
                      className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full"
                    >
                      {alias}
                      <button onClick={() => removeAlias(alias)} className="hover:text-red-500">
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ex: Wilson Cruz de Andrade Junior"
                    value={aliasInput}
                    onChange={(e) => setAliasInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addAlias()}
                    className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <button
                    onClick={addAlias}
                    className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-3 py-2 rounded-xl"
                  >
                    <Plus size={14} /> Adicionar
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  ⚠️ O texto deve ser exatamente como aparece no campo "Tipo" do extrato Mercado Pago.
                  Ex: "Pix enviado Wilson Cruz de Andrade Junior"
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={save}
                  className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
                >
                  <Save size={15} /> Salvar
                </button>
                <button
                  onClick={() => setEditing(null)}
                  className="text-sm text-gray-500 hover:text-gray-800 px-4 py-2"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      ))}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700 space-y-1">
        <p className="font-semibold">Como funciona a identificação de pagamentos</p>
        <p className="text-xs text-blue-600">
          O sistema busca os pagamentos ao vendedor no extrato do Mercado Pago usando os identificadores
          cadastrados acima. Se o nome estiver exatamente como aparece nas transações Pix, os pagamentos
          serão detectados automaticamente e deduzidos do saldo devedor.
        </p>
      </div>
    </div>
  );
}
