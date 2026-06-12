import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Users, UserCheck, UserX } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Employee } from '../types';
import Modal from '../components/Modal';
import { exportToXLSX, exportToCSV } from '../lib/export';
import { Download } from 'lucide-react';

const emptyForm = { name: '', phone: '', email: '', status: 'active' as 'active' | 'inactive', default_rate: '10' };

export default function Employees({ darkMode }: { darkMode: boolean }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('employees').select('id, name, phone, email, status, default_rate, created_at').order('name');
    setEmployees(data || []);
    setLoading(false);
  }

  function openAdd() { setEditing(null); setForm(emptyForm); setError(''); setShowModal(true); }
  function openEdit(emp: Employee) {
    setEditing(emp);
    setForm({ name: emp.name, phone: emp.phone || '', email: emp.email || '', status: emp.status, default_rate: String(emp.default_rate) });
    setError(''); setShowModal(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { setError('Name is required'); return; }
    setSaving(true); setError('');
    const payload = { name: form.name.trim(), phone: form.phone.trim() || null, email: form.email.trim() || null, status: form.status, default_rate: parseFloat(form.default_rate) || 10 };
    let err;
    if (editing) ({ error: err } = await supabase.from('employees').update(payload).eq('id', editing.id));
    else ({ error: err } = await supabase.from('employees').insert(payload));
    if (err) setError(err.message);
    else { setShowModal(false); load(); }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    await supabase.from('employees').delete().eq('id', id);
    setDeleteId(null); load();
  }

  function handleExport(type: 'xlsx' | 'csv') {
    const data = filtered.map(e => ({
      Name: e.name,
      Phone: e.phone || '',
      Email: e.email || '',
      'Default Rate (৳)': e.default_rate,
      Status: e.status,
      'Joined': e.created_at.split('T')[0],
    }));
    if (type === 'xlsx') exportToXLSX(data, 'employees');
    else exportToCSV(data, 'employees');
  }

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    (e.phone || '').includes(search)
  );

  const f = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));
  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const inp = darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className={`w-full border rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${inp}`} placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('xlsx')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg transition-colors">
            <Download size={13} /> XLSX
          </button>
          <button onClick={() => handleExport('csv')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg transition-colors">
            <Download size={13} /> CSV
          </button>
          <button onClick={openAdd} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-2 transition-colors">
            <Plus size={14} /> Add Employee
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: 'Total', value: employees.length, color: 'text-blue-600' },
          { label: 'Active', value: employees.filter(e => e.status === 'active').length, color: 'text-green-600' },
          { label: 'Inactive', value: employees.filter(e => e.status === 'inactive').length, color: 'text-red-500' },
        ].map(s => (
          <div key={s.label} className={`${bg} border rounded-xl p-3`}>
            <p className="text-xs text-gray-500">{s.label}</p>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className={`${bg} border rounded-xl overflow-hidden`}>
        {loading ? (
          <div className="flex items-center justify-center h-32"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <Users size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-400">{search ? 'No results' : 'No employees. Add your first employee!'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-gray-700 bg-gray-700/40' : 'border-gray-100 bg-gray-50'}`}>
                  {['Name', 'Phone', 'Default Rate', 'Status', ''].map(h => (
                    <th key={h} className={`text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(emp => (
                  <tr key={emp.id} className={`border-b last:border-0 ${darkMode ? 'border-gray-700 hover:bg-gray-700/50' : 'border-gray-50 hover:bg-gray-50'}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold flex-shrink-0">
                          {emp.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>{emp.name}</p>
                          {emp.email && <p className="text-xs text-gray-400">{emp.email}</p>}
                        </div>
                      </div>
                    </td>
                    <td className={`px-4 py-3 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>{emp.phone || '-'}</td>
                    <td className={`px-4 py-3 font-medium ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>৳{emp.default_rate}/account</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${emp.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {emp.status === 'active' ? <UserCheck size={10} /> : <UserX size={10} />}
                        {emp.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(emp)} className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"><Pencil size={13} /></button>
                        <button onClick={() => setDeleteId(emp.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title={editing ? 'Edit Employee' : 'Add Employee'} onClose={() => setShowModal(false)}>
          {error && <p className="mb-3 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
              <input className="input-field" placeholder="Employee name" value={form.name} onChange={e => f('name', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
                <input className="input-field" placeholder="01XXXXXXXXX" value={form.phone} onChange={e => f('phone', e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Default Rate (৳/account)</label>
                <input className="input-field" type="number" min="0" step="0.01" placeholder="10" value={form.default_rate} onChange={e => f('default_rate', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Email (optional)</label>
              <input className="input-field" type="email" placeholder="email@example.com" value={form.email} onChange={e => f('email', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select className="input-field" value={form.status} onChange={e => f('status', e.target.value as any)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors">
              {saving ? 'Saving...' : editing ? 'Update' : 'Add Employee'}
            </button>
          </div>
        </Modal>
      )}

      {deleteId && (
        <Modal title="Delete Employee" onClose={() => setDeleteId(null)} size="sm">
          <p className="text-sm text-gray-600 mb-5">Delete this employee? All their submissions and payment records will also be deleted.</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={() => handleDelete(deleteId)} className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-lg">Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
