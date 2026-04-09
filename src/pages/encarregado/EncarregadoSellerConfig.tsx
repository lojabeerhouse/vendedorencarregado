import { useState } from 'react';
import { Plus, X, Save, User, Trash2 } from 'lucide-react';
import { useReport } from '../../contexts/useReport';
import type { SellerConfig } from '../../types';

const EMPTY_NEW: Omit<SellerConfig, 'id'> = { name: '', pct: 0.06, bankAliases: [] };

export default function EncarregadoSellerConfig() {
  const { sellers, setSellers, activeSellerId, setActiveSellerId } = useReport();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<SellerConfig | null>(null);
  const [aliasInput, setAliasInput] = useState('');

  const [isCreating, setIsCreating] = useState(false);
  const [newForm, setNewForm] = useState<Omit<SellerConfig, 'id'>>(EMPTY_NEW);
  const [newAliasInput, setNewAliasInput] = useState('');

  function startEdit(seller: SellerConfig) {
    setEditing(seller.id);
    setForm(seller);
    setActiveSellerId(seller.id);
    setAliasInput('');
  }

  function save() {
    if (!form) return;
    setSellers(sellers.map((s) => (s.id === form.id ? form : s)));
    setEditing(null);
    setForm(null);
  }

  function deleteSeller(id: string) {
    const updated = sellers.filter((s) => s.id !== id);
    setSellers(updated);
    if (activeSellerId === id) setActiveSellerId(updated[0]?.id ?? '');
    if (editing === id) { setEditing(null); setForm(null); }
  }

  function addAlias() {
    if (!aliasInput.trim() || !form) return;
    setForm((f) => f ? { ...f, bankAliases: [...f.bankAliases, aliasInput.trim()] } : f);
    setAliasInput('');
  }

  function removeAlias(alias: string) {
    setForm((f) => f ? { ...f, bankAliases: f.bankAliases.filter((a) => a !== alias) } : f);
  }

  function createSeller() {
    if (!newForm.name.trim()) return;
    const seller: SellerConfig = { id: Date.now().toString(), ...newForm };
    const updated = [...sellers, seller];
    setSellers(updated);
    setActiveSellerId(seller.id);
    setIsCreating(false);
    setNewForm(EMPTY_NEW);
    setNewAliasInput('');
  }

  function addNewAlias() {
    if (!newAliasInput.trim()) return;
    setNewForm((f) => ({ ...f, bankAliases: [...f.bankAliases, newAliasInput.trim()] }));
    setNewAliasInput('');
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Configuração do Vendedor</h1>
          <p className="text-gray-500 text-sm mt-1">
            Configure a taxa de comissão e identificadores bancários do vendedor
          </p>
        </div>
        <button
          onClick={() => { setIsCreating(true); setEditing(null); setForm(null); }}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors shrink-0"
        >
          <Plus size={16} /> Novo vendedor
        </button>
      </div>

      {/* Formulário novo vendedor */}
      {isCreating && (
        <div className="bg-white rounded-2xl border-2 border-primary p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-gray-900">Novo vendedor</p>
            <button onClick={() => { setIsCreating(false); setNewForm(EMPTY_NEW); }} className="text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">Nome completo *</label>
            <input
              type="text"
              value={newForm.name}
              onChange={(e) => setNewForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Nome do vendedor"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">Taxa de comissão (%)</label>
            <div className="flex items-center gap-2">
              <input
                type="number" min={0} max={100} step={0.5}
                value={(newForm.pct * 100).toFixed(1)}
                onChange={(e) => setNewForm((f) => ({ ...f, pct: parseFloat(e.target.value) / 100 || 0 }))}
                className="w-32 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <span className="text-sm text-gray-500">% sobre total líquido</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 block mb-1">Identificadores bancários</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {newForm.bankAliases.map((alias) => (
                <span key={alias} className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full">
                  {alias}
                  <button onClick={() => setNewForm((f) => ({ ...f, bankAliases: f.bankAliases.filter((a) => a !== alias) }))} className="hover:text-red-500">
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ex: Wilson Cruz de Andrade Junior"
                value={newAliasInput}
                onChange={(e) => setNewAliasInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addNewAlias()}
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button onClick={addNewAlias} className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-3 py-2 rounded-xl">
                <Plus size={14} /> Adicionar
              </button>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={createSeller}
              disabled={!newForm.name.trim()}
              className="flex items-center gap-2 bg-primary hover:bg-primary-dark disabled:bg-gray-300 text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
            >
              <Save size={15} /> Criar vendedor
            </button>
            <button onClick={() => { setIsCreating(false); setNewForm(EMPTY_NEW); }} className="text-sm text-gray-500 hover:text-gray-800 px-4 py-2">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {sellers.length === 0 && !isCreating && (
        <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center space-y-3">
          <User size={40} className="mx-auto text-gray-200" />
          <p className="text-gray-500 text-sm">Nenhum vendedor configurado ainda.</p>
          <button
            onClick={() => setIsCreating(true)}
            className="text-sm text-primary hover:underline font-medium"
          >
            Criar primeiro vendedor
          </button>
        </div>
      )}

      {/* Lista de vendedores */}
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
            <div className="flex items-center gap-2">
              <button
                onClick={() => startEdit(seller)}
                className="text-sm text-primary hover:underline font-medium"
              >
                Editar
              </button>
              <button
                onClick={() => deleteSeller(seller.id)}
                className="text-gray-300 hover:text-red-400 transition-colors"
                title="Excluir"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          {editing === seller.id && form && (
            <div className="space-y-4 border-t border-gray-100 pt-4">
              {/* Nome */}
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">Nome completo</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => f ? { ...f, name: e.target.value } : f)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* % Comissão */}
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">Taxa de comissão (%)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number" min={0} max={100} step={0.5}
                    value={(form.pct * 100).toFixed(1)}
                    onChange={(e) => setForm((f) => f ? { ...f, pct: parseFloat(e.target.value) / 100 || 0 } : f)}
                    className="w-32 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <span className="text-sm text-gray-500">% sobre total líquido de cada canal</span>
                </div>
              </div>

              {/* Identificadores bancários */}
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">
                  Identificadores bancários
                  <span className="text-gray-400 font-normal ml-1">(como o nome aparece no extrato Mercado Pago)</span>
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.bankAliases.map((alias) => (
                    <span key={alias} className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2.5 py-1 rounded-full">
                      {alias}
                      <button onClick={() => removeAlias(alias)} className="hover:text-red-500"><X size={11} /></button>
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
                  <button onClick={addAlias} className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-3 py-2 rounded-xl">
                    <Plus size={14} /> Adicionar
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  ⚠️ O texto deve ser exatamente como aparece no campo "Tipo" do extrato Mercado Pago.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button onClick={save} className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold px-5 py-2.5 rounded-xl">
                  <Save size={15} /> Salvar
                </button>
                <button onClick={() => { setEditing(null); setForm(null); }} className="text-sm text-gray-500 hover:text-gray-800 px-4 py-2">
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
