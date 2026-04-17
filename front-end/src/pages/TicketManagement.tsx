import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { Ticket, PlusCircle, Pencil, Tag } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface TicketType {
  id: number;
  name: string;
  price: number;
  ticket_type: string;
  status: string;
}

const emptyForm = { name: '', price: 0, ticket_type: 'adult', status: 'Active' };

export const TicketManagement: React.FC = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchTickets(); }, []);

  const fetchTickets = async () => {
    try {
      const res = await apiClient.get('/tickets');
      setTickets((res.data || []).map((t: any) => ({ ...t, id: t.ID || t.id })));
    } catch (e) {
      console.error('Failed to load tickets', e);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (t: TicketType) => {
    setEditingId(t.id);
    setForm({ name: t.name, price: t.price, ticket_type: t.ticket_type, status: t.status });
    setShowModal(true);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = { ...form, price: Number(form.price) };
      if (editingId !== null) {
        await apiClient.put(`/tickets/${editingId}`, payload);
      } else {
        await apiClient.post('/tickets', payload);
      }
      setShowModal(false);
      fetchTickets();
    } catch (e) {
      console.error('Failed to save ticket', e);
      alert('Error saving ticket type');
    } finally {
      setLoading(false);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'Active') return 'bg-emerald-100 text-emerald-700';
    if (status === 'Deprecated') return 'bg-slate-100 text-slate-500';
    return 'bg-slate-100 text-slate-500';
  };

  const inputCls = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-violet-500 outline-none';

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-violet-100 text-violet-600 rounded-xl">
            <Ticket className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Ticket Types</h1>
            <p className="text-slate-500 font-medium">Manage buffet ticket types and pricing</p>
          </div>
        </div>
        {user?.role !== 'COUNTER' && (
          <button
            id="btn-create-ticket"
            onClick={openCreate}
            className="flex items-center px-4 py-2 bg-violet-600 text-white font-bold rounded-lg hover:bg-violet-700 transition-all shadow-md"
          >
            <PlusCircle className="w-5 h-5 mr-2" />
            New Ticket Type
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 text-sm font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <th className="px-6 py-4">ID</th>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Price</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.map(t => (
              <tr key={t.id} className={`hover:bg-slate-50/50 transition-colors ${t.status === 'Deprecated' ? 'opacity-60' : ''}`}>
                <td className="px-6 py-4 font-mono font-bold text-slate-400">#{t.id}</td>
                <td className="px-6 py-4 font-bold text-slate-800">{t.name}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-violet-50 text-violet-700 text-xs font-bold rounded-full uppercase">
                    <Tag className="w-3 h-3" />{t.ticket_type}
                  </span>
                </td>
                <td className="px-6 py-4 font-bold text-slate-700">
                  {t.price.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' })}
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full uppercase tracking-widest ${statusBadge(t.status)}`}>
                    {t.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  {user?.role !== 'COUNTER' && (
                    <button
                      onClick={() => openEdit(t)}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors inline-flex items-center"
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-slate-400 font-medium">
                  No ticket types yet. Create your first one!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-5">
            <h2 className="text-xl font-black text-slate-800">
              {editingId !== null ? 'Edit Ticket Type' : 'New Ticket Type'}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Name</label>
                <input
                  id="ticket-name"
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Adult Buffet"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Price (VND)</label>
                <input
                  id="ticket-price"
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={e => setForm({ ...form, price: Number(e.target.value) })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Ticket Category</label>
                <select
                  id="ticket-category"
                  value={form.ticket_type}
                  onChange={e => setForm({ ...form, ticket_type: e.target.value })}
                  className={inputCls}
                >
                  <option value="adult">Adult</option>
                  <option value="child">Child</option>
                  <option value="vip">VIP</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Status</label>
                <select
                  id="ticket-status"
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}
                  className={inputCls}
                >
                  <option value="Active">Active</option>
                  <option value="Deprecated">Deprecated</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowModal(false)}
                className="px-5 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-all text-sm"
              >
                Cancel
              </button>
              <button
                id="btn-save-ticket"
                onClick={handleSave}
                disabled={loading}
                className="px-5 py-2 bg-violet-600 text-white font-bold rounded-lg hover:bg-violet-700 transition-all text-sm disabled:opacity-60"
              >
                {loading ? 'Saving…' : 'Save Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
