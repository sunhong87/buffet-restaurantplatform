import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { CalendarCheck, PlusCircle, Pencil, Trash2, CheckCircle2 } from 'lucide-react';

interface Reservation {
  id: number;
  customer_name: string;
  phone: string;
  num_adults: number;
  num_children: number;
  status: string;
  check_in_time: string;
  table_id?: number | null;
}

interface Table {
  id: number;
  name: string;
  seats: number;
  floor: string;
}

export const Reservations: React.FC = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [availableTables, setAvailableTables] = useState<Table[]>([]);
  const [isEditing, setIsEditing] = useState<Reservation | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    customer_name: '',
    phone: '',
    num_adults: 2,
    num_children: 0,
    check_in_time: '',
    status: 'Confirmed',
    table_id: '' as string | number,
  });

  useEffect(() => {
    fetchReservations();
  }, []);

  const fetchReservations = async () => {
    try {
      const res = await apiClient.get('/reservations');
      if (res.data) {
        setReservations(res.data.map((r: any) => ({
          ...r,
          id: r.ID || r.id
        })));
      }
    } catch (error) {
      console.error('Failed to fetch reservations', error);
      setReservations([
        { id: 101, customer_name: 'Nguyen Van A', phone: '0901234567', num_adults: 2, num_children: 0, status: 'Confirmed', check_in_time: new Date().toISOString() },
      ]);
    }
  };

  const fetchAvailableTables = async () => {
    try {
      const res = await apiClient.get('/tables/available');
      setAvailableTables(res.data || []);
    } catch (error) {
      console.error('Failed to fetch available tables', error);
      setAvailableTables([]);
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await apiClient.put(`/reservations/${id}/status`, { status });
      setReservations(reservations.map(r => r.id === id ? { ...r, status } : r));
    } catch (error) {
      console.error('Failed to change status', error);
      alert('Error changing status');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you certain you want to delete this booking?')) return;
    try {
      await apiClient.delete(`/reservations/${id}`);
      setReservations(reservations.filter(r => r.id !== id));
    } catch (error) {
      console.error('Failed to delete reservation', error);
      alert('Error deleting reservation');
    }
  };

  const handleSave = async () => {
    try {
      const checkInRFC3339 = formData.check_in_time
        ? new Date(formData.check_in_time).toISOString()
        : new Date().toISOString();

      const tableId = formData.table_id !== '' ? Number(formData.table_id) : null;

      const basePayload: any = {
        customer_name: formData.customer_name,
        phone: formData.phone,
        num_adults: Number(formData.num_adults),
        num_children: Number(formData.num_children),
        check_in_time: checkInRFC3339,
        table_id: tableId,
      };

      if (isEditing) {
        const payload = { ...basePayload, status: formData.status };
        await apiClient.put(`/reservations/${isEditing.id}`, payload);
      } else {
        await apiClient.post('/reservations', basePayload);
      }
      setIsEditing(null);
      setIsAdding(false);
      resetForm();
      fetchReservations();
    } catch (error) {
      console.error('Failed to save reservation', error);
      alert('Error saving reservation');
    }
  };

  const resetForm = () => {
    setFormData({
      customer_name: '',
      phone: '',
      num_adults: 2,
      num_children: 0,
      check_in_time: '',
      status: 'Confirmed',
      table_id: '',
    });
  };

  const openEdit = (res: Reservation) => {
    setIsEditing(res);
    setIsAdding(false);
    fetchAvailableTables();
    let formattedDate = res.check_in_time;
    try {
      const d = new Date(res.check_in_time);
      formattedDate = d.toISOString().slice(0, 16);
    } catch(e) {}

    setFormData({
      customer_name: res.customer_name,
      phone: res.phone,
      num_adults: res.num_adults,
      num_children: res.num_children,
      check_in_time: formattedDate,
      status: res.status,
      table_id: res.table_id ?? '',
    });
  };

  const openAdd = () => {
    setIsAdding(true);
    setIsEditing(null);
    fetchAvailableTables();
    resetForm();
    const now = new Date();
    now.setHours(now.getHours() + 1);
    now.setMinutes(0);
    setFormData(prev => ({ ...prev, check_in_time: now.toISOString().slice(0, 16) }));
  };

  const inputCls = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-500 outline-none';

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-sky-100 text-sky-600 rounded-xl">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Booking Requests</h1>
            <p className="text-slate-500 font-medium">Manage all upcoming client reservations</p>
          </div>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center px-4 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-all shadow-md"
        >
          <PlusCircle className="w-5 h-5 mr-2" />
          New Reservation
        </button>
      </div>

      {(isAdding || isEditing) && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Customer</label>
              <input type="text" value={formData.customer_name} onChange={e => setFormData({...formData, customer_name: e.target.value})} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Phone</label>
              <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Check-in Time</label>
              <input type="datetime-local" value={formData.check_in_time} onChange={e => setFormData({...formData, check_in_time: e.target.value})} className={inputCls} />
            </div>
            <div className="flex gap-2">
              <div className="w-1/2">
                <label className="block text-sm font-bold text-slate-700 mb-1">Adults</label>
                <input type="number" min="0" value={formData.num_adults} onChange={e => setFormData({...formData, num_adults: Number(e.target.value)})} className={inputCls} />
              </div>
              <div className="w-1/2">
                <label className="block text-sm font-bold text-slate-700 mb-1">Children</label>
                <input type="number" min="0" value={formData.num_children} onChange={e => setFormData({...formData, num_children: Number(e.target.value)})} className={inputCls} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Assign Table <span className="text-slate-400 font-normal">(optional)</span></label>
              <select value={formData.table_id} onChange={e => setFormData({...formData, table_id: e.target.value})} className={inputCls}>
                <option value="">— No table —</option>
                {availableTables.map(t => (
                  <option key={t.id} value={t.id}>Table {t.name} · {t.seats} seats · Floor {t.floor}</option>
                ))}
              </select>
            </div>
            {isEditing && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Status</label>
                <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className={inputCls}>
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Arrived">Arrived</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            )}
          </div>
          <div className="flex justify-end space-x-2 pt-2">
            <button onClick={() => { setIsAdding(false); setIsEditing(null); }} className="px-5 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 transition-all shadow-sm text-sm">Cancel</button>
            <button onClick={handleSave} className="px-5 py-2 bg-emerald-500 text-white font-bold rounded-lg hover:bg-emerald-600 transition-all shadow-md text-sm">Save Booking</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 text-sm font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <th className="px-6 py-4">Ref ID</th>
              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4">Guests</th>
              <th className="px-6 py-4">Time</th>
              <th className="px-6 py-4">Table</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {reservations.map(res => (
              <tr key={res.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-mono font-bold text-slate-400">#{res.id}</td>
                <td className="px-6 py-4">
                  <p className="font-bold text-slate-800">{res.customer_name}</p>
                  <p className="text-sm font-medium text-slate-500 mt-0.5">{res.phone}</p>
                </td>
                <td className="px-6 py-4 font-bold text-slate-700">
                  {res.num_adults} Adult{res.num_adults !== 1 ? 's' : ''}{res.num_children > 0 ? `, ${res.num_children} Child${res.num_children > 1 ? 'ren' : ''}` : ''}
                </td>
                <td className="px-6 py-4 font-medium text-slate-600">
                  {new Date(res.check_in_time).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-slate-600 font-medium">
                  {res.table_id ? <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-lg text-xs font-bold">Table #{res.table_id}</span> : <span className="text-slate-400">—</span>}
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full uppercase tracking-widest ${
                    res.status === 'Confirmed' ? 'bg-sky-100 text-sky-700' :
                    res.status === 'Arrived' ? 'bg-emerald-100 text-emerald-700' :
                    res.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {res.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-2 flex items-center justify-end">
                  {res.status === 'Pending' && (
                    <button
                      onClick={() => handleStatusChange(res.id, 'Confirmed')}
                      className="p-2 text-sky-600 hover:bg-sky-50 rounded-lg transition-colors inline-flex items-center"
                      title="Confirm Reservation"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                  )}
                  {res.status === 'Confirmed' && (
                    <button
                      onClick={() => handleStatusChange(res.id, 'Arrived')}
                      className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors inline-flex items-center"
                      title="Mark Arrived"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    onClick={() => openEdit(res)}
                    className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors inline-flex items-center"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(res.id)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors inline-flex items-center"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {reservations.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-slate-500 font-medium">No reservations found. Add a booking!</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
