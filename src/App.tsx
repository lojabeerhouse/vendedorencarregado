import {
  BrowserRouter, Routes, Route, Navigate, Outlet,
} from 'react-router-dom';
import AuthProvider from './contexts/AuthContext';
import { useAuth } from './contexts/useAuth';
import AppDataProvider from './contexts/AppDataContext';
import ReportProvider from './contexts/ReportContext';

import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/auth/LoginPage';

import EncarregadoDashboard from './pages/encarregado/EncarregadoDashboard';
import EncarregadoSellers from './pages/encarregado/EncarregadoSellers';
import EncarregadoOrders from './pages/encarregado/EncarregadoOrders';
import EncarregadoTransactions from './pages/encarregado/EncarregadoTransactions';
import EncarregadoPayments from './pages/encarregado/EncarregadoPayments';
import EncarregadoUpload from './pages/encarregado/EncarregadoUpload';
import EncarregadoCommissions from './pages/encarregado/EncarregadoCommissions';
import EncarregadoSellerConfig from './pages/encarregado/EncarregadoSellerConfig';

function Providers({ children }: { children: React.ReactNode }) {
  const { appUser } = useAuth();
  const userKey = appUser?.uid ?? 'logged-out';

  return (
    <AppDataProvider key={`app-data-${userKey}`}>
      <ReportProvider key={`report-${userKey}`}>
        {children}
      </ReportProvider>
    </AppDataProvider>
  );
}

//── Rota de Redirecionamento ───────────────────────────────────────────────────

function RootRedirect() {
  const { appUser, loading } = useAuth();
  if (loading) return <div>Carregando...</div>; // Pode ser um spinner

  if (!appUser) {
    return <Navigate to="/login" replace />;
  }

  // Redireciona com base no perfil
  if (appUser.role === 'encarregado') {
    return <Navigate to="/encarregado/dashboard" replace />;
  }

  // Fallback: se algo der errado, volta para o login
  return <Navigate to="/login" replace />;
}

//── Rotas Protegidas ───────────────────────────────────────────────────────────

function ProtectedRoute({ allowedRoles }: { allowedRoles: string[] }) {
  const { appUser, loading } = useAuth();

  if (loading) {
    return <div>Carregando...</div>; // Ou um spinner/skeleton
  }

  const userIsAllowed = appUser && allowedRoles.includes(appUser.role || '');

  if (!appUser || !userIsAllowed) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />; // Renderiza o conteúdo da rota (ex: <AppLayout>)
}


//── Componente Principal ───────────────────────────────────────────────────────

export default function App() {
  return (
    <BrowserRouter basename="/vendedorencarregado">
      <AuthProvider>
        <Providers>
          <Routes>
            {/* Rotas Públicas */}
            <Route path="/login" element={<LoginPage />} />

            {/* Rotas do Encarregado */}
            <Route element={<ProtectedRoute allowedRoles={['encarregado']} />}>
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

            {/* Rota Raiz */}
            <Route path="/" element={<RootRedirect />} />

            {/* Catch-all: redireciona rotas desconhecidas para a raiz */}
            <Route path="*" element={<Navigate to="/" replace />} />

          </Routes>
        </Providers>
      </AuthProvider>
    </BrowserRouter>
  );
}
