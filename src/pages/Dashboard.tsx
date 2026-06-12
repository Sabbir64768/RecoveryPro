import { useEffect, useState } from 'react';
import { Users, FileStack, ShoppingBag, Banknote, TrendingUp, TrendingDown, DollarSign, UtensilsCrossed } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DailySubmission, AccountSale } from '../types';

interface Stats {
  totalEmployees: number;
  todaySubmissions: number;
  todayValidAccounts: number;
  todayPaymentDue: number;
  totalRevenue: number;
  totalPaid: number;
  totalDue: number;
  totalFoodBills: number;
  weeklyProfit: number;
}

export default function Dashboard({ darkMode }: { darkMode: boolean }) {
  const [stats, setStats] = useState<Stats>({ totalEmployees: 0, todaySubmissions: 0, todayValidAccounts: 0, todayPaymentDue: 0, totalRevenue: 0, totalPaid: 0, totalDue: 0, totalFoodBills: 0, weeklyProfit: 0 });
  const [recentSubmissions, setRecentSubmissions] = useState<DailySubmission[]>([]);
  const [recentSales, setRecentSales] = useState<AccountSale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

    const [
      { count: empCount },
      { data: todaySubs },
      { data: payments },
      { data: sales },
      { data: foodBills },
      { data: recentSubs },
      { data: recentSalesData },
    ] = await Promise.all([
      supabase.from('employees').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('daily_submissions').select('valid_accounts, rate_per_account').eq('submission_date', today),
      supabase.from('employee_payments').select('amount, status'),
      supabase.from('account_sales').select('total_sold, sale_rate').gte('sale_date', weekAgo),
      supabase.from('food_bills').select('amount').gte('bill_date', weekAgo),
      supabase.from('daily_submissions').select('*, employees(name)').order('submission_date', { ascending: false }).order('created_at', { ascending: false }).limit(5),
      supabase.from('account_sales').select('*').order('sale_date', { ascending: false }).limit(5),
    ]);

    const todayValidAccounts = (todaySubs || []).reduce((s, r) => s + r.valid_accounts, 0);
    const todayPaymentDue = (todaySubs || []).reduce((s, r) => s + r.valid_accounts * r.rate_per_account, 0);
    const totalPaid = (payments || []).filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    const totalDue = (payments || []).filter(p => p.status === 'due').reduce((s, p) => s + p.amount, 0);
    const weeklyRevenue = (sales || []).reduce((s, r) => s + r.total_sold * r.sale_rate, 0);
    const weeklyFoodBills = (foodBills || []).reduce((s, f) => s + f.amount, 0);
    const weeklyProfit = weeklyRevenue - totalPaid - weeklyFoodBills;

    setStats({
      totalEmployees: empCount || 0,
      todaySubmissions: (todaySubs || []).length,
      todayValidAccounts,
      todayPaymentDue,
      totalRevenue: weeklyRevenue,
      totalPaid,
      totalDue,
      totalFoodBills: weeklyFoodBills,
      weeklyProfit,
    });
    setRecentSubmissions(recentSubs || []);
    setRecentSales(recentSalesData || []);
    setLoading(false);
  }

  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const sub = darkMode ? 'text-gray-400' : 'text-gray-500';

  const statCards = [
    { label: 'Active Employees', value: stats.totalEmployees, icon: Users, color: 'bg-blue-500', light: 'bg-blue-50 text-blue-600' },
    { label: "Today's Valid Accounts", value: stats.todayValidAccounts, icon: FileStack, color: 'bg-green-500', light: 'bg-green-50 text-green-600' },
    { label: "Today's Payment Due", value: `৳${stats.todayPaymentDue.toFixed(0)}`, icon: Banknote, color: 'bg-amber-500', light: 'bg-amber-50 text-amber-600' },
    { label: 'This Week Revenue', value: `৳${stats.totalRevenue.toFixed(0)}`, icon: ShoppingBag, color: 'bg-purple-500', light: 'bg-purple-50 text-purple-600' },
    { label: 'Total Paid to Staff', value: `৳${stats.totalPaid.toFixed(0)}`, icon: TrendingUp, color: 'bg-teal-500', light: 'bg-teal-50 text-teal-600' },
    { label: 'Payment Due (Total)', value: `৳${stats.totalDue.toFixed(0)}`, icon: TrendingDown, color: 'bg-red-500', light: 'bg-red-50 text-red-600' },
    { label: 'Food Bills (7 days)', value: `৳${stats.totalFoodBills.toFixed(0)}`, icon: UtensilsCrossed, color: 'bg-orange-500', light: 'bg-orange-50 text-orange-600' },
    { label: 'Weekly Net Profit', value: `৳${stats.weeklyProfit.toFixed(0)}`, icon: DollarSign, color: stats.weeklyProfit >= 0 ? 'bg-emerald-500' : 'bg-red-500', light: stats.weeklyProfit >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600' },
  ];

  if (loading) return <div className="flex items-center justify-center h-48"><div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map(({ label, value, icon: Icon, light }) => (
          <div key={label} className={`${bg} border rounded-xl p-4`}>
            <div className="flex items-start justify-between mb-2">
              <p className={`text-xs font-medium ${sub}`}>{label}</p>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${light}`}>
                <Icon size={16} />
              </div>
            </div>
            <p className={`text-xl font-bold ${text}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Submissions */}
        <div className={`${bg} border rounded-xl p-5`}>
          <h3 className={`font-semibold text-sm mb-4 ${text}`}>Recent Submissions</h3>
          {recentSubmissions.length > 0 ? (
            <div className="space-y-3">
              {recentSubmissions.map(s => (
                <div key={s.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold flex-shrink-0">
                      {(s.employees?.name || 'U').charAt(0)}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${text}`}>{s.employees?.name || 'Unknown'}</p>
                      <p className={`text-xs ${sub}`}>{s.submission_date} · {s.total_accounts} accounts</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-green-600">{s.valid_accounts} valid</p>
                    <p className={`text-xs ${sub}`}>৳{(s.valid_accounts * s.rate_per_account).toFixed(0)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className={`text-sm ${sub} text-center py-6`}>No submissions yet</p>
          )}
        </div>

        {/* Recent Sales */}
        <div className={`${bg} border rounded-xl p-5`}>
          <h3 className={`font-semibold text-sm mb-4 ${text}`}>Recent Account Sales</h3>
          {recentSales.length > 0 ? (
            <div className="space-y-3">
              {recentSales.map(s => (
                <div key={s.id} className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm font-medium ${text}`}>{s.buyer_name}</p>
                    <p className={`text-xs ${sub}`}>{s.sale_date} · {s.total_sold} sold · {s.back_count} back</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-blue-600">৳{(s.total_sold * s.sale_rate).toFixed(0)}</p>
                    <p className={`text-xs ${sub}`}>{s.good_count}G / {s.bad_count}B</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className={`text-sm ${sub} text-center py-6`}>No sales yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
