import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Download, Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DailySubmission, Employee } from '../types';
import Modal from '../components/Modal';
import { exportToXLSX, exportToCSV } from '../lib/export';

function getLast7Days(anchorDate: Date): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(anchorDate);
    d.setDate(anchorDate.getDate() - 6 + i);
    return d.toISOString().split('T')[0];
  });
}

function formatDay(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return {
    day: d.toLocaleDateString('en-US', { weekday: 'short' }),
    date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    full: dateStr,
  };
}

const emptyForm = {
  employee_id: '',
  submission_date: new Date().toISOString().split('T')[0],
  total_accounts: '',
  valid_accounts: '',
  invalid_accounts: '',
  back_accounts: '',
  rate_per_account: '',
  notes: '',
};

export default function DailySubmissions({ darkMode }: { darkMode: boolean }) {
  const [submissions, setSubmissions] = useState<DailySubmission[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [anchorDate, setAnchorDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DailySubmission | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailSub, setDetailSub] = useState<DailySubmission | null>(null);

  const days = getLast7Days(anchorDate);

  const load = useCallback(async () => {
    setLoading(true);
    const startDate = days[0];
    const endDate = days[6];
    const [{ data: subs }, { data: emps }] = await Promise.all([
      supabase.from('daily_submissions').select('*, employees(name, default_rate)')
        .gte('submission_date', startDate)
        .lte('submission_date', endDate)
        .order('submission_date', { ascending: false }),
      supabase.from('employees').select('*').eq('status', 'active').order('name'),
    ]);
    setSubmissions(subs || []);
    setEmployees(emps || []);
    setLoading(false);
  }, [days.join(',')]);

  useEffect(() => { load(); }, [load]);

  function openAdd(empId?: string, date?: string) {
    setEditing(null);
    const emp = employees.find(e => e.id === empId);
    setForm({
      ...emptyForm,
      employee_id: empId || (employees[0]?.id || ''),
      submission_date: date || new Date().toISOString().split('T')[0],
      rate_per_account: String(emp?.default_rate || employees[0]?.default_rate || 10),
    });
    setError('');
    setShowModal(true);
  }

  function openEdit(sub: DailySubmission) {
    setEditing(sub);
    setForm({
      employee_id: sub.employee_id,
      submission_date: sub.submission_date,
      total_accounts: String(sub.total_accounts),
      valid_accounts: String(sub.valid_accounts),
      invalid_accounts: String(sub.invalid_accounts),
      back_accounts: String(sub.back_accounts),
      rate_per_account: String(sub.rate_per_account),
      notes: sub.notes || '',
    });
    setError('');
    setShowModal(true);
  }

  async function handleSave() {
    if (!form.employee_id) { setError('Select an employee'); return; }
    const total = parseInt(form.total_accounts) || 0;
    const valid = parseInt(form.valid_accounts) || 0;
    const invalid = parseInt(form.invalid_accounts) || 0;
    const back = parseInt(form.back_accounts) || 0;
    if (valid + invalid + back > total && total > 0) {
      setError('Valid + Invalid + Back cannot exceed Total');
      return;
    }
    setSaving(true); setError('');
    const payload = {
      employee_id: form.employee_id,
      submission_date: form.submission_date,
      total_accounts: total,
      valid_accounts: valid,
      invalid_accounts: invalid,
      back_accounts: back,
      rate_per_account: parseFloat(form.rate_per_account) || 10,
      notes: form.notes.trim() || null,
    };
    let err;
    if (editing) {
      ({ error: err } = await supabase.from('daily_submissions').update(payload).eq('id', editing.id));
    } else {
      ({ error: err } = await supabase.from('daily_submissions').insert(payload));
    }
    if (err) setError(err.message.includes('unique') ? 'Submission for this employee and date already exists' : err.message);
    else { setShowModal(false); load(); }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    await supabase.from('daily_submissions').delete().eq('id', id);
    setDeleteId(null); load();
  }

  function handleExport(type: 'xlsx' | 'csv') {
    const data = submissions.map(s => ({
      Date: s.submission_date,
      Employee: s.employees?.name || '',
      'Total Accounts': s.total_accounts,
      'Valid Accounts': s.valid_accounts,
      'Invalid Accounts': s.invalid_accounts,
      'Back Accounts': s.back_accounts,
      'Rate (৳)': s.rate_per_account,
      'Payment Due (৳)': (s.valid_accounts * s.rate_per_account).toFixed(2),
      Notes: s.notes || '',
    }));
    if (type === 'xlsx') exportToXLSX(data, `daily-submissions-${days[0]}-to-${days[6]}`);
    else exportToCSV(data, `daily-submissions-${days[0]}-to-${days[6]}`);
  }

  // Build grid: employees × days
  const subMap: Record<string, Record<string, DailySubmission>> = {};
  for (const sub of submissions) {
    if (!subMap[sub.employee_id]) subMap[sub.employee_id] = {};
    subMap[sub.employee_id][sub.submission_date] = sub;
  }

  // Day totals
  const dayTotals = days.map(d => {
    const daySubs = submissions.filter(s => s.submission_date === d);
    return {
      date: d,
      total: daySubs.reduce((s, x) => s + x.total_accounts, 0),
      valid: daySubs.reduce((s, x) => s + x.valid_accounts, 0),
      payment: daySubs.reduce((s, x) => s + x.valid_accounts * x.rate_per_account, 0),
    };
  });

  const f = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));
  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const sub = darkMode ? 'text-gray-400' : 'text-gray-500';
  const rowBg = darkMode ? 'bg-gray-900' : 'bg-gray-50';

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date navigation */}
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-2 py-1.5">
          <button onClick={() => { const d = new Date(anchorDate); d.setDate(d.getDate() - 7); setAnchorDate(d); }} className="p-1 hover:bg-gray-100 rounded">
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-medium text-gray-700 min-w-32 text-center">{days[0]} → {days[6]}</span>
          <button onClick={() => { const d = new Date(anchorDate); d.setDate(d.getDate() + 7); setAnchorDate(d); }} className="p-1 hover:bg-gray-100 rounded">
            <ChevronRight size={16} />
          </button>
          <button onClick={() => setAnchorDate(new Date())} className="text-xs text-blue-600 hover:underline px-1">Today</button>
        </div>

        {/* View toggle */}
        <div className="flex gap-1 border border-gray-200 rounded-lg p-1">
          <button onClick={() => setView('grid')} className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${view === 'grid' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}>7-Day Grid</button>
          <button onClick={() => setView('list')} className={`px-3 py-1 text-xs rounded-md font-medium transition-colors ${view === 'list' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}>List View</button>
        </div>

        <div className="flex gap-2 ml-auto">
          <button onClick={() => handleExport('xlsx')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg">
            <Download size={13} /> XLSX
          </button>
          <button onClick={() => handleExport('csv')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg">
            <Download size={13} /> CSV
          </button>
          <button onClick={() => openAdd()} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-2">
            <Plus size={14} /> Add Submission
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : view === 'grid' ? (
        /* 7-Day Grid */
        <div className={`${bg} border rounded-xl overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                  <th className={`text-left px-4 py-3 text-xs font-semibold ${sub} min-w-32 sticky left-0 ${bg} z-10`}>Employee</th>
                  {days.map(d => {
                    const fmt = formatDay(d);
                    const isToday = d === today;
                    return (
                      <th key={d} className={`px-3 py-3 text-center min-w-28 ${isToday ? 'bg-blue-50' : ''}`}>
                        <p className={`text-xs font-semibold ${isToday ? 'text-blue-600' : sub}`}>{fmt.day}</p>
                        <p className={`text-xs ${isToday ? 'text-blue-500' : sub}`}>{fmt.date}</p>
                        {isToday && <div className="w-1 h-1 rounded-full bg-blue-500 mx-auto mt-0.5" />}
                      </th>
                    );
                  })}
                  <th className={`px-3 py-3 text-center text-xs font-semibold ${sub}`}>7-Day Total</th>
                </tr>
              </thead>
              <tbody>
                {employees.map(emp => {
                  const empSubs = subMap[emp.id] || {};
                  const weekTotal = days.reduce((s, d) => s + (empSubs[d]?.valid_accounts || 0), 0);
                  const weekPayment = days.reduce((s, d) => s + ((empSubs[d]?.valid_accounts || 0) * (empSubs[d]?.rate_per_account || emp.default_rate)), 0);
                  return (
                    <tr key={emp.id} className={`border-b last:border-0 ${darkMode ? 'border-gray-700' : 'border-gray-50'}`}>
                      <td className={`px-4 py-3 sticky left-0 z-10 ${bg}`}>
                        <p className={`font-medium text-xs ${text}`}>{emp.name}</p>
                        <p className={`text-xs ${sub}`}>৳{emp.default_rate}/acc</p>
                      </td>
                      {days.map(d => {
                        const s = empSubs[d];
                        const isToday = d === today;
                        return (
                          <td key={d} className={`px-2 py-2 text-center ${isToday ? 'bg-blue-50/50' : ''}`}>
                            {s ? (
                              <button
                                onClick={() => setDetailSub(s)}
                                className={`w-full text-center rounded-lg py-1.5 px-2 transition-colors ${
                                  s.valid_accounts > 0
                                    ? 'bg-green-50 hover:bg-green-100 cursor-pointer'
                                    : 'bg-gray-50 hover:bg-gray-100 cursor-pointer'
                                }`}
                              >
                                <p className="text-xs font-bold text-green-700">{s.valid_accounts}✓</p>
                                <p className="text-xs text-gray-500">{s.total_accounts} total</p>
                                <p className="text-xs text-amber-600">৳{(s.valid_accounts * s.rate_per_account).toFixed(0)}</p>
                              </button>
                            ) : (
                              <button
                                onClick={() => openAdd(emp.id, d)}
                                className="w-full text-center rounded-lg py-3 border border-dashed border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-colors group"
                              >
                                <Plus size={12} className="mx-auto text-gray-300 group-hover:text-blue-400" />
                              </button>
                            )}
                          </td>
                        );
                      })}
                      <td className={`px-3 py-2 text-center ${rowBg}`}>
                        <p className={`text-xs font-bold ${text}`}>{weekTotal}</p>
                        <p className="text-xs text-amber-600 font-medium">৳{weekPayment.toFixed(0)}</p>
                      </td>
                    </tr>
                  );
                })}
                {/* Day totals row */}
                <tr className={`border-t-2 ${darkMode ? 'border-gray-600 bg-gray-700/50' : 'border-gray-200 bg-gray-50'}`}>
                  <td className={`px-4 py-3 font-semibold text-xs ${text} sticky left-0 ${rowBg}`}>TOTAL</td>
                  {dayTotals.map(dt => (
                    <td key={dt.date} className="px-2 py-3 text-center">
                      <p className={`text-xs font-bold ${text}`}>{dt.valid}✓</p>
                      <p className="text-xs text-amber-600">৳{dt.payment.toFixed(0)}</p>
                    </td>
                  ))}
                  <td className={`px-3 py-3 text-center ${rowBg}`}>
                    <p className={`text-xs font-bold ${text}`}>{dayTotals.reduce((s, d) => s + d.valid, 0)}</p>
                    <p className="text-xs text-amber-600">৳{dayTotals.reduce((s, d) => s + d.payment, 0).toFixed(0)}</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* List View */
        <div className={`${bg} border rounded-xl overflow-hidden`}>
          {submissions.length === 0 ? (
            <div className="text-center py-12">
              <Calendar size={36} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-400">No submissions in this period</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={`border-b ${darkMode ? 'border-gray-700 bg-gray-700/40' : 'border-gray-100 bg-gray-50'}`}>
                    {['Date', 'Employee', 'Total', 'Valid', 'Invalid', 'Back', 'Rate', 'Payment Due', ''].map(h => (
                      <th key={h} className={`text-left px-3 py-3 text-xs font-semibold uppercase tracking-wide ${sub}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {submissions.map(s => (
                    <tr key={s.id} className={`border-b last:border-0 ${darkMode ? 'border-gray-700 hover:bg-gray-700/50' : 'border-gray-50 hover:bg-gray-50'}`}>
                      <td className={`px-3 py-2.5 font-medium text-xs ${s.submission_date === today ? 'text-blue-600' : text}`}>{s.submission_date}</td>
                      <td className={`px-3 py-2.5 font-medium ${text}`}>{s.employees?.name}</td>
                      <td className={`px-3 py-2.5 ${sub}`}>{s.total_accounts}</td>
                      <td className="px-3 py-2.5 font-medium text-green-600">{s.valid_accounts}</td>
                      <td className="px-3 py-2.5 text-red-500">{s.invalid_accounts}</td>
                      <td className="px-3 py-2.5 text-amber-600">{s.back_accounts}</td>
                      <td className={`px-3 py-2.5 ${sub}`}>৳{s.rate_per_account}</td>
                      <td className="px-3 py-2.5 font-semibold text-amber-600">৳{(s.valid_accounts * s.rate_per_account).toFixed(2)}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(s)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil size={13} /></button>
                          <button onClick={() => setDeleteId(s.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Detail popup */}
      {detailSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDetailSub(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 w-72">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">{detailSub.employees?.name}</h3>
              <button onClick={() => setDetailSub(null)} className="p-1 hover:bg-gray-100 rounded"><X size={16} /></button>
            </div>
            <p className="text-xs text-gray-500 mb-3">{detailSub.submission_date}</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Total</span><span className="font-medium">{detailSub.total_accounts}</span></div>
              <div className="flex justify-between"><span className="text-green-600">Valid</span><span className="font-bold text-green-600">{detailSub.valid_accounts}</span></div>
              <div className="flex justify-between"><span className="text-red-500">Invalid</span><span className="font-medium text-red-500">{detailSub.invalid_accounts}</span></div>
              <div className="flex justify-between"><span className="text-amber-600">Back</span><span className="font-medium text-amber-600">{detailSub.back_accounts}</span></div>
              <div className="border-t pt-2 flex justify-between"><span className="text-gray-500">Rate</span><span>৳{detailSub.rate_per_account}</span></div>
              <div className="flex justify-between"><span className="font-semibold">Payment Due</span><span className="font-bold text-amber-700">৳{(detailSub.valid_accounts * detailSub.rate_per_account).toFixed(2)}</span></div>
              {detailSub.notes && <p className="text-xs text-gray-400 border-t pt-2">{detailSub.notes}</p>}
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => { openEdit(detailSub); setDetailSub(null); }} className="flex-1 text-sm text-blue-600 border border-blue-200 rounded-lg py-2 hover:bg-blue-50">Edit</button>
              <button onClick={() => { setDeleteId(detailSub.id); setDetailSub(null); }} className="flex-1 text-sm text-red-600 border border-red-200 rounded-lg py-2 hover:bg-red-50">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <Modal title={editing ? 'Edit Submission' : 'Add Daily Submission'} onClose={() => setShowModal(false)} size="lg">
          {error && <p className="mb-3 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Employee *</label>
              <select className="input-field" value={form.employee_id} onChange={e => {
                const emp = employees.find(x => x.id === e.target.value);
                setForm(p => ({ ...p, employee_id: e.target.value, rate_per_account: String(emp?.default_rate || p.rate_per_account) }));
              }}>
                <option value="">-- Select Employee --</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name} (৳{e.default_rate}/acc)</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Date</label>
              <input className="input-field" type="date" value={form.submission_date} onChange={e => f('submission_date', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Rate per Account (৳)</label>
              <input className="input-field" type="number" min="0" step="0.01" value={form.rate_per_account} onChange={e => f('rate_per_account', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Total Accounts</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.total_accounts} onChange={e => f('total_accounts', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Valid Accounts</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.valid_accounts} onChange={e => f('valid_accounts', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Invalid Accounts</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.invalid_accounts} onChange={e => f('invalid_accounts', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Back Accounts</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.back_accounts} onChange={e => f('back_accounts', e.target.value)} />
            </div>
            {/* Payment preview */}
            <div className="col-span-2 bg-blue-50 rounded-lg p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Due:</span>
                <span className="font-bold text-blue-700">
                  ৳{((parseInt(form.valid_accounts) || 0) * (parseFloat(form.rate_per_account) || 0)).toFixed(2)}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">{form.valid_accounts || 0} valid × ৳{form.rate_per_account || 0}</p>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
              <textarea className="input-field resize-none" rows={2} value={form.notes} onChange={e => f('notes', e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors">
              {saving ? 'Saving...' : editing ? 'Update' : 'Add Submission'}
            </button>
          </div>
        </Modal>
      )}

      {deleteId && (
        <Modal title="Delete Submission" onClose={() => setDeleteId(null)} size="sm">
          <p className="text-sm text-gray-600 mb-5">Delete this submission record?</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={() => handleDelete(deleteId)} className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-lg">Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
