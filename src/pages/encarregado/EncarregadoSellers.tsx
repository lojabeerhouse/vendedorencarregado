import { useState } from 'react';
import { Plus, Pencil, Trash2, X, User } from 'lucide-react';
import type { Seller } from '../../types';
import { useAppData } from '../../contexts/useAppData';

const EMPTY_SELLER: Omit<Seller, 'id'> = {
  name: '',
  commission: 0,
  bankIdentifier: '',
};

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
  initial: Omit<Seller, 'id'> & { id?: string };
  onSave: (data: Omit<Seller, 'id'> & { id?: string }) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState(initial);
  const isEdit = !!initial.id;

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm(f => ({ ...f, [k]: v }));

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

              <Field label="Identificador no extrato bancário">
                <input className={inputCls} value={form.bankIdentifier} onChange={e => set('bankIdentifier', e.target.value)} placeholder="Ex: Wilson Cruz de Andrade Junior" />
              </Field>

              <Field label="Comissão (%)">
                <div className="relative">
                  <input
                    className={inputCls + ' pr-8'}
                    type="number" min={0} max={100} step={0.01}
                    value={form.commission}
                    onChange={e => set('commission', parseFloat(e.target.value) || 0)}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
                </div>
              </Field>
            </div>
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
              <p className="text-xs text-gray-500">{seller.bankIdentifier || '—'}</p>
            </div>
          </div>
        </td>
        <td className="py-3 px-4 text-sm text-gray-700">{seller.commission}%</td>
        <td className="py-3 px-4">
          <div className="flex items-center gap-1">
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

    </>
  );
}


// ─── Main page ───────────────────────────────────────────────────────────────
export default function EncarregadoSellers() {
  const { sellers, loading, addSeller, updateSeller, deleteSeller } = useAppData();
  const [modal, setModal] = useState<null | 'new' | Seller>(null);
  const [toDelete, setToDelete] = useState<Seller | null>(null);
  const [search, setSearch] = useState('');

  const filtered = sellers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.bankIdentifier.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async (data: Omit<Seller, 'id'> & { id?: string }) => {
    try {
      if (data.id) {
        await updateSeller(data as Seller);
      } else {
        await addSeller(data);
      }
      setModal(null);
    } catch (error) {
      console.error("Failed to save seller:", error);
      // Show an error message to the user
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteSeller(toDelete.id);
      setToDelete(null);
    } catch (error) {
      console.error("Failed to delete seller:", error);
      // Show an error message to the user
    }
  };

  const openEdit = (s: Seller) => setModal(s);
  const modalData = modal === null
    ? null
    : modal === 'new'
    ? EMPTY_SELLER
    : modal;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendedores</h1>
          <p className="text-gray-500 text-sm mt-1">{sellers.length} total</p>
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
              placeholder="Buscar por nome ou identificador..."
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
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Comissão</th>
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
