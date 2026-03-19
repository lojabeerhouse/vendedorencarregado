import { useState } from 'react';
import { Plus, Pencil, Trash2, X, ChevronDown, ChevronUp, User, Tag } from 'lucide-react';
import type { Seller } from '../../types';
import { useAppData } from '../../contexts/AppDataContext';

const EMPTY_SELLER: Omit<Seller, 'id' | 'createdAt'> = {
  name: '',
  email: '',
  phone: '',
  commissionRates: { shopee: 0, mercadoLivre: 0 },
  commissionBase: 'net',
  commissionTrigger: 'receipt_date',
  deductDefaults: false,
  minPaymentThreshold: 0,
  paymentDayOfMonth: 0,
  bankAliases: [],
  notes: '',
  status: 'active',
};

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// ─── Toggle component ────────────────────────────────────────────────────────
function Toggle({ checked, onChange, label, sublabel }: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sublabel?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-4 cursor-pointer select-none">
      <div>
        <p className="text-sm font-medium text-gray-800">{label}</p>
        {sublabel && <p className="text-xs text-gray-500 mt-0.5">{sublabel}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${checked ? 'bg-primary' : 'bg-gray-300'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
    </label>
  );
}

// ─── Field ───────────────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  );
}

const inputCls = 'w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all';

// ─── Modal ───────────────────────────────────────────────────────────────────
function SellerModal({
  initial,
  onSave,
  onClose,
}: {
  initial: Omit<Seller, 'id' | 'createdAt'> & { id?: string };
  onSave: (data: Omit<Seller, 'id' | 'createdAt'> & { id?: string }) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState(initial);
  const isEdit = !!initial.id;

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const setRate = (mp: string, v: number) =>
    setForm(f => ({ ...f, commissionRates: { ...f.commissionRates, [mp]: v } }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            {isEdit ? 'Editar Vendedor' : 'Novo Vendedor'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Dados pessoais */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Dados do vendedor</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Nome *">
                <input className={inputCls} required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Nome completo" />
              </Field>
              <Field label="Email">
                <input className={inputCls} type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="email@exemplo.com" />
              </Field>
              <Field label="Telefone / WhatsApp">
                <input className={inputCls} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="(00) 00000-0000" />
              </Field>
              <Field label="Status">
                <select className={inputCls} value={form.status} onChange={e => set('status', e.target.value as Seller['status'])}>
                  <option value="active">Ativo</option>
                  <option value="inactive">Inativo</option>
                </select>
              </Field>
            </div>
          </section>

          {/* Taxas de comissão */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Taxas de comissão (%)</h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Shopee">
                <div className="relative">
                  <input
                    className={inputCls + ' pr-8'}
                    type="number" min={0} max={100} step={0.01}
                    value={form.commissionRates.shopee}
                    onChange={e => setRate('shopee', parseFloat(e.target.value) || 0)}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
                </div>
              </Field>
              <Field label="Mercado Livre">
                <div className="relative">
                  <input
                    className={inputCls + ' pr-8'}
                    type="number" min={0} max={100} step={0.01}
                    value={form.commissionRates.mercadoLivre}
                    onChange={e => setRate('mercadoLivre', parseFloat(e.target.value) || 0)}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
                </div>
              </Field>
            </div>
          </section>

          {/* Regras de comissionamento */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Regras de comissionamento</h3>

            {/* Base bruto/líquido */}
            <div className="rounded-xl border border-gray-200 p-4 space-y-1">
              <p className="text-sm font-medium text-gray-800">Base de cálculo</p>
              <p className="text-xs text-gray-500 mb-3">Sobre qual valor a comissão é calculada</p>
              <div className="flex gap-3">
                {(['gross', 'net'] as const).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => set('commissionBase', v)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${
                      form.commissionBase === v
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {v === 'gross' ? 'Bruto (valor da venda)' : 'Líquido (valor recebido)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Trigger venda/recebimento */}
            <div className="rounded-xl border border-gray-200 p-4 space-y-1">
              <p className="text-sm font-medium text-gray-800">Contabilizar comissão em</p>
              <p className="text-xs text-gray-500 mb-3">Quando a comissão entra no cálculo</p>
              <div className="flex gap-3">
                {(['sale_date', 'receipt_date'] as const).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => set('commissionTrigger', v)}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${
                      form.commissionTrigger === v
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {v === 'sale_date' ? 'Data da venda' : 'Data do recebimento'}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="rounded-xl border border-gray-200 divide-y divide-gray-100">
              <div className="p-4">
                <Toggle
                  checked={form.deductDefaults}
                  onChange={v => set('deductDefaults', v)}
                  label="Descontar inadimplência"
                  sublabel="Cancelamentos e devoluções são descontados das comissões futuras"
                />
              </div>
            </div>
          </section>

          {/* Pagamento */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Configurações de pagamento</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Valor mínimo para repasse (R$)">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">R$</span>
                  <input
                    className={inputCls + ' pl-9'}
                    type="number" min={0} step={0.01}
                    value={form.minPaymentThreshold}
                    onChange={e => set('minPaymentThreshold', parseFloat(e.target.value) || 0)}
                    placeholder="0,00"
                  />
                </div>
              </Field>
              <Field label="Dia fixo de pagamento (0 = sem data fixa)">
                <input
                  className={inputCls}
                  type="number" min={0} max={31}
                  value={form.paymentDayOfMonth}
                  onChange={e => set('paymentDayOfMonth', parseInt(e.target.value) || 0)}
                  placeholder="Ex: 15"
                />
              </Field>
            </div>
          </section>

          {/* Identificadores bancários */}
          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Identificadores no extrato bancário</h3>
              <p className="text-xs text-gray-400 mt-0.5">Nomes que aparecem no extrato para reconhecer transações deste vendedor automaticamente</p>
            </div>
            <BankAliasEditor
              aliases={form.bankAliases ?? []}
              onChange={v => set('bankAliases', v)}
            />
          </section>

          {/* Observações */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Observações internas</h3>
            <textarea
              className={inputCls + ' min-h-[80px] resize-y'}
              value={form.notes}
              onChange={e => set('notes', e.target.value)}
              placeholder="Anotações sobre este vendedor, regras especiais, etc."
            />
          </section>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg border border-gray-300 hover:border-gray-400 transition-colors">
              Cancelar
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-medium bg-primary hover:bg-primary-dark text-white rounded-lg transition-colors">
              {isEdit ? 'Salvar alterações' : 'Cadastrar vendedor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete confirm ──────────────────────────────────────────────────────────
function DeleteConfirm({ name, onConfirm, onClose }: { name: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-danger-light flex items-center justify-center shrink-0">
            <Trash2 size={20} className="text-danger" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Excluir vendedor</p>
            <p className="text-sm text-gray-500">Esta ação não pode ser desfeita.</p>
          </div>
        </div>
        <p className="text-sm text-gray-700">
          Tem certeza que deseja excluir <span className="font-semibold">{name}</span>?
          Todos os dados de comissão associados serão mantidos no histórico.
        </p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors">
            Cancelar
          </button>
          <button onClick={onConfirm} className="flex-1 py-2 text-sm rounded-lg bg-danger text-white hover:opacity-90 transition-opacity font-medium">
            Excluir
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Expand row ──────────────────────────────────────────────────────────────
function SellerRow({ seller, onEdit, onDelete }: { seller: Seller; onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);

  const baseLbl = seller.commissionBase === 'gross' ? 'Bruto' : 'Líquido';
  const triggerLbl = seller.commissionTrigger === 'sale_date' ? 'Data da venda' : 'Data do recebimento';

  return (
    <>
      <tr className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
        <td className="py-3 px-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
              {seller.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">{seller.name}</p>
              <p className="text-xs text-gray-500">{seller.email || '—'}</p>
            </div>
          </div>
        </td>
        <td className="py-3 px-4 text-sm text-gray-700">{seller.phone || '—'}</td>
        <td className="py-3 px-4">
          <div className="flex gap-2 flex-wrap">
            <span className="text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full font-medium">
              Shopee {seller.commissionRates.shopee}%
            </span>
            <span className="text-xs bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-full font-medium">
              ML {seller.commissionRates.mercadoLivre}%
            </span>
          </div>
        </td>
        <td className="py-3 px-4">
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
            seller.status === 'active' ? 'bg-success-light text-success' : 'bg-gray-100 text-gray-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${seller.status === 'active' ? 'bg-success' : 'bg-gray-400'}`} />
            {seller.status === 'active' ? 'Ativo' : 'Inativo'}
          </span>
        </td>
        <td className="py-3 px-4">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setOpen(o => !o)}
              className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
              title="Ver detalhes"
            >
              {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            <button
              onClick={onEdit}
              className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 transition-colors"
              title="Editar"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 text-gray-400 hover:text-danger rounded-lg hover:bg-gray-100 transition-colors"
              title="Excluir"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </td>
      </tr>

      {open && (
        <tr className="bg-gray-50 border-b border-gray-100">
          <td colSpan={5} className="px-4 py-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <Detail label="Base de cálculo" value={baseLbl} />
              <Detail label="Contabilizar em" value={triggerLbl} />
              <Detail
                label="Desconta inadimplência"
                value={seller.deductDefaults ? 'Sim' : 'Não'}
                highlight={seller.deductDefaults}
              />
              <Detail
                label="Mínimo para repasse"
                value={seller.minPaymentThreshold > 0 ? formatCurrency(seller.minPaymentThreshold) : 'Sem mínimo'}
              />
              <Detail
                label="Dia de pagamento"
                value={seller.paymentDayOfMonth > 0 ? `Dia ${seller.paymentDayOfMonth}` : 'Sem data fixa'}
              />
              {(seller.bankAliases ?? []).length > 0 && (
                <div className="col-span-2 sm:col-span-4">
                  <p className="text-xs text-gray-500 mb-1.5 flex items-center gap-1"><Tag size={11}/> Identificadores bancários</p>
                  <div className="flex flex-wrap gap-1.5">
                    {seller.bankAliases.map(a => (
                      <span key={a} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-mono">{a}</span>
                    ))}
                  </div>
                </div>
              )}
              {seller.notes && (
                <div className="col-span-2 sm:col-span-4">
                  <p className="text-xs text-gray-500 mb-0.5">Observações</p>
                  <p className="text-sm text-gray-700">{seller.notes}</p>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function Detail({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <p className={`text-sm font-medium ${highlight ? 'text-primary' : 'text-gray-800'}`}>{value}</p>
    </div>
  );
}

// ─── BankAliasEditor ──────────────────────────────────────────────────────────
function BankAliasEditor({ aliases, onChange }: { aliases: string[]; onChange: (v: string[]) => void }) {
  const [input, setInput] = useState('');
  const add = () => {
    const v = input.trim();
    if (v && !aliases.includes(v)) { onChange([...aliases, v]); }
    setInput('');
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none font-mono"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          placeholder="Ex: Wilson Cruz de Andrade Junior"
        />
        <button type="button" onClick={add} className="px-3 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors">
          Adicionar
        </button>
      </div>
      {aliases.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {aliases.map(a => (
            <span key={a} className="inline-flex items-center gap-1.5 text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-mono">
              {a}
              <button type="button" onClick={() => onChange(aliases.filter(x => x !== a))} className="hover:text-danger">
                <X size={12}/>
              </button>
            </span>
          ))}
        </div>
      )}
      {aliases.length === 0 && (
        <p className="text-xs text-gray-400">Nenhum identificador cadastrado. Adicione o nome exato como aparece no extrato bancário.</p>
      )}
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────
export default function AdminSellers() {
  const { sellers, addSeller, updateSeller, deleteSeller } = useAppData();
  const [modal, setModal] = useState<null | 'new' | Seller>(null);
  const [toDelete, setToDelete] = useState<Seller | null>(null);
  const [search, setSearch] = useState('');

  const filtered = sellers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = (data: Omit<Seller, 'id' | 'createdAt'> & { id?: string }) => {
    if (data.id) {
      updateSeller(data as Seller);
    } else {
      addSeller(data);
    }
    setModal(null);
  };

  const handleDelete = () => {
    if (!toDelete) return;
    deleteSeller(toDelete.id);
    setToDelete(null);
  };

  const openEdit = (s: Seller) => setModal(s);
  const modalData = modal === null
    ? null
    : modal === 'new'
    ? EMPTY_SELLER
    : modal;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendedores</h1>
          <p className="text-gray-500 text-sm mt-1">{sellers.filter(s => s.status === 'active').length} ativos · {sellers.length} total</p>
        </div>
        <button
          onClick={() => setModal('new')}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          <Plus size={18} />
          Novo vendedor
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200">
        <div className="p-4 border-b border-gray-100">
          <div className="relative max-w-xs">
            <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
              placeholder="Buscar por nome ou email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <User size={40} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm">{search ? 'Nenhum vendedor encontrado.' : 'Nenhum vendedor cadastrado ainda.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Vendedor</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Telefone</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Comissões</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="py-3 px-4" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <SellerRow
                    key={s.id}
                    seller={s}
                    onEdit={() => openEdit(s)}
                    onDelete={() => setToDelete(s)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalData !== null && (
        <SellerModal
          initial={modalData}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}

      {toDelete && (
        <DeleteConfirm
          name={toDelete.name}
          onConfirm={handleDelete}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
