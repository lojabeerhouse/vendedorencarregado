import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppDataProvider } from './contexts/AppDataContext';
import { ReportProvider } from './contexts/ReportContext';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/auth/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminSellers from './pages/admin/AdminSellers';
import AdminOrders from './pages/admin/AdminOrders';
import AdminTransactions from './pages/admin/AdminTransactions';
import AdminPayments from './pages/admin/AdminPayments';
import AdminUpload from './pages/admin/AdminUpload';
import AdminCommissions from './pages/admin/AdminCommissions';
import AdminSellerConfig from './pages/admin/AdminSellerConfig';

function RootRedirect() {
  const { loading } = useAuth();
  if (loading) return null;
  return <Navigate to="/admin/dashboard" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppDataProvider>
          <ReportProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<AppLayout />}>
                <Route path="/" element={<RootRedirect />} />
                <Route path="/admin/dashboard"    element={<AdminDashboard />} />
                <Route path="/admin/sellers"       element={<AdminSellers />} />
                <Route path="/admin/orders"        element={<AdminOrders />} />
                <Route path="/admin/transactions"  element={<AdminTransactions />} />
                <Route path="/admin/payments"      element={<AdminPayments />} />
                <Route path="/admin/upload"        element={<AdminUpload />} />
                <Route path="/admin/commissions"   element={<AdminCommissions />} />
                <Route path="/admin/seller-config" element={<AdminSellerConfig />} />
              </Route>
            </Routes>
          </ReportProvider>
        </AppDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
