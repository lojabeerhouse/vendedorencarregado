import {
  BrowserRouter, Routes, Route, Navigate, Outlet,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppDataProvider } from './contexts/AppDataContext';
import { ReportProvider } from './contexts/ReportContext';

import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/auth/LoginPage';
import ProfileSelectionPage from './pages/auth/ProfileSelectionPage';
import PendingApprovalPage from './pages/auth/PendingApprovalPage';

import EncarregadoDashboard from './pages/encarregado/EncarregadoDashboard';
import EncarregadoSellers from './pages/encarregado/EncarregadoSellers';
import EncarregadoOrders from './pages/encarregado/EncarregadoOrders';
import EncarregadoTransactions from './pages/encarregado/EncarregadoTransactions';
import EncarregadoPayments from './pages/encarregado/EncarregadoPayments';
import EncarregadoUpload from './pages/encarregado/EncarregadoUpload';
import EncarregadoCommissions from './pages/encarregado/EncarregadoCommissions';
import EncarregadoSellerConfig from './pages/encarregado/EncarregadoSellerConfig';

import SellerDashboard from './pages/seller/SellerDashboard';
import SellerOrders from './pages/seller/SellerOrders';
import SellerPayments from './pages/seller/SellerPayments';

//── Rota de Redirecionamento ───────────────────────────────────────────────────

function RootRedirect() {
  const { appUser, loading } = useAuth();
  if (loading) return <div>Carregando...</div>; // Pode ser um spinner

  if (!appUser) {
    return <Navigate to="/login" replace />;
  }

  // Se o usuário ainda não tiver um perfil definido
  if (!appUser.role) {
    return <Navigate to="/profile-selection" replace />;
  }

  // Se o vendedor estiver pendente de aprovação
  if (appUser.role === 'seller' && appUser.status === 'pending') {
    return <Navigate to="/pending-approval" replace />;
  }

  // Redireciona com base no perfil
  if (appUser.role === 'encarregado') {
    return <Navigate to="/encarregado/dashboard" replace />;
  }

  if (appUser.role === 'seller') {
    return <Navigate to="/seller/dashboard" replace />;
  }

  // Fallback: se algo der errado, volta para o login
  return <Navigate to="/login" replace />;
}

//── Rotas Protegidas ───────────────────────────────────────────────────────────

function ProtectedRoute({ allowedRoles, status }: { allowedRoles: string[], status?: string }) {
  const { appUser, loading } = useAuth();

  if (loading) {
    return <div>Carregando...</div>; // Ou um spinner/skeleton
  }

  const userIsAllowed = appUser && allowedRoles.includes(appUser.role || '');
  const statusIsAllowed = !status || (appUser && appUser.status === status);

  if (!appUser) {
    return <Navigate to="/login" replace />;
  }

  if (!userIsAllowed || !statusIsAllowed) {
    // Se o usuário está logado, mas não tem a permissão correta, redireciona para a home
    return <Navigate to="/" replace />;
  }

  return <Outlet />; // Renderiza o conteúdo da rota (ex: <AppLayout>)
}


//── Componente Principal ───────────────────────────────────────────────────────

export default function App() {
  return (
    <BrowserRouter basename="/vendedorencarregado">
      <AuthProvider>
        <AppDataProvider>
          <ReportProvider>
            <Routes>
              {/* Rotas Públicas */}
              <Route path="/login" element={<LoginPage />} />

              {/* Rotas que precisam de login, mas não de perfil */}
              <Route element={<ProtectedRoute allowedRoles={['encarregado', 'seller', '']} />}>
                <Route path="/profile-selection" element={<ProfileSelectionPage />} />
                <Route path="/pending-approval" element={<PendingApprovalPage />} />
              </Route>

              {/* Rotas do Encarregado */}
              <Route element={<ProtectedRoute allowedRoles={['encarregado']} status="active" />}>
                <Route element={<AppLayout />}>
                  <Route path="/encarregado/dashboard" element={<EncarregadoDashboard />} />
                  <Route path="/encarregado/sellers" element={<EncarregadoSellers />} />
                  <Route path="/encarregado/seller-config" element={<EncarregadoSellerConfig />} />
                  <Route path="/encarregado/upload" element={<EncarregadoUpload />} />
                  <Route path="/encarregado/commissions" element={<EncarregadoCommissions />} />
                  <Route path="/encarregado/orders" element={<EncarregadoOrders />} />
                  <Route path="/encarregado/transactions" element={<EncarregadoTransactions />} />
                  <Route path="/encarregado/payments" element={<EncarregadoPayments />} />
                </Route>
              </Route>

              {/* Rotas do Vendedor */}
              <Route element={<ProtectedRoute allowedRoles={['seller']} status="active" />}>
                <Route element={<AppLayout />}>
                  <Route path="/seller/dashboard" element={<SellerDashboard />} />
                  <Route path="/seller/orders" element={<SellerOrders />} />
                  <Route path="/seller/payments" element={<SellerPayments />} />
                </Route>
              </Route>

              {/* Rota Raiz */}
              <Route path="/" element={<RootRedirect />} />

            </Routes>
          </ReportProvider>
        </AppDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
