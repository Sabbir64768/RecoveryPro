import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, UtensilsCrossed, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { FoodBill, Employee } from '../types';
import Modal from '../components/Modal';
import { exportToXLSX, exportToCSV } from '../lib/export';

const emptyForm = { employee_id: '', bill_date: new Date().toISOString().split('T')[0], amount: '', description: '' };

export default function FoodBills({ darkMode }: { darkMode: boolean }) {
  const [items, setItems] = useState<FoodBill[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<FoodBill | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const [{ data }, { data: emps }] = await Promise.all([
      supabase.from('food_bills').select('*, employees(name)').order('bill_date', { ascending: false }),
      supabase.from('employees').select('*').eq('status', 'active').order('name'),
    ]);
    setItems(data || []);
    setEmployees(emps || []);
    setLoading(false);
  }

  function openAdd() { setEditing(null); setForm({ ...emptyForm, employee_id: employees[0]?.id || '' }); setError(''); setShowModal(true); }
  function openEdit(item: FoodBill) {
    setEditing(item);
    setForm({ employee_id: item.employee_id, bill_date: item.bill_date, amount: String(item.amount), description: item.description || '' });
    setError(''); setShowModal(true);
  }

  async function handleSave() {
    if (!form.employee_id || !form.amount) { setError('Employee and amount required'); return; }
    setSaving(true); setError('');
    const payload = { employee_id: form.employee_id, bill_date: form.bill_date, amount: parseFloat(form.amount), description: form.description.trim() || null };
    let err;
    if (editing) ({ error: err } = await supabase.from('food_bills').update(payload).eq('id', editing.id));
    else ({ error: err } = await supabase.from('food_bills').insert(payload));
    if (err) setError(err.message);
    else { setShowModal(false); load(); }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    await supabase.from('food_bills').delete().eq('id', id);
    setDeleteId(null); load();
  }

  function handleExport(type: 'xlsx' | 'csv') {
    const data = filtered.map(b => ({
      Date: b.bill_date,
      Employee: b.employees?.name || '',
      Amount: b.amount,
      Description: b.description || '',
    }));
    if (type === 'xlsx') exportToXLSX(data, 'food-bills');
    else exportToCSV(data, 'food-bills');
  }

  const filtered = items.filter(i => {
    const matchSearch = (i.employees?.name || '').toLowerCase().includes(search.toLowerCase()) || (i.description || '').toLowerCase().includes(search.toLowerCase());
    const matchEmp = !filterEmployee || i.employee_id === filterEmployee;
    return matchSearch && matchEmp;
  });

  const totalAmount = filtered.reduce((s, i) => s + i.amount, 0);

  // Per-employee summary
  const empSummary: Record<string, { name: string; total: number }> = {};
  for (const item of items) {
    const name = item.employees?.name || 'Unknown';
    if (!empSummary[item.employee_id]) empSummary[item.employee_id] = { name, total: 0 };
    empSummary[item.employee_id].total += item.amount;
  }

  const f = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));
  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const sub = darkMode ? 'text-gray-400' : 'text-gray-500';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className={`w-full border rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200'}`} placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className={`border rounded-lg px-3 py-2 text-sm focus:outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200'}`} value={filterEmployee} onChange={e => setFilterEmployee(e.target.value)}>
          <option value="">All Employees</option>
          {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        <div className="flex gap-2 ml-auto">
          <button onClick={() => handleExport('xlsx')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg"><Download size={13} /> XLSX</button>
          <button onClick={() => handleExport('csv')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg"><Download size={13} /> CSV</button>
          <button onClick={openAdd} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-2"><Plus size={14} /> Add Bill</button>
        </div>
      </div>

      {/* Per-employee summary */}
      {Object.keys(empSummary).length > 0 && (
        <div className="flex flex-wrap gap-3">
          {Object.entries(empSummary).map(([id, { name, total }]) => (
            <div key={id} className={`${bg} border rounded-xl p-3 min-w-32`}>
              <p className={`text-xs font-medium ${text}`}>{name}</p>
              <p className="text-lg font-bold text-orange-600">৳{total.toFixed(0)}</p>
              <p className={`text-xs ${sub}`}>food bills</p>
            </div>
          ))}
          <div className={`${bg} border border-orange-200 rounded-xl p-3 min-w-32`}>
            <p className={`text-xs font-medium ${text}`}>Grand Total</p>
            <p className="text-lg font-bold text-orange-600">৳{Object.values(empSummary).reduce((s, e) => s + e.total, 0).toFixed(0)}</p>
            <p className={`text-xs ${sub}`}>{items.length} records</p>
          </div>
        </div>
      )}

      <div className={`${bg} border rounded-xl overflow-hidden`}>
        {loading ? (
          <div className="flex items-center justify-center h-32"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <UtensilsCrossed size={36} className="mx-auto text-gray-300 mb-3" />
            <p className={`text-sm ${sub}`}>{search || filterEmployee ? 'No results' : 'No food bills yet'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-gray-700 bg-gray-700/40' : 'border-gray-100 bg-gray-50'}`}>
                  {['Date', 'Employee', 'Amount', 'Description', ''].map(h => (
                    <th key={h} className={`text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide ${sub}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id} className={`border-b last:border-0 ${darkMode ? 'border-gray-700 hover:bg-gray-700/50' : 'border-gray-50 hover:bg-gray-50'}`}>
                    <td className={`px-4 py-3 text-xs font-medium ${text}`}>{item.bill_date}</td>
                    <td className={`px-4 py-3 font-medium ${text}`}>{item.employees?.name || '-'}</td>
                    <td className="px-4 py-3 font-bold text-orange-600">৳{item.amount.toFixed(2)}</td>
                    <td className={`px-4 py-3 ${sub}`}>{item.description || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(item)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil size={13} /></button>
                        <button onClick={() => setDeleteId(item.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className={`border-t ${darkMode ? 'border-gray-600 bg-gray-700/30' : 'border-gray-200 bg-gray-50'}`}>
                  <td colSpan={2} className={`px-4 py-2 text-xs font-semibold ${sub}`}>Total (filtered)</td>
                  <td className="px-4 py-2 font-bold text-orange-600">৳{totalAmount.toFixed(2)}</td>
                  <td colSpan={2} />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title={editing ? 'Edit Food Bill' : 'Add Food Bill'} onClose={() => setShowModal(false)}>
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
                <label className="block text-xs font-medium text-gray-700 mb-1">Date</label>
                <input className="input-field" type="date" value={form.bill_date} onChange={e => f('bill_date', e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Amount (৳) *</label>
                <input className="input-field" type="number" min="0" step="0.01" value={form.amount} onChange={e => f('amount', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
              <textarea className="input-field resize-none" rows={2} placeholder="Lunch, dinner, snacks..." value={form.description} onChange={e => f('description', e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg">
              {saving ? 'Saving...' : editing ? 'Update' : 'Add Bill'}
            </button>
          </div>
        </Modal>
      )}

      {deleteId && (
        <Modal title="Delete Bill" onClose={() => setDeleteId(null)} size="sm">
          <p className="text-sm text-gray-600 mb-5">Delete this food bill record?</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={() => handleDelete(deleteId)} className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-lg">Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
