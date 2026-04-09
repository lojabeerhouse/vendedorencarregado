import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import {
  LayoutDashboard,
  Users,
  Upload,
  FileSpreadsheet,
  DollarSign,
  ShoppingBag,
  LogOut,
  X,
  BarChart2,
  Settings,
} from 'lucide-react';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { appUser, logout } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary text-white'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-gray-200 flex flex-col transition-transform lg:translate-x-0 lg:static lg:z-auto ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h1 className="text-lg font-bold text-gray-900">ComissõesPro</h1>
            <p className="text-xs text-gray-500 mt-0.5">Gestão de Comissões</p>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">

          <NavLink to="/admin/dashboard" className={linkClass} onClick={onClose}>
            <LayoutDashboard size={20} /> Dashboard
          </NavLink>

          {/* Separador: Marketplaces */}
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 pt-4 pb-1">
            Marketplaces
          </p>

          <NavLink to="/admin/upload" className={linkClass} onClick={onClose}>
            <Upload size={20} /> Upload Relatórios
          </NavLink>

          <NavLink to="/admin/commissions" className={linkClass} onClick={onClose}>
            <BarChart2 size={20} /> Comissões
          </NavLink>

          <NavLink to="/admin/orders" className={linkClass} onClick={onClose}>
            <ShoppingBag size={20} /> Pedidos
          </NavLink>

          {/* Separador: Financeiro */}
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 pt-4 pb-1">
            Financeiro
          </p>

          <NavLink to="/admin/transactions" className={linkClass} onClick={onClose}>
            <FileSpreadsheet size={20} /> Transações
          </NavLink>

          <NavLink to="/admin/payments" className={linkClass} onClick={onClose}>
            <DollarSign size={20} /> Pagamentos
          </NavLink>

          {/* Separador: Configurações */}
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 pt-4 pb-1">
            Configurações
          </p>

          <NavLink to="/admin/sellers" className={linkClass} onClick={onClose}>
            <Users size={20} /> Vendedores
          </NavLink>

          <NavLink to="/admin/seller-config" className={linkClass} onClick={onClose}>
            <Settings size={20} /> Config. Comissões
          </NavLink>

        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold">
              {(appUser?.displayName ?? '').charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{appUser?.displayName}</p>
              <p className="text-xs text-gray-500 truncate">{appUser?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-3 px-4 py-2.5 w-full rounded-lg text-sm text-gray-600 hover:bg-red-50 hover:text-danger transition-colors"
          >
            <LogOut size={18} /> Sair
          </button>
        </div>
      </aside>
    </>
  );
}
