import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Banknote, CheckCircle, Download, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { EmployeePayment, Employee, DailySubmission } from '../types';
import Modal from '../components/Modal';
import { exportToXLSX, exportToCSV } from '../lib/export';

const emptyForm = {
  employee_id: '',
  amount: '',
  payment_date: new Date().toISOString().split('T')[0],
  for_date_start: '',
  for_date_end: '',
  status: 'due' as 'due' | 'paid',
  notes: '',
};

export default function PaymentManagement({ darkMode }: { darkMode: boolean }) {
  const [payments, setPayments] = useState<EmployeePayment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [submissions, setSubmissions] = useState<DailySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'due' | 'paid'>('all');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [editing, setEditing] = useState<EmployeePayment | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  // For auto-calc
  const [calcEmpId, setCalcEmpId] = useState('');
  const [calcStart, setCalcStart] = useState('');
  const [calcEnd, setCalcEnd] = useState('');
  const [calcResult, setCalcResult] = useState<{ amount: number; subs: DailySubmission[] } | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const [{ data: pays }, { data: emps }, { data: subs }] = await Promise.all([
      supabase.from('employee_payments').select('*, employees(name)').order('payment_date', { ascending: false }),
      supabase.from('employees').select('*').eq('status', 'active').order('name'),
      supabase.from('daily_submissions').select('*, employees(name)').order('submission_date', { ascending: false }),
    ]);
    setPayments(pays || []);
    setEmployees(emps || []);
    setSubmissions(subs || []);
    setLoading(false);
  }

  function openAdd() { setEditing(null); setForm({ ...emptyForm, employee_id: employees[0]?.id || '' }); setError(''); setShowModal(true); }
  function openEdit(p: EmployeePayment) {
    setEditing(p);
    setForm({ employee_id: p.employee_id, amount: String(p.amount), payment_date: p.payment_date, for_date_start: p.for_date_start || '', for_date_end: p.for_date_end || '', status: p.status, notes: p.notes || '' });
    setError(''); setShowModal(true);
  }

  async function handleSave() {
    if (!form.employee_id || !form.amount) { setError('Employee and amount are required'); return; }
    setSaving(true); setError('');
    const payload = {
      employee_id: form.employee_id,
      amount: parseFloat(form.amount),
      payment_date: form.payment_date,
      for_date_start: form.for_date_start || null,
      for_date_end: form.for_date_end || null,
      status: form.status,
      paid_at: form.status === 'paid' ? new Date().toISOString() : null,
      notes: form.notes.trim() || null,
    };
    let err;
    if (editing) ({ error: err } = await supabase.from('employee_payments').update(payload).eq('id', editing.id));
    else ({ error: err } = await supabase.from('employee_payments').insert(payload));
    if (err) setError(err.message);
    else { setShowModal(false); load(); }
    setSaving(false);
  }

  async function markPaid(id: string) {
    await supabase.from('employee_payments').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', id);
    load();
  }

  async function handleDelete(id: string) {
    await supabase.from('employee_payments').delete().eq('id', id);
    setDeleteId(null); load();
  }

  function calcFromSubmissions() {
    if (!calcEmpId || !calcStart || !calcEnd) return;
    const subs = submissions.filter(s =>
      s.employee_id === calcEmpId &&
      s.submission_date >= calcStart &&
      s.submission_date <= calcEnd
    );
    const amount = subs.reduce((sum, s) => sum + s.valid_accounts * s.rate_per_account, 0);
    setCalcResult({ amount, subs });
  }

  function applyCalcResult() {
    if (!calcResult) return;
    setForm(p => ({ ...p, employee_id: calcEmpId, amount: String(calcResult.amount), for_date_start: calcStart, for_date_end: calcEnd, status: 'due' }));
    setShowCalcModal(false);
    setShowModal(true);
    setEditing(null);
  }

  function handleExport(type: 'xlsx' | 'csv') {
    const data = filtered.map(p => ({
      Employee: p.employees?.name || '',
      Amount: p.amount,
      'Payment Date': p.payment_date,
      'From Date': p.for_date_start || '',
      'To Date': p.for_date_end || '',
      Status: p.status,
      'Paid At': p.paid_at ? p.paid_at.split('T')[0] : '',
      Notes: p.notes || '',
    }));
    if (type === 'xlsx') exportToXLSX(data, 'payments');
    else exportToCSV(data, 'payments');
  }

  const filtered = payments.filter(p => {
    const matchSearch = (p.employees?.name || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    const matchEmp = !filterEmployee || p.employee_id === filterEmployee;
    return matchSearch && matchStatus && matchEmp;
  });

  const totalDue = payments.filter(p => p.status === 'due').reduce((s, p) => s + p.amount, 0);
  const totalPaid = payments.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0);

  const f = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));
  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const sub = darkMode ? 'text-gray-400' : 'text-gray-500';

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className={`w-full border rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200'}`} placeholder="Search employee..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className={`border rounded-lg px-3 py-2 text-sm focus:outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200'}`} value={filterEmployee} onChange={e => setFilterEmployee(e.target.value)}>
          <option value="">All Employees</option>
          {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        <div className="flex gap-1 border border-gray-200 rounded-lg p-1">
          {(['all', 'due', 'paid'] as const).map(s => (
            <button key={s} onClick={() => setFilterStatus(s)} className={`px-3 py-1 text-xs rounded-md font-medium capitalize ${filterStatus === s ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}>{s}</button>
          ))}
        </div>
        <div className="flex gap-2 ml-auto">
          <button onClick={() => handleExport('xlsx')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg"><Download size={13} /> XLSX</button>
          <button onClick={() => handleExport('csv')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg"><Download size={13} /> CSV</button>
          <button onClick={() => { setCalcResult(null); setCalcEmpId(employees[0]?.id || ''); setCalcStart(''); setCalcEnd(''); setShowCalcModal(true); }} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 rounded-lg">
            <ChevronDown size={13} /> Auto-Calculate
          </button>
          <button onClick={openAdd} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-2"><Plus size={14} /> Add Payment</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Records', value: payments.length, color: 'text-gray-700' },
          { label: 'Total Due', value: `৳${totalDue.toFixed(0)}`, color: 'text-amber-600' },
          { label: 'Total Paid', value: `৳${totalPaid.toFixed(0)}`, color: 'text-green-600' },
          { label: 'Due Records', value: payments.filter(p => p.status === 'due').length, color: 'text-red-500' },
        ].map(s => (
          <div key={s.label} className={`${bg} border rounded-xl p-3`}>
            <p className={`text-xs ${sub}`}>{s.label}</p>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Pending payments by employee summary */}
      {payments.filter(p => p.status === 'due').length > 0 && (
        <div className={`${bg} border rounded-xl p-4`}>
          <h3 className={`font-semibold text-sm mb-3 ${text}`}>Pending Payment Summary</h3>
          <div className="flex flex-wrap gap-3">
            {employees.map(emp => {
              const due = payments.filter(p => p.employee_id === emp.id && p.status === 'due');
              if (due.length === 0) return null;
              const amount = due.reduce((s, p) => s + p.amount, 0);
              const dates = due.map(p => p.for_date_start || p.payment_date).sort();
              return (
                <div key={emp.id} className="bg-amber-50 border border-amber-200 rounded-lg p-3 min-w-40">
                  <p className="font-semibold text-sm text-gray-900">{emp.name}</p>
                  <p className="text-lg font-bold text-amber-700">৳{amount.toFixed(0)}</p>
                  <p className="text-xs text-gray-500">{due.length} record{due.length > 1 ? 's' : ''}</p>
                  {dates[0] && <p className="text-xs text-gray-400">From: {dates[0]}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className={`${bg} border rounded-xl overflow-hidden`}>
        {loading ? (
          <div className="flex items-center justify-center h-32"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <Banknote size={36} className="mx-auto text-gray-300 mb-3" />
            <p className={`text-sm ${sub}`}>{search ? 'No results' : 'No payment records yet'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-gray-700 bg-gray-700/40' : 'border-gray-100 bg-gray-50'}`}>
                  {['Employee', 'Amount', 'Date', 'Period Covered', 'Status', ''].map(h => (
                    <th key={h} className={`text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide ${sub}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className={`border-b last:border-0 ${darkMode ? 'border-gray-700 hover:bg-gray-700/50' : 'border-gray-50 hover:bg-gray-50'}`}>
                    <td className={`px-4 py-3 font-medium ${text}`}>{p.employees?.name || '-'}</td>
                    <td className="px-4 py-3 font-bold text-blue-600">৳{p.amount.toFixed(2)}</td>
                    <td className={`px-4 py-3 text-xs ${sub}`}>{p.payment_date}</td>
                    <td className={`px-4 py-3 text-xs ${sub}`}>
                      {p.for_date_start && p.for_date_end ? `${p.for_date_start} → ${p.for_date_end}` : p.for_date_start || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.status === 'paid' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {p.status === 'due' && (
                          <button onClick={() => markPaid(p.id)} className="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600" title="Mark Paid"><CheckCircle size={13} /></button>
                        )}
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil size={13} /></button>
                        <button onClick={() => setDeleteId(p.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Auto-calculate modal */}
      {showCalcModal && (
        <Modal title="Calculate Payment from Submissions" onClose={() => setShowCalcModal(false)} size="md">
          <div className="space-y-3">
            <p className="text-xs text-gray-500">Select employee and date range to auto-calculate payment based on valid account submissions.</p>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Employee</label>
              <select className="input-field" value={calcEmpId} onChange={e => setCalcEmpId(e.target.value)}>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
                <input className="input-field" type="date" value={calcStart} onChange={e => setCalcStart(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
                <input className="input-field" type="date" value={calcEnd} onChange={e => setCalcEnd(e.target.value)} />
              </div>
            </div>
            <button onClick={calcFromSubmissions} className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-medium py-2 rounded-lg transition-colors">
              Calculate
            </button>
            {calcResult && (
              <div className={`rounded-xl p-4 ${calcResult.amount > 0 ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-gray-700">Total Payment Due:</span>
                  <span className="text-xl font-bold text-green-700">৳{calcResult.amount.toFixed(2)}</span>
                </div>
                <div className="space-y-1 text-xs text-gray-500">
                  {calcResult.subs.map(s => (
                    <div key={s.id} className="flex justify-between">
                      <span>{s.submission_date}: {s.valid_accounts} valid × ৳{s.rate_per_account}</span>
                      <span className="font-medium">৳{(s.valid_accounts * s.rate_per_account).toFixed(0)}</span>
                    </div>
                  ))}
                  {calcResult.subs.length === 0 && <p>No submissions found in this date range.</p>}
                </div>
                {calcResult.subs.length > 0 && (
                  <button onClick={applyCalcResult} className="w-full mt-3 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2 rounded-lg">
                    Create Payment Record
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="flex justify-end mt-4">
            <button onClick={() => setShowCalcModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Close</button>
          </div>
        </Modal>
      )}

      {/* Add/Edit modal */}
      {showModal && (
        <Modal title={editing ? 'Edit Payment' : 'Add Payment Record'} onClose={() => setShowModal(false)}>
          {error && <p className="mb-3 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Employee *</label>
              <select className="input-field" value={form.employee_id} onChange={e => f('employee_id', e.target.value)}>
                <option value="">-- Select --</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Amount (৳) *</label>
                <input className="input-field" type="number" min="0" step="0.01" value={form.amount} onChange={e => f('amount', e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Payment Date</label>
                <input className="input-field" type="date" value={form.payment_date} onChange={e => f('payment_date', e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Period Start</label>
                <input className="input-field" type="date" value={form.for_date_start} onChange={e => f('for_date_start', e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Period End</label>
                <input className="input-field" type="date" value={form.for_date_end} onChange={e => f('for_date_end', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select className="input-field" value={form.status} onChange={e => f('status', e.target.value as any)}>
                <option value="due">Due</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
              <textarea className="input-field resize-none" rows={2} value={form.notes} onChange={e => f('notes', e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg">
              {saving ? 'Saving...' : editing ? 'Update' : 'Add Payment'}
            </button>
          </div>
        </Modal>
      )}

      {deleteId && (
        <Modal title="Delete Payment" onClose={() => setDeleteId(null)} size="sm">
          <p className="text-sm text-gray-600 mb-5">Delete this payment record?</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={() => handleDelete(deleteId)} className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-lg">Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
