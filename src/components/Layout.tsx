import {
  LayoutDashboard, Users, FileStack, ShoppingBag,
  Banknote, UtensilsCrossed, BarChart3, Settings,
  ChevronLeft, Moon, Sun, LogOut, ShieldCheck
} from 'lucide-react';
import { Page } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface LayoutProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  children: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const navItems: { page: Page; label: string; sublabel?: string; icon: React.ElementType }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'employees', label: 'Employees', sublabel: 'কর্মচারী', icon: Users },
  { page: 'daily-submissions', label: 'Daily Submissions', sublabel: 'দৈনিক ফাইল', icon: FileStack },
  { page: 'account-sales', label: 'Account Sales', sublabel: 'একাউন্ট বিক্রয়', icon: ShoppingBag },
  { page: 'payment-management', label: 'Payments', sublabel: 'পেমেন্ট', icon: Banknote },
  { page: 'food-bills', label: 'Food Bills', sublabel: 'খাবার বিল', icon: UtensilsCrossed },
  { page: 'reports', label: 'Reports', sublabel: 'রিপোর্ট', icon: BarChart3 },
  { page: 'settings', label: 'Settings', sublabel: 'সেটিংস', icon: Settings },
];

const pageTitles: Record<Page, { en: string; bn?: string }> = {
  dashboard: { en: 'Dashboard' },
  employees: { en: 'Employees', bn: 'কর্মচারী' },
  'daily-submissions': { en: 'Daily Submissions', bn: 'দৈনিক ফাইল সাবমিশন' },
  'account-sales': { en: 'Account Sales', bn: 'একাউন্ট বিক্রয়' },
  'payment-management': { en: 'Payment Management', bn: 'পেমেন্ট ম্যানেজমেন্ট' },
  'food-bills': { en: 'Food Bills', bn: 'খাবার বিল' },
  reports: { en: 'Reports & Analytics', bn: 'রিপোর্ট' },
  settings: { en: 'Settings', bn: 'সেটিংস' },
};

export default function Layout({ currentPage, onNavigate, darkMode, onToggleDark, children, collapsed, onToggleCollapse }: LayoutProps) {
  const { user, signOut } = useAuth();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const title = pageTitles[currentPage];

  const sidebarBg = darkMode ? 'bg-gray-900 border-gray-800' : 'bg-slate-900';
  const mainBg = darkMode ? 'bg-gray-950' : 'bg-gray-50';
  const headerBg = darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200';

  return (
    <div className={`flex h-screen overflow-hidden ${darkMode ? 'dark bg-gray-950' : 'bg-gray-50'}`}>
      {/* Sidebar */}
      <aside className={`flex flex-col flex-shrink-0 transition-all duration-300 ${collapsed ? 'w-[60px]' : 'w-52'} ${sidebarBg} border-r border-white/10`}>
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-3 py-4 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/30">
            <ShieldCheck size={16} className="text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-white leading-tight truncate">RecoveryPro</p>
              <p className="text-[10px] text-slate-400 truncate">Account Manager</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map(({ page, label, sublabel, icon: Icon }) => {
            const active = currentPage === page;
            return (
              <button
                key={page}
                onClick={() => onNavigate(page)}
                className={`
                  w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-left transition-all duration-150
                  ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-white/10'}
                  ${collapsed ? 'justify-center' : ''}
                `}
                title={collapsed ? label : undefined}
              >
                <Icon size={17} className="flex-shrink-0" />
                {!collapsed && (
                  <div className="min-w-0">
                    <p className="text-xs font-medium leading-tight truncate">{label}</p>
                    {sublabel && <p className="text-[10px] opacity-60 truncate">{sublabel}</p>}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-2 border-t border-white/10 space-y-1">
          <button
            onClick={onToggleDark}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all ${collapsed ? 'justify-center' : ''}`}
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            {!collapsed && <span className="text-xs">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>
          <button
            onClick={onToggleCollapse}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all ${collapsed ? 'justify-center' : ''}`}
          >
            <ChevronLeft size={16} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} />
            {!collapsed && <span className="text-xs">Collapse</span>}
          </button>
          <button
            onClick={signOut}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all ${collapsed ? 'justify-center' : ''}`}
          >
            <LogOut size={16} />
            {!collapsed && <span className="text-xs">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className={`flex items-center justify-between px-5 py-3 border-b flex-shrink-0 ${headerBg}`}>
          <div>
            <h1 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{title.en}</h1>
            {title.bn && <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{title.bn}</p>}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className={`text-xs font-medium ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>{today}</p>
              <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>{user?.email}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
              A
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className={`flex-1 overflow-y-auto p-5 ${mainBg}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
