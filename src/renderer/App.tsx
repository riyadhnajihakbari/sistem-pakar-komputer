import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';

// Layouts
import AuthLayout from './components/layouts/AuthLayout';
import UserLayout from './components/layouts/UserLayout';
import AdminLayout from './components/layouts/AdminLayout';
import TeknisiLayout from './components/layouts/TeknisiLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// User Pages
import UserDashboard from './pages/user/UserDashboard';
import KonsultasiPage from './pages/user/KonsultasiPage';
import ScanLaptopPage from './pages/user/ScanLaptopPage';
import HasilDiagnosaPage from './pages/user/HasilDiagnosaPage';
import SolusiPage from './pages/user/SolusiPage';
import RiwayatPage from './pages/user/RiwayatPage';
import KirimKasusPage from './pages/user/KirimKasusPage';
import UserProfilPage from './pages/user/UserProfilPage';
import UserNotifikasiPage from './pages/user/UserNotifikasiPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import GejalaPage from './pages/admin/GejalaPage';
import KerusakanPage from './pages/admin/KerusakanPage';
import RuleForwardPage from './pages/admin/RuleForwardPage';
import RuleBackwardPage from './pages/admin/RuleBackwardPage';
import AdminUserPage from './pages/admin/AdminUserPage';
import AdminSolusiPage from './pages/admin/AdminSolusiPage';
import BackupPage from './pages/admin/BackupPage';
import KonfigurasiScanPage from './pages/admin/KonfigurasiScanPage';

// Teknisi Pages
import TeknisiDashboard from './pages/teknisi/TeknisiDashboard';
import KasusMasukPage from './pages/teknisi/KasusMasukPage';
import AnalisisKasusPage from './pages/teknisi/AnalisisKasusPage';
import DaftarAnalisisPage from './pages/teknisi/DaftarAnalisisPage';
import SaranRulePage from './pages/teknisi/SaranRulePage';

// Loading component
const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
      <p className="mt-4 text-gray-600 dark:text-gray-400">Memuat...</p>
    </div>
  </div>
);

// Protected Route Component
interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('ADMIN' | 'TEKNISI' | 'USER')[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    const dashboardPath =
      user.role === 'ADMIN'
        ? '/admin/dashboard'
        : user.role === 'TEKNISI'
          ? '/teknisi/dashboard'
          : '/user/dashboard';
    return <Navigate to={dashboardPath} replace />;
  }

  return <>{children}</>;
};

// Public Route (redirects to dashboard if already logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isAuthenticated && user) {
    const dashboardPath =
      user.role === 'ADMIN'
        ? '/admin/dashboard'
        : user.role === 'TEKNISI'
          ? '/teknisi/dashboard'
          : '/user/dashboard';
    return <Navigate to={dashboardPath} replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <Routes>
      {/* Root redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Auth Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <AuthLayout>
              <LoginPage />
            </AuthLayout>
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <AuthLayout>
              <RegisterPage />
            </AuthLayout>
          </PublicRoute>
        }
      />

      {/* User Routes */}
      <Route
        path="/user"
        element={
          <ProtectedRoute allowedRoles={['USER']}>
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<UserDashboard />} />
        <Route path="konsultasi" element={<KonsultasiPage />} />
        <Route path="scan-laptop" element={<ScanLaptopPage />} />
        <Route path="hasil-diagnosa" element={<HasilDiagnosaPage />} />
        <Route path="hasil-diagnosa/:id" element={<HasilDiagnosaPage />} />
        <Route path="solusi" element={<SolusiPage />} />
        <Route path="solusi/:kerusakanId" element={<SolusiPage />} />
        <Route path="riwayat" element={<RiwayatPage />} />
        <Route path="kirim-kasus" element={<KirimKasusPage />} />
        <Route path="profil" element={<UserProfilPage />} />
        <Route path="notifikasi" element={<UserNotifikasiPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="gejala" element={<GejalaPage />} />
        <Route path="kerusakan" element={<KerusakanPage />} />
        <Route path="solusi" element={<AdminSolusiPage />} />
        <Route path="aturan-forward" element={<RuleForwardPage />} />
        <Route path="aturan-backward" element={<RuleBackwardPage />} />
        <Route path="user" element={<AdminUserPage />} />
        <Route path="backup" element={<BackupPage />} />
        <Route path="konfigurasi-scan" element={<KonfigurasiScanPage />} />
        <Route path="notifikasi" element={<UserNotifikasiPage />} />
      </Route>

      {/* Teknisi Routes */}
      <Route
        path="/teknisi"
        element={
          <ProtectedRoute allowedRoles={['TEKNISI']}>
            <TeknisiLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<TeknisiDashboard />} />
        <Route path="kasus" element={<KasusMasukPage />} />
        {/* Analisis Kasus Routes */}
        <Route path="analisis" element={<DaftarAnalisisPage />} />
        <Route path="analisis/:id" element={<AnalisisKasusPage />} />
        {/* Saran Rule */}
        <Route path="saran-rule" element={<SaranRulePage />} />
        {/* Profil & Notifikasi */}
        <Route path="profil" element={<UserProfilPage />} />
        <Route path="notifikasi" element={<UserNotifikasiPage />} />
      </Route>

      {/* 404 - Not Found */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-gray-300 dark:text-gray-700">404</h1>
              <p className="mt-4 text-xl text-gray-600 dark:text-gray-400">
                Halaman tidak ditemukan
              </p>
              <button
                onClick={() => window.history.back()}
                className="mt-6 btn-primary"
              >
                Kembali
              </button>
            </div>
          </div>
        }
      />
    </Routes>
  );
}

export default App;