import React, { useEffect, useState, useCallback } from 'react';
import apiClient from '../services/apiClient';
import {
  ShoppingCart, PlusCircle, Trash2, CreditCard, Banknote,
  QrCode, Eye, Pencil, X, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

/* ─── Types ──────────────────────────────────────────────────── */
interface Table { id: number; name: string; seats: number; floor: string; }
interface TicketType { id: number; name: string; price: number; ticket_type: string; status: string; }
interface OrderItem { id: number; ticket_id: number; quantity: number; subtotal: number; ticket: TicketType; }
interface Order {
  id: number;
  table_id: number | null;
  total_amount: number;
  payment_method: string;
  status: string;
  order_date: string;
  items: OrderItem[];
}
/** Local draft item — exists only before the order is persisted */
interface DraftItem {
  ticket_id: number;
  name: string;
  price: number;
  ticket_type: string;
  quantity: number;
  subtotal: number;
}

/* ─── Helpers ─────────────────────────────────────────────────── */
const fmtVND = (n: number) => n.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });

const payOptions = [
  { value: 'cash', label: 'Cash', icon: <Banknote className="w-4 h-4" /> },
  { value: 'credit_card', label: 'Credit Card', icon: <CreditCard className="w-4 h-4" /> },
  { value: 'qr_code', label: 'QR Code', icon: <QrCode className="w-4 h-4" /> },
];

const statusBadge = (status: string) =>
  status === 'Completed'
    ? 'bg-emerald-100 text-emerald-700'
    : 'bg-amber-100 text-amber-700';

const normalize = (o: any): Order => ({
  ...o,
  id: o.ID || o.id,
  items: o.items || [],
});

/* ─── Component ───────────────────────────────────────────────── */
export const PaymentManagement: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [availableTables, setAvailableTables] = useState<Table[]>([]);

  /* inline table-select saving state: orderId → saving flag */
  const [savingTable, setSavingTable] = useState<Record<number, boolean>>({});

  // Create-order modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<{ table_id: string; payment_method: string }>({
    table_id: '', payment_method: 'cash',
  });
  // Draft items for New Order modal (not yet persisted)
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [draftTicketForm, setDraftTicketForm] = useState<{ ticket_id: string; quantity: number }>({
    ticket_id: '', quantity: 1,
  });

  // View (read-only) modal
  const [viewOrder, setViewOrder] = useState<Order | null>(null);

  // Edit modal (add / remove items)
  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const [addTicketForm, setAddTicketForm] = useState<{ ticket_id: string; quantity: number }>({
    ticket_id: '', quantity: 1,
  });

  // Checkout modal
  const [checkoutOrder, setCheckoutOrder] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState('cash');

  /* ─── Data fetching ─────────────────────────────────────────── */
  const fetchOrders = useCallback(async () => {
    try {
      // No status filter — load ALL orders
      const res = await apiClient.get('/orders');
      setOrders((res.data || []).map(normalize));
    } catch (e) { console.error('Failed to fetch orders', e); }
  }, []);

  const fetchTickets = useCallback(async () => {
    try {
      const res = await apiClient.get('/tickets');
      setTickets(
        (res.data || [])
          .filter((t: any) => (t.status || 'Active') === 'Active')
          .map((t: any) => ({ ...t, id: t.ID || t.id }))
      );
    } catch (e) { console.error('Failed to fetch tickets', e); }
  }, []);

  const fetchAvailableTables = useCallback(async () => {
    try {
      const res = await apiClient.get('/tables/available');
      setAvailableTables(res.data || []);
    } catch (e) { setAvailableTables([]); }
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchTickets();
    fetchAvailableTables(); // load once, shared across all rows
  }, [fetchOrders, fetchTickets, fetchAvailableTables]);

  /* ─── Handlers ──────────────────────────────────────────────── */

  // Inline table assignment
  const handleTableChange = async (orderId: number, tableIdStr: string) => {
    setSavingTable(s => ({ ...s, [orderId]: true }));
    try {
      const payload: any = {};
      if (tableIdStr) payload.table_id = Number(tableIdStr);
      else payload.table_id = null;
      await apiClient.put(`/orders/${orderId}`, payload);
      setOrders(prev => prev.map(o =>
        o.id === orderId ? { ...o, table_id: tableIdStr ? Number(tableIdStr) : null } : o
      ));
    } catch (e) {
      console.error('Failed to update table', e);
      alert('Error updating table');
    } finally {
      setSavingTable(s => ({ ...s, [orderId]: false }));
    }
  };

  // Add a ticket to the draft list (merge quantity if ticket already present)
  const handleAddDraftItem = () => {
    if (!draftTicketForm.ticket_id) return;
    const ticket = tickets.find(t => t.id === Number(draftTicketForm.ticket_id));
    if (!ticket) return;
    const qty = Math.max(1, draftTicketForm.quantity);
    setDraftItems(prev => {
      const existing = prev.find(d => d.ticket_id === ticket.id);
      if (existing) {
        return prev.map(d =>
          d.ticket_id === ticket.id
            ? { ...d, quantity: d.quantity + qty, subtotal: ticket.price * (d.quantity + qty) }
            : d
        );
      }
      return [...prev, {
        ticket_id: ticket.id, name: ticket.name, price: ticket.price,
        ticket_type: ticket.ticket_type, quantity: qty, subtotal: ticket.price * qty,
      }];
    });
    setDraftTicketForm({ ticket_id: '', quantity: 1 });
  };

  const handleRemoveDraftItem = (ticketId: number) =>
    setDraftItems(prev => prev.filter(d => d.ticket_id !== ticketId));

  const handleDraftQtyChange = (ticketId: number, newQty: number) => {
    const qty = Math.max(1, newQty);
    setDraftItems(prev => prev.map(d =>
      d.ticket_id === ticketId ? { ...d, quantity: qty, subtotal: d.price * qty } : d
    ));
  };

  // Create order + optional items
  const handleCreateOrder = async () => {
    try {
      const payload: any = { payment_method: createForm.payment_method };
      if (createForm.table_id) payload.table_id = Number(createForm.table_id);
      const res = await apiClient.post('/orders', payload);
      const newOrderId: number = res.data?.ID || res.data?.id;
      // Post draft items sequentially
      if (newOrderId && draftItems.length > 0) {
        for (const item of draftItems) {
          await apiClient.post(`/orders/${newOrderId}/items`, {
            ticket_id: item.ticket_id,
            quantity: item.quantity,
          });
        }
      }
      setShowCreateModal(false);
      setDraftItems([]);
      setDraftTicketForm({ ticket_id: '', quantity: 1 });
      fetchOrders();
    } catch (e) {
      console.error('Failed to create order', e);
      alert('Error creating order');
    }
  };

  // Delete
  const handleDeleteOrder = async (order: Order) => {
    if (order.status === 'Completed') return; // UI guard matches backend
    if (!window.confirm(`Delete order #${order.id}?`)) return;
    try {
      await apiClient.delete(`/orders/${order.id}`);
      fetchOrders();
    } catch (e: any) {
      const msg = e?.response?.data?.error || 'Error deleting order';
      alert(msg);
    }
  };

  // Open view modal
  const openView = async (order: Order) => {
    try {
      const res = await apiClient.get(`/orders/${order.id}`);
      setViewOrder(normalize(res.data));
    } catch (e) { setViewOrder(order); }
  };

  // Open edit modal
  const openEdit = async (order: Order) => {
    try {
      const res = await apiClient.get(`/orders/${order.id}`);
      setEditOrder(normalize(res.data));
    } catch (e) { setEditOrder(order); }
    setAddTicketForm({ ticket_id: '', quantity: 1 });
    fetchTickets();
  };

  // Add item inside edit modal
  const handleAddItem = async () => {
    if (!editOrder || !addTicketForm.ticket_id) return;
    try {
      await apiClient.post(`/orders/${editOrder.id}/items`, {
        ticket_id: Number(addTicketForm.ticket_id),
        quantity: addTicketForm.quantity,
      });
      const res = await apiClient.get(`/orders/${editOrder.id}`);
      setEditOrder(normalize(res.data));
      setAddTicketForm({ ticket_id: '', quantity: 1 });
      fetchOrders();
    } catch (e) { alert('Error adding item'); }
  };

  // Update item quantity inside edit modal
  const handleUpdateItemQty = async (itemId: number, newQty: number) => {
    if (!editOrder) return;
    const qty = Math.max(1, newQty);
    try {
      await apiClient.put(`/orders/${editOrder.id}/items/${itemId}`, { quantity: qty });
      const res = await apiClient.get(`/orders/${editOrder.id}`);
      setEditOrder(normalize(res.data));
      fetchOrders();
    } catch (e) { alert('Error updating item quantity'); }
  };

  // Remove item inside edit modal
  const handleRemoveItem = async (itemId: number) => {
    if (!editOrder) return;
    try {
      await apiClient.delete(`/orders/${editOrder.id}/items/${itemId}`);
      const res = await apiClient.get(`/orders/${editOrder.id}`);
      setEditOrder(normalize(res.data));
      fetchOrders();
    } catch (e) { alert('Error removing item'); }
  };

  // Checkout
  const openCheckout = (order: Order) => {
    setCheckoutOrder(order);
    setPayMethod(order.payment_method || 'cash');
  };

  const handlePay = async () => {
    if (!checkoutOrder) return;
    try {
      await apiClient.post(`/orders/${checkoutOrder.id}/pay`, { payment_method: payMethod });
      setCheckoutOrder(null);
      fetchOrders();
    } catch (e) { alert('Payment failed'); }
  };

  /* ─── Shared styles ─────────────────────────────────────────── */
  const inputCls = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none';

  /* ─── JSX ───────────────────────────────────────────────────── */
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">

      {/* ── Header ── */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-emerald-100 text-emerald-600 rounded-xl">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Payment Management</h1>
            <p className="text-slate-500 font-medium">All orders — sell tickets &amp; manage payments</p>
          </div>
        </div>
        <button
          id="btn-create-order"
          onClick={() => {
            fetchAvailableTables();
            setCreateForm({ table_id: '', payment_method: 'cash' });
            setDraftItems([]);
            setDraftTicketForm({ ticket_id: '', quantity: 1 });
            setShowCreateModal(true);
          }}
          className="flex items-center px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-all shadow-md"
        >
          <PlusCircle className="w-5 h-5 mr-2" />
          New Order
        </button>
      </div>

      {/* ── Orders Table ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <th className="px-5 py-4">Order ID</th>
              <th className="px-5 py-4">Date</th>
              <th className="px-5 py-4">Table</th>
              <th className="px-5 py-4 text-center">Items</th>
              <th className="px-5 py-4 text-right">Total</th>
              <th className="px-5 py-4 text-center">Status</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map(order => {
              const isCompleted = order.status === 'Completed';
              return (
                <tr
                  key={order.id}
                  className={`transition-colors hover:bg-slate-50/60 ${isCompleted ? 'opacity-60' : ''}`}
                >
                  {/* ID */}
                  <td className="px-5 py-3 font-mono font-bold text-slate-400">#{order.id}</td>

                  {/* Date */}
                  <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                    {new Date(order.order_date).toLocaleString('vi-VN', {
                      day: '2-digit', month: '2-digit', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </td>

                  {/* Inline table dropdown */}
                  <td className="px-5 py-3">
                    <select
                      value={order.table_id ?? ''}
                      disabled={isCompleted || !!savingTable[order.id]}
                      onChange={e => handleTableChange(order.id, e.target.value)}
                      className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-700 focus:ring-2 focus:ring-emerald-400 outline-none disabled:opacity-50 disabled:cursor-not-allowed bg-white"
                    >
                      <option value="">— No table —</option>
                      {/* Show currently assigned table even if not in available list */}
                      {order.table_id && !availableTables.find(t => t.id === order.table_id) && (
                        <option value={order.table_id}>Table #{order.table_id} (current)</option>
                      )}
                      {availableTables.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name} · {t.seats}p · F{t.floor}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Total ticket quantity */}
                  <td className="px-5 py-3 text-center font-bold text-slate-700">
                    {(order.items || []).reduce((sum, item) => sum + item.quantity, 0)}
                  </td>

                  {/* Total */}
                  <td className="px-5 py-3 text-right font-bold text-slate-800 whitespace-nowrap">
                    {fmtVND(order.total_amount)}
                  </td>

                  {/* Status badge */}
                  <td className="px-5 py-3 text-center">
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full uppercase tracking-widest ${statusBadge(order.status)}`}>
                      {order.status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {/* View */}
                      <button
                        onClick={() => openView(order)}
                        title="View detail"
                        className="p-1.5 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Edit — only Pending */}
                      {!isCompleted && (
                        <button
                          onClick={() => openEdit(order)}
                          title="Edit order"
                          className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}

                      {/* Checkout — only Pending */}
                      {!isCompleted && (
                        <button
                          onClick={() => openCheckout(order)}
                          title="Checkout"
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}

                      {/* Delete — only Pending */}
                      {!isCompleted && user?.role !== 'COUNTER' && (
                        <button
                          onClick={() => handleDeleteOrder(order)}
                          title="Delete order"
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-14 text-center text-slate-400 font-medium">
                  No orders yet. Create the first one!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ══════════════════════════════════════════════════════════
          ── Create Order Modal ──
      ══════════════════════════════════════════════════════════ */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-black text-slate-800">New Order</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-2 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            {/* ── Order settings ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Assign Table <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <select
                  id="order-table"
                  value={createForm.table_id}
                  onChange={e => setCreateForm({ ...createForm, table_id: e.target.value })}
                  className={inputCls}
                >
                  <option value="">— Takeout (no table) —</option>
                  {availableTables.map(t => (
                    <option key={t.id} value={t.id}>Table {t.name} · {t.seats} seats · Floor {t.floor}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Payment Method</label>
                <select
                  id="order-pay-method"
                  value={createForm.payment_method}
                  onChange={e => setCreateForm({ ...createForm, payment_method: e.target.value })}
                  className={inputCls}
                >
                  {payOptions.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>
            </div>

            {/* ── Ticket picker ── */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-sm font-bold text-slate-700">Add Tickets <span className="text-slate-400 font-normal">(optional)</span></p>
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-slate-500 mb-1">Ticket Type</label>
                  <select
                    id="create-ticket-select"
                    value={draftTicketForm.ticket_id}
                    onChange={e => setDraftTicketForm({ ...draftTicketForm, ticket_id: e.target.value })}
                    className={inputCls}
                  >
                    <option value="">— Select ticket —</option>
                    {tickets.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name} · {fmtVND(t.price)} · {t.ticket_type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-24">
                  <label className="block text-xs font-bold text-slate-500 mb-1">Qty</label>
                  <input
                    id="create-ticket-qty"
                    type="number"
                    min="1"
                    value={draftTicketForm.quantity}
                    onChange={e => setDraftTicketForm({ ...draftTicketForm, quantity: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
                <button
                  id="btn-draft-add"
                  onClick={handleAddDraftItem}
                  className="px-4 py-2 bg-emerald-500 text-white font-bold rounded-lg hover:bg-emerald-600 text-sm transition-colors whitespace-nowrap"
                >
                  Add
                </button>
              </div>

              {/* Draft items preview table */}
              {draftItems.length > 0 && (
                <div className="border border-slate-100 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-2 text-left">Ticket Name</th>
                        <th className="px-4 py-2 text-left">Category</th>
                        <th className="px-4 py-2 text-right">Price</th>
                        <th className="px-4 py-2 text-center">Qty</th>
                        <th className="px-4 py-2 text-right">Subtotal</th>
                        <th className="px-4 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {draftItems.map(d => (
                        <tr key={d.ticket_id}>
                          <td className="px-4 py-2 font-medium text-slate-800">{d.name}</td>
                          <td className="px-4 py-2 text-slate-500 capitalize">{d.ticket_type}</td>
                          <td className="px-4 py-2 text-right text-slate-600">{fmtVND(d.price)}</td>
                          <td className="px-4 py-2 text-center">
                            <input
                              type="number"
                              min="1"
                              value={d.quantity}
                              onChange={e => handleDraftQtyChange(d.ticket_id, Number(e.target.value))}
                              className="w-16 border border-slate-200 rounded-lg px-2 py-1 text-sm text-center font-bold text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none"
                            />
                          </td>
                          <td className="px-4 py-2 text-right font-bold text-emerald-700">{fmtVND(d.subtotal)}</td>
                          <td className="px-4 py-2 text-right">
                            <button
                              onClick={() => handleRemoveDraftItem(d.ticket_id)}
                              className="text-rose-400 hover:text-rose-600 font-bold text-lg leading-none"
                              title="Remove"
                            >
                              ×
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="flex justify-end px-4 py-2 bg-slate-50 border-t border-slate-100">
                    <span className="text-sm font-black text-slate-800">
                      Total: {fmtVND(draftItems.reduce((s, d) => s + d.subtotal, 0))}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreateModal(false)} className="px-5 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 text-sm">Cancel</button>
              <button id="btn-confirm-create-order" onClick={handleCreateOrder} className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 text-sm">Create Order</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          ── View (read-only) Modal ──
      ══════════════════════════════════════════════════════════ */}
      {viewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-black text-slate-800">Order #{viewOrder.id} — Detail</h2>
              <button onClick={() => setViewOrder(null)} className="p-2 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="text-slate-500">Table: <strong>{viewOrder.table_id ? `#${viewOrder.table_id}` : 'Takeout'}</strong></span>
              <span className="text-slate-500">Status: <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${statusBadge(viewOrder.status)}`}>{viewOrder.status}</span></span>
              <span className="text-slate-500">Payment: <strong className="capitalize">{viewOrder.payment_method.replace('_', ' ')}</strong></span>
              <span className="ml-auto text-lg font-black text-emerald-600">{fmtVND(viewOrder.total_amount)}</span>
            </div>
            <div className="border border-slate-100 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left">Ticket</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(viewOrder.items || []).map(item => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium text-slate-800">{item.ticket?.name || `Ticket #${item.ticket_id}`}</td>
                      <td className="px-4 py-3 text-center text-slate-600">{item.quantity}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-700">{fmtVND(item.subtotal)}</td>
                    </tr>
                  ))}
                  {(viewOrder.items || []).length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-slate-400">No items</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end pt-2">
              <button onClick={() => setViewOrder(null)} className="px-5 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 text-sm">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          ── Edit Modal (add / remove items) ──
      ══════════════════════════════════════════════════════════ */}
      {editOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-black text-slate-800">Edit Order #{editOrder.id}</h2>
              <button onClick={() => setEditOrder(null)} className="p-2 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex gap-4 text-sm">
              <span className="text-slate-500">Table: <strong>{editOrder.table_id ? `#${editOrder.table_id}` : 'Takeout'}</strong></span>
              <span className="ml-auto text-lg font-black text-emerald-600">{fmtVND(editOrder.total_amount)}</span>
            </div>

            {/* Items */}
            <div className="border border-slate-100 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left">Ticket</th>
                    <th className="px-4 py-3 text-left">Category</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(editOrder.items || []).map(item => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium text-slate-800">{item.ticket?.name || `Ticket #${item.ticket_id}`}</td>
                      <td className="px-4 py-3 text-slate-500 capitalize">{item.ticket?.ticket_type || '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={e => handleUpdateItemQty(item.id, Number(e.target.value))}
                          className="w-16 border border-slate-200 rounded-lg px-2 py-1 text-sm text-center font-bold text-slate-700 focus:ring-2 focus:ring-emerald-500 outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-700">{fmtVND(item.subtotal)}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => handleRemoveItem(item.id)} className="text-rose-500 hover:text-rose-700">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(editOrder.items || []).length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">No items yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Add item row */}
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-600 mb-1">Add Ticket Type</label>
                <select
                  id="add-ticket-select"
                  value={addTicketForm.ticket_id}
                  onChange={e => setAddTicketForm({ ...addTicketForm, ticket_id: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="">— Select ticket —</option>
                  {tickets.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} · {fmtVND(t.price)} · {t.ticket_type}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-24">
                <label className="block text-xs font-bold text-slate-600 mb-1">Qty</label>
                <input
                  id="add-ticket-qty"
                  type="number"
                  min="1"
                  value={addTicketForm.quantity}
                  onChange={e => setAddTicketForm({ ...addTicketForm, quantity: Number(e.target.value) })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <button
                id="btn-add-item"
                onClick={handleAddItem}
                className="px-4 py-2 bg-emerald-500 text-white font-bold rounded-lg hover:bg-emerald-600 text-sm transition-colors"
              >
                Add
              </button>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setEditOrder(null)} className="px-5 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 text-sm">Close</button>
              <button
                id="btn-checkout-from-edit"
                onClick={() => { setEditOrder(null); openCheckout(editOrder); }}
                className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 text-sm flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          ── Checkout / Pay Modal ──
      ══════════════════════════════════════════════════════════ */}
      {checkoutOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 space-y-5">
            <h2 className="text-xl font-black text-slate-800">Complete Payment</h2>
            <p className="text-slate-600 text-sm">
              Order <strong>#{checkoutOrder.id}</strong> · Total:{' '}
              <strong className="text-emerald-600">{fmtVND(checkoutOrder.total_amount)}</strong>
            </p>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                {payOptions.map(p => (
                  <button
                    key={p.value}
                    onClick={() => setPayMethod(p.value)}
                    className={`flex flex-col items-center gap-1 py-3 rounded-xl border-2 text-xs font-bold transition-all
                      ${payMethod === p.value
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}
                  >
                    {p.icon}
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setCheckoutOrder(null)} className="px-5 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 text-sm">Cancel</button>
              <button
                id="btn-confirm-pay"
                onClick={handlePay}
                className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 text-sm flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
