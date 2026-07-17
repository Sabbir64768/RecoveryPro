import { useState } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import DailySubmissions from './pages/DailySubmissions';
import AccountSales from './pages/AccountSales';
import PaymentManagement from './pages/PaymentManagement';
import FoodBills from './pages/FoodBills';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import { Page } from './types';

function AppContent() {
  const { session, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <Login />;
  }

  function renderPage() {
    switch (currentPage) {
      case 'dashboard': return <Dashboard darkMode={darkMode} />;
      case 'employees': return <Employees darkMode={darkMode} />;
      case 'daily-submissions': return <DailySubmissions darkMode={darkMode} />;
      case 'account-sales': return <AccountSales darkMode={darkMode} />;
      case 'payment-management': return <PaymentManagement darkMode={darkMode} />;
      case 'food-bills': return <FoodBills darkMode={darkMode} />;
      case 'reports': return <Reports darkMode={darkMode} />;
      case 'settings': return <Settings darkMode={darkMode} onToggleDark={() => setDarkMode(d => !d)} />;
      default: return <Dashboard darkMode={darkMode} />;
    }
  }

  return (
    <Layout
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      darkMode={darkMode}
      onToggleDark={() => setDarkMode(d => !d)}
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed(c => !c)}
    >
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <SpeedInsights />
    </AuthProvider>
  );
}
