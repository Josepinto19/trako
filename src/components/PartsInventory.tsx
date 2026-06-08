import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { Part } from '../types';
import { Plus, Search, Edit2, Trash2, X, Check, Loader2, Package } from 'lucide-react';

export default function PartsInventory() {
  const { user } = useAuth();
  const [parts, setParts] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ name: '', category: 'General', quantity: '', price: '' });

  const fetchParts = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('parts')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false });
    setParts(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchParts(); }, [fetchParts]);

  const resetForm = () => {
    setForm({ name: '', category: 'General', quantity: '', price: '' });
    setShowForm(false);
    setEditingId(null);
  };

  const startEdit = (p: Part) => {
    setForm({ name: p.name, category: p.category, quantity: String(p.quantity), price: String(p.price) });
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const qty = parseInt(form.quantity) || 0;
    const price = parseFloat(form.price) || 0;

    if (editingId) {
      await supabase
        .from('parts')
        .update({ name: form.name, category: form.category, quantity: qty, price, updated_at: new Date().toISOString() })
        .eq('id', editingId)
        .eq('user_id', user!.id);
    } else {
      await supabase.from('parts').insert({
        user_id: user!.id,
        name: form.name,
        category: form.category,
        quantity: qty,
        price,
      });
    }

    resetForm();
    await fetchParts();
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('parts').delete().eq('id', id).eq('user_id', user!.id);
    await fetchParts();
  };

  const filtered = parts.filter((p) => {
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  const inputClass = 'w-full bg-surface-850 border border-surface-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-surface-500 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all';

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search parts..."
            className="w-full bg-surface-850 border border-surface-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder-surface-500 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
          />
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 bg-brand-500 hover:bg-brand-400 text-white font-medium rounded-lg px-4 py-2.5 text-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Part
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={resetForm}>
          <div className="bg-surface-900 border border-surface-800 rounded-2xl p-6 w-full max-w-lg animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-white">{editingId ? 'Edit Part' : 'Add Part'}</h3>
              <button onClick={resetForm} className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Part Name" className={inputClass} required />
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category (e.g., Screen, Battery)" className={inputClass} />
              <div className="flex gap-3">
                <input value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="Qty" type="number" min="0" className={`${inputClass} flex-1`} />
                <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Price ($)" type="number" step="0.01" min="0" className={`${inputClass} flex-1`} />
              </div>
              <button onClick={handleSave} disabled={saving} className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white font-medium rounded-lg py-2.5 text-sm transition-all flex items-center justify-center gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? 'Saving...' : editingId ? 'Update Part' : 'Add Part'}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-brand-400 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <Package className="w-12 h-12 text-surface-700 mx-auto mb-3" />
          <p className="text-surface-500 text-sm">No parts yet. Add your first one!</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-800">
                <th className="text-left py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Name</th>
                <th className="text-left py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider hidden sm:table-cell">Category</th>
                <th className="text-right py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Qty</th>
                <th className="text-right py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Price</th>
                <th className="text-right py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-b border-surface-800/50 hover:bg-surface-900/50 transition-colors">
                  <td className="py-3 px-4 text-white font-medium">{p.name}</td>
                  <td className="py-3 px-4 text-surface-400 hidden sm:table-cell">{p.category}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-lg text-xs font-medium border ${
                      p.quantity <= 5 ? 'bg-red-500/10 text-red-300 border-red-500/20' : 'bg-surface-500/10 text-surface-300 border-surface-500/20'
                    }`}>
                      {p.quantity}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right text-white">${p.price.toFixed(2)}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => startEdit(p)} className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-all">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

