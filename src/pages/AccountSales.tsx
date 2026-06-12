import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, ShoppingBag, Download } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AccountSale } from '../types';
import Modal from '../components/Modal';
import { exportToXLSX, exportToCSV } from '../lib/export';

const emptyForm = {
  sale_date: new Date().toISOString().split('T')[0],
  buyer_name: '',
  total_sold: '',
  good_count: '',
  bad_count: '',
  back_count: '',
  sale_rate: '',
  notes: '',
};

export default function AccountSales({ darkMode }: { darkMode: boolean }) {
  const [items, setItems] = useState<AccountSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AccountSale | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('account_sales').select('*').order('sale_date', { ascending: false });
    setItems(data || []);
    setLoading(false);
  }

  function openAdd() { setEditing(null); setForm(emptyForm); setError(''); setShowModal(true); }
  function openEdit(item: AccountSale) {
    setEditing(item);
    setForm({ sale_date: item.sale_date, buyer_name: item.buyer_name, total_sold: String(item.total_sold), good_count: String(item.good_count), bad_count: String(item.bad_count), back_count: String(item.back_count), sale_rate: String(item.sale_rate), notes: item.notes || '' });
    setError(''); setShowModal(true);
  }

  async function handleSave() {
    if (!form.buyer_name.trim()) { setError('Buyer name is required'); return; }
    const total = parseInt(form.total_sold) || 0;
    const good = parseInt(form.good_count) || 0;
    const bad = parseInt(form.bad_count) || 0;
    const back = parseInt(form.back_count) || 0;
    setSaving(true); setError('');
    const payload = { sale_date: form.sale_date, buyer_name: form.buyer_name.trim(), total_sold: total, good_count: good, bad_count: bad, back_count: back, sale_rate: parseFloat(form.sale_rate) || 0, notes: form.notes.trim() || null };
    let err;
    if (editing) ({ error: err } = await supabase.from('account_sales').update(payload).eq('id', editing.id));
    else ({ error: err } = await supabase.from('account_sales').insert(payload));
    if (err) setError(err.message);
    else { setShowModal(false); load(); }
    setSaving(false);
  }

  async function handleDelete(id: string) {
    await supabase.from('account_sales').delete().eq('id', id);
    setDeleteId(null); load();
  }

  function handleExport(type: 'xlsx' | 'csv') {
    const data = filtered.map(s => ({
      Date: s.sale_date,
      Buyer: s.buyer_name,
      'Total Sold': s.total_sold,
      'Good': s.good_count,
      'Bad': s.bad_count,
      'Back (Returned)': s.back_count,
      'Sale Rate (৳)': s.sale_rate,
      'Revenue (৳)': (s.total_sold * s.sale_rate).toFixed(2),
      Notes: s.notes || '',
    }));
    if (type === 'xlsx') exportToXLSX(data, 'account-sales');
    else exportToCSV(data, 'account-sales');
  }

  const filtered = items.filter(i =>
    i.buyer_name.toLowerCase().includes(search.toLowerCase()) ||
    i.sale_date.includes(search)
  );

  const totalRevenue = items.reduce((s, i) => s + i.total_sold * i.sale_rate, 0);
  const totalSold = items.reduce((s, i) => s + i.total_sold, 0);
  const totalBack = items.reduce((s, i) => s + i.back_count, 0);
  const totalGood = items.reduce((s, i) => s + i.good_count, 0);
  const totalBad = items.reduce((s, i) => s + i.bad_count, 0);

  const f = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }));
  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const sub = darkMode ? 'text-gray-400' : 'text-gray-500';

  // Revenue preview
  const revenuePreview = (parseInt(form.total_sold) || 0) * (parseFloat(form.sale_rate) || 0);
  const netAfterBack = ((parseInt(form.total_sold) || 0) - (parseInt(form.back_count) || 0)) * (parseFloat(form.sale_rate) || 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className={`w-full border rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200'}`} placeholder="Search by buyer or date..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('xlsx')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg"><Download size={13} /> XLSX</button>
          <button onClick={() => handleExport('csv')} className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-200 rounded-lg"><Download size={13} /> CSV</button>
          <button onClick={openAdd} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg flex items-center gap-2"><Plus size={14} /> Record Sale</button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total Revenue', value: `৳${totalRevenue.toFixed(0)}`, color: 'text-blue-600' },
          { label: 'Total Sold', value: totalSold, color: 'text-gray-700' },
          { label: 'Good Accounts', value: totalGood, color: 'text-green-600' },
          { label: 'Bad Accounts', value: totalBad, color: 'text-red-500' },
          { label: 'Back (Returned)', value: totalBack, color: 'text-amber-600' },
        ].map(s => (
          <div key={s.label} className={`${bg} border rounded-xl p-3`}>
            <p className={`text-xs ${sub}`}>{s.label}</p>
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className={`${bg} border rounded-xl overflow-hidden`}>
        {loading ? (
          <div className="flex items-center justify-center h-32"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <ShoppingBag size={36} className="mx-auto text-gray-300 mb-3" />
            <p className={`text-sm ${sub}`}>{search ? 'No results' : 'No sales recorded yet'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`border-b ${darkMode ? 'border-gray-700 bg-gray-700/40' : 'border-gray-100 bg-gray-50'}`}>
                  {['Date', 'Buyer', 'Total Sold', 'Good ✓', 'Bad ✗', 'Back ↩', 'Rate', 'Revenue', ''].map(h => (
                    <th key={h} className={`text-left px-3 py-3 text-xs font-semibold uppercase tracking-wide ${sub}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id} className={`border-b last:border-0 ${darkMode ? 'border-gray-700 hover:bg-gray-700/50' : 'border-gray-50 hover:bg-gray-50'}`}>
                    <td className={`px-3 py-3 font-medium text-xs ${text}`}>{item.sale_date}</td>
                    <td className={`px-3 py-3 font-medium ${text}`}>{item.buyer_name}</td>
                    <td className={`px-3 py-3 ${sub}`}>{item.total_sold}</td>
                    <td className="px-3 py-3 font-medium text-green-600">{item.good_count}</td>
                    <td className="px-3 py-3 font-medium text-red-500">{item.bad_count}</td>
                    <td className="px-3 py-3 font-medium text-amber-600">{item.back_count}</td>
                    <td className={`px-3 py-3 ${sub}`}>৳{item.sale_rate}</td>
                    <td className="px-3 py-3 font-semibold text-blue-600">৳{(item.total_sold * item.sale_rate).toFixed(0)}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(item)} className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600"><Pencil size={13} /></button>
                        <button onClick={() => setDeleteId(item.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 size={13} /></button>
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
        <Modal title={editing ? 'Edit Sale Record' : 'Record Account Sale'} onClose={() => setShowModal(false)} size="lg">
          {error && <p className="mb-3 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Sale Date</label>
              <input className="input-field" type="date" value={form.sale_date} onChange={e => f('sale_date', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Buyer Name *</label>
              <input className="input-field" placeholder="Buyer name" value={form.buyer_name} onChange={e => f('buyer_name', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Total Accounts Sold</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.total_sold} onChange={e => f('total_sold', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Sale Rate (৳/account)</label>
              <input className="input-field" type="number" min="0" step="0.01" placeholder="0" value={form.sale_rate} onChange={e => f('sale_rate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Good Accounts ✓</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.good_count} onChange={e => f('good_count', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Bad Accounts ✗</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.bad_count} onChange={e => f('bad_count', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Back Accounts (Returned) ↩</label>
              <input className="input-field" type="number" min="0" placeholder="0" value={form.back_count} onChange={e => f('back_count', e.target.value)} />
            </div>
            <div className="bg-blue-50 rounded-lg p-3 text-sm">
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">Gross Revenue:</span>
                <span className="font-bold text-blue-700">৳{revenuePreview.toFixed(0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 text-xs">Net (after back):</span>
                <span className="text-blue-600 text-xs">৳{netAfterBack.toFixed(0)}</span>
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
              <textarea className="input-field resize-none" rows={2} value={form.notes} onChange={e => f('notes', e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg">
              {saving ? 'Saving...' : editing ? 'Update' : 'Record Sale'}
            </button>
          </div>
        </Modal>
      )}

      {deleteId && (
        <Modal title="Delete Sale" onClose={() => setDeleteId(null)} size="sm">
          <p className="text-sm text-gray-600 mb-5">Delete this sale record?</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
            <button onClick={() => handleDelete(deleteId)} className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-lg">Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
