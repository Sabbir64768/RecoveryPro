import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { exportMultiSheet } from '../lib/export';
import { Download, TrendingUp, TrendingDown } from 'lucide-react';

type Period = '7d' | '14d' | '30d' | 'custom';

interface ProfitData {
  date: string;
  revenue: number;
  employeeCost: number;
  foodCost: number;
  profit: number;
}

interface EmpPerf {
  name: string;
  validAccounts: number;
  totalAccounts: number;
  payment: number;
}

export default function Reports({ darkMode }: { darkMode: boolean }) {
  const [period, setPeriod] = useState<Period>('7d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState({ revenue: 0, empCost: 0, foodCost: 0, profit: 0, totalSold: 0, totalValid: 0, totalPaymentDue: 0 });
  const [profitByDate, setProfitByDate] = useState<ProfitData[]>([]);
  const [empPerf, setEmpPerf] = useState<EmpPerf[]>([]);

  function getDateRange(): { start: string; end: string } {
    const now = new Date();
    const end = now.toISOString().split('T')[0];
    if (period === '7d') {
      const start = new Date(now.getTime() - 6 * 86400000).toISOString().split('T')[0];
      return { start, end };
    } else if (period === '14d') {
      const start = new Date(now.getTime() - 13 * 86400000).toISOString().split('T')[0];
      return { start, end };
    } else if (period === '30d') {
      const start = new Date(now.getTime() - 29 * 86400000).toISOString().split('T')[0];
      return { start, end };
    }
    return { start: customStart || end, end: customEnd || end };
  }

  useEffect(() => {
    if (period !== 'custom' || (customStart && customEnd)) {
      loadReports();
    }
  }, [period, customStart, customEnd]);

  async function loadReports() {
    setLoading(true);
    const { start, end } = getDateRange();

    const [{ data: sales }, { data: payments }, { data: foodBills }, { data: submissions }] = await Promise.all([
      supabase.from('account_sales').select('sale_date, total_sold, sale_rate').gte('sale_date', start).lte('sale_date', end),
      supabase.from('employee_payments').select('payment_date, amount, status').gte('payment_date', start).lte('payment_date', end),
      supabase.from('food_bills').select('bill_date, amount').gte('bill_date', start).lte('bill_date', end),
      supabase.from('daily_submissions').select('*, employees(name)').gte('submission_date', start).lte('submission_date', end),
    ]);

    const totalRevenue = (sales || []).reduce((s, r) => s + r.total_sold * r.sale_rate, 0);
    const totalEmpCost = (payments || []).filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    const totalFoodCost = (foodBills || []).reduce((s, f) => s + f.amount, 0);
    const totalProfit = totalRevenue - totalEmpCost - totalFoodCost;
    const totalSold = (sales || []).reduce((s, r) => s + r.total_sold, 0);
    const totalValid = (submissions || []).reduce((s, r) => s + r.valid_accounts, 0);
    const totalPaymentDue = (submissions || []).reduce((s, r) => s + r.valid_accounts * r.rate_per_account, 0);

    setSummary({ revenue: totalRevenue, empCost: totalEmpCost, foodCost: totalFoodCost, profit: totalProfit, totalSold, totalValid, totalPaymentDue });

    // Build daily profit data
    const days = getDaysInRange(start, end);
    const dailyData = days.map(day => {
      const rev = (sales || []).filter(s => s.sale_date === day).reduce((s, r) => s + r.total_sold * r.sale_rate, 0);
      const emp = (payments || []).filter(p => p.payment_date === day && p.status === 'paid').reduce((s, p) => s + p.amount, 0);
      const food = (foodBills || []).filter(f => f.bill_date === day).reduce((s, f) => s + f.amount, 0);
      return { date: day, revenue: rev, employeeCost: emp, foodCost: food, profit: rev - emp - food };
    }).filter(d => d.revenue > 0 || d.employeeCost > 0 || d.profit !== 0);
    setProfitByDate(dailyData.slice(-30));

    // Employee performance
    const empMap: Record<string, EmpPerf> = {};
    for (const sub of (submissions || [])) {
      const name = sub.employees?.name || 'Unknown';
      if (!empMap[sub.employee_id]) empMap[sub.employee_id] = { name, validAccounts: 0, totalAccounts: 0, payment: 0 };
      empMap[sub.employee_id].validAccounts += sub.valid_accounts;
      empMap[sub.employee_id].totalAccounts += sub.total_accounts;
      empMap[sub.employee_id].payment += sub.valid_accounts * sub.rate_per_account;
    }
    setEmpPerf(Object.values(empMap).sort((a, b) => b.validAccounts - a.validAccounts));

    setLoading(false);
  }

  function getDaysInRange(start: string, end: string): string[] {
    const days: string[] = [];
    const startDate = new Date(start);
    const endDate = new Date(end);
    const cur = new Date(startDate);
    while (cur <= endDate) {
      days.push(cur.toISOString().split('T')[0]);
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  }

  async function handleFullExport() {
    const { start, end } = getDateRange();
    const [{ data: sales }, { data: payments }, { data: foodBills }, { data: submissions }] = await Promise.all([
      supabase.from('account_sales').select('*').gte('sale_date', start).lte('sale_date', end),
      supabase.from('employee_payments').select('*, employees(name)').gte('payment_date', start).lte('payment_date', end),
      supabase.from('food_bills').select('*, employees(name)').gte('bill_date', start).lte('bill_date', end),
      supabase.from('daily_submissions').select('*, employees(name)').gte('submission_date', start).lte('submission_date', end),
    ]);

    exportMultiSheet([
      {
        name: 'Summary',
        data: [{ 'Period': `${start} to ${end}`, 'Total Revenue': summary.revenue, 'Employee Cost': summary.empCost, 'Food Cost': summary.foodCost, 'Net Profit': summary.profit }],
      },
      {
        name: 'Daily Submissions',
        data: (submissions || []).map(s => ({ Date: s.submission_date, Employee: s.employees?.name, Total: s.total_accounts, Valid: s.valid_accounts, Invalid: s.invalid_accounts, Back: s.back_accounts, Rate: s.rate_per_account, 'Payment Due': s.valid_accounts * s.rate_per_account })),
      },
      {
        name: 'Account Sales',
        data: (sales || []).map(s => ({ Date: s.sale_date, Buyer: s.buyer_name, 'Total Sold': s.total_sold, Good: s.good_count, Bad: s.bad_count, Back: s.back_count, Rate: s.sale_rate, Revenue: s.total_sold * s.sale_rate })),
      },
      {
        name: 'Payments',
        data: (payments || []).map(p => ({ Employee: p.employees?.name, Amount: p.amount, Date: p.payment_date, 'From': p.for_date_start, 'To': p.for_date_end, Status: p.status })),
      },
      {
        name: 'Food Bills',
        data: (foodBills || []).map(f => ({ Date: f.bill_date, Employee: f.employees?.name, Amount: f.amount, Description: f.description })),
      },
    ], `report-${start}-to-${end}`);
  }

  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const sub = darkMode ? 'text-gray-400' : 'text-gray-500';

  const maxProfit = Math.max(...profitByDate.map(d => Math.abs(d.profit)), 1);
  const maxRevenue = Math.max(...profitByDate.map(d => d.revenue), 1);
  const maxEmp = Math.max(...empPerf.map(e => e.validAccounts), 1);

  return (
    <div className="space-y-5">
      {/* Period selector */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 border border-gray-200 rounded-lg p-1">
          {([['7d', '7 Days'], ['14d', '14 Days'], ['30d', '30 Days'], ['custom', 'Custom']] as [Period, string][]).map(([p, label]) => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${period === p ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}>{label}</button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="flex items-center gap-2">
            <input className={`border rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200'}`} type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} />
            <span className={`text-xs ${sub}`}>to</span>
            <input className={`border rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200'}`} type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} />
          </div>
        )}
        <button onClick={handleFullExport} className="ml-auto flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
          <Download size={14} /> Export Full Report (XLSX)
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Revenue', value: `৳${summary.revenue.toFixed(0)}`, color: 'text-blue-600', sub: `${summary.totalSold} accounts sold` },
              { label: 'Employee Cost', value: `৳${summary.empCost.toFixed(0)}`, color: 'text-amber-600', sub: `৳${summary.totalPaymentDue.toFixed(0)} due total` },
              { label: 'Food Cost', value: `৳${summary.foodCost.toFixed(0)}`, color: 'text-orange-500', sub: 'food bills' },
              { label: 'Net Profit', value: `৳${summary.profit.toFixed(0)}`, color: summary.profit >= 0 ? 'text-green-600' : 'text-red-600', sub: summary.profit >= 0 ? 'Profit' : 'Loss' },
            ].map(s => (
              <div key={s.label} className={`${bg} border rounded-xl p-4`}>
                <div className="flex items-center gap-1 mb-1">
                  {s.label === 'Net Profit' && (summary.profit >= 0 ? <TrendingUp size={14} className="text-green-500" /> : <TrendingDown size={14} className="text-red-500" />)}
                  <p className={`text-xs ${sub}`}>{s.label}</p>
                </div>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className={`text-xs ${sub} mt-0.5`}>{s.sub}</p>
              </div>
            ))}
          </div>

          {/* Revenue vs Profit Chart */}
          {profitByDate.length > 0 && (
            <div className={`${bg} border rounded-xl p-5`}>
              <h3 className={`font-semibold text-sm mb-4 ${text}`}>Revenue vs Profit by Date</h3>
              <div className="flex items-center gap-4 text-xs mb-3">
                <span className="flex items-center gap-1"><span className="w-3 h-2 bg-blue-400 rounded inline-block" />Revenue</span>
                <span className="flex items-center gap-1"><span className="w-3 h-2 bg-green-400 rounded inline-block" />Profit</span>
                <span className="flex items-center gap-1"><span className="w-3 h-2 bg-red-400 rounded inline-block" />Loss</span>
              </div>
              <div className="flex items-end gap-1 h-36 overflow-x-auto pb-2">
                {profitByDate.map((d) => (
                  <div key={d.date} className="flex-shrink-0 flex flex-col items-center gap-0.5 min-w-8">
                    <div className="flex items-end gap-0.5 h-28">
                      <div className="w-3 bg-blue-400 rounded-t opacity-80" style={{ height: `${(d.revenue / maxRevenue) * 112}px`, minHeight: d.revenue > 0 ? 2 : 0 }} title={`Revenue: ৳${d.revenue.toFixed(0)}`} />
                      <div
                        className={`w-3 rounded-t opacity-80 ${d.profit >= 0 ? 'bg-green-400' : 'bg-red-400'}`}
                        style={{ height: `${(Math.abs(d.profit) / maxProfit) * 112}px`, minHeight: Math.abs(d.profit) > 0 ? 2 : 0 }}
                        title={`Profit: ৳${d.profit.toFixed(0)}`}
                      />
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap" style={{ fontSize: '9px' }}>{d.date.slice(5)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Employee Performance */}
          {empPerf.length > 0 && (
            <div className={`${bg} border rounded-xl p-5`}>
              <h3 className={`font-semibold text-sm mb-4 ${text}`}>Employee Performance</h3>
              <div className="space-y-3">
                {empPerf.map(emp => (
                  <div key={emp.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className={sub}>{emp.name}</span>
                      <div className="flex gap-4">
                        <span className={`font-medium ${text}`}>{emp.validAccounts} valid / {emp.totalAccounts} total</span>
                        <span className="font-bold text-amber-600">৳{emp.payment.toFixed(0)}</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(emp.validAccounts / maxEmp) * 100}%` }} />
                    </div>
                    <div className="flex justify-between text-xs mt-0.5">
                      <span className={`${sub}`} style={{ fontSize: '10px' }}>
                        {emp.totalAccounts > 0 ? Math.round((emp.validAccounts / emp.totalAccounts) * 100) : 0}% valid rate
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Profit breakdown */}
          {(summary.revenue > 0 || summary.empCost > 0 || summary.foodCost > 0) && (
            <div className={`${bg} border rounded-xl p-5`}>
              <h3 className={`font-semibold text-sm mb-4 ${text}`}>Cost Breakdown</h3>
              {[
                { label: 'Revenue', amount: summary.revenue, color: 'bg-blue-500', textColor: 'text-blue-600' },
                { label: 'Employee Payments (paid)', amount: -summary.empCost, color: 'bg-amber-500', textColor: 'text-amber-600' },
                { label: 'Food Bills', amount: -summary.foodCost, color: 'bg-orange-500', textColor: 'text-orange-600' },
                { label: 'Net Profit', amount: summary.profit, color: summary.profit >= 0 ? 'bg-green-500' : 'bg-red-500', textColor: summary.profit >= 0 ? 'text-green-600' : 'text-red-600' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className={`text-sm ${sub}`}>{item.label}</span>
                  </div>
                  <span className={`font-semibold text-sm ${item.textColor}`}>
                    {item.amount < 0 ? '-' : '+'}৳{Math.abs(item.amount).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
