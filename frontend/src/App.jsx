import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';

// Components & Pages
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import InvoiceDetail from './pages/InvoiceDetail';
import InvoiceForm from './pages/InvoiceForm';
import Customers from './pages/Customers';
import Products from './pages/Products';
import Payments from './pages/Payments';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import AdminUsers from './pages/AdminUsers';

// Private Route Guard Component
function PrivateRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="loading-fullscreen">Initializing session...</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// Layout wrapper for authenticated pages
function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div className="dashboard-layout">
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      <div className="layout-container">
        <Topbar toggleSidebar={toggleSidebar} />
        <main className="main-content">
          <Routes>
            {/* Core User Modules */}
            <Route path="/" element={<Dashboard />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/invoices/new" element={<InvoiceForm />} />
            <Route path="/invoices/:id" element={<InvoiceDetail />} />
            <Route path="/invoices/:id/edit" element={<InvoiceForm />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/products" element={<Products />} />
            <Route path="/payments" element={<Payments />} />

            {/* Accountant / Admin Modules */}
            <Route
              path="/expenses"
              element={
                <PrivateRoute allowedRoles={['Admin', 'Accountant']}>
                  <Expenses />
                </PrivateRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <PrivateRoute allowedRoles={['Admin', 'Accountant']}>
                  <Reports />
                </PrivateRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <PrivateRoute allowedRoles={['Admin', 'Accountant']}>
                  <Settings />
                </PrivateRoute>
              }
            />

            {/* Admin-only Modules */}
            <Route
              path="/admin"
              element={
                <PrivateRoute allowedRoles={['Admin']}>
                  <AdminUsers />
                </PrivateRoute>
              }
            />

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <style>{`
        .layout-container {
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }
        .loading-fullscreen {
          height: 100vh;
          width: 100vw;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: var(--background);
          color: var(--text-secondary);
          font-weight: 600;
        }
      `}</style>
    </div>
  );
}

function LoginPage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <Login />;
}

// Top-level Navigation Context mapping
export default function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          <ThemeProvider>
            <Routes>
              {/* Unauthenticated portal */}
             <Route path="/login" element={<LoginPage />} />

              {/* Authenticated drawer layout */}
              <Route
                path="*"
                element={
                  <PrivateRoute>
                    <AppLayout />
                  </PrivateRoute>
                }
              />
            </Routes>
          </ThemeProvider>
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}
