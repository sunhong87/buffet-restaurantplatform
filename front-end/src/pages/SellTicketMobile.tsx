import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient';

interface Ticket {
  id: number;
  name: string;
  price: number;
  ticket_type: string;
  status: string;
}

interface Table {
  id: number;
  name: string;
}

interface DraftItem {
  ticket_id: number;
  name: string;
  price: number;
  ticket_type: string;
  quantity: number;
}

const PAYMENT_METHODS = ['Cash', 'Credit Card', 'QR Code'];

function formatVND(amount: number): string {
  return amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
}

export function SellTicketMobile() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [draft, setDraft] = useState<DraftItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    apiClient.get<Ticket[]>('/tickets').then((res) => {
      setTickets(res.data.filter((t) => t.status === 'Active'));
    });
    apiClient.get<Table[]>('/tables/available').then((res) => {
      setTables(res.data);
    });
  }, []);

  function addToDraft(ticket: Ticket) {
    setDraft((prev) => {
      const existing = prev.find((d) => d.ticket_id === ticket.id);
      if (existing) {
        return prev.map((d) =>
          d.ticket_id === ticket.id ? { ...d, quantity: d.quantity + 1 } : d
        );
      }
      return [
        ...prev,
        {
          ticket_id: ticket.id,
          name: ticket.name,
          price: ticket.price,
          ticket_type: ticket.ticket_type,
          quantity: 1,
        },
      ];
    });
  }

  function changeQty(ticketId: number, delta: number) {
    setDraft((prev) =>
      prev
        .map((d) => (d.ticket_id === ticketId ? { ...d, quantity: d.quantity + delta } : d))
        .filter((d) => d.quantity > 0)
    );
  }

  function removeFromDraft(ticketId: number) {
    setDraft((prev) => prev.filter((d) => d.ticket_id !== ticketId));
  }

  const total = draft.reduce((sum, d) => sum + d.price * d.quantity, 0);

  async function handleCheckout() {
    if (draft.length === 0) return;
    setLoading(true);
    try {
      const orderPayload: Record<string, unknown> = { payment_method: paymentMethod };
      if (selectedTableId) orderPayload.table_id = Number(selectedTableId);

      const orderRes = await apiClient.post<{ id: number }>('/orders', orderPayload);
      const orderId = orderRes.data.id;

      await Promise.all(
        draft.map((item) =>
          apiClient.post(`/orders/${orderId}/items`, {
            ticket_id: item.ticket_id,
            quantity: item.quantity,
          })
        )
      );

      await apiClient.post(`/orders/${orderId}/pay`, { payment_method: paymentMethod });

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setDraft([]);
        setSelectedTableId('');
        setPaymentMethod('Cash');
      }, 1500);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-green-500 flex flex-col items-center justify-center text-white">
        <p className="text-4xl font-bold mb-2">Payment complete!</p>
        <p className="text-lg opacity-80">Resetting…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col pb-28">
      {/* Header */}
      <header className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
        <button
          onClick={() => navigate('/staff')}
          className="text-slate-500 text-xl font-bold leading-none"
          aria-label="Back"
        >
          ←
        </button>
        <h1 className="text-xl font-bold text-slate-800">Sell Tickets</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-4 flex flex-col gap-5">
        {/* Table selector */}
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <label className="block text-sm font-semibold text-slate-600 mb-2">
            Assign Table (optional)
          </label>
          <select
            value={selectedTableId}
            onChange={(e) => setSelectedTableId(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-700 text-sm"
          >
            <option value="">— No table —</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {/* Ticket grid */}
        <div>
          <p className="text-sm font-semibold text-slate-500 mb-2 px-1">Select Tickets</p>
          <div className="grid grid-cols-2 gap-3">
            {tickets.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => addToDraft(ticket)}
                className="bg-white rounded-xl shadow-sm p-4 text-left hover:bg-amber-50 active:bg-amber-100 transition-colors"
              >
                <p className="font-bold text-slate-800 text-base leading-snug">{ticket.name}</p>
                <p className="text-amber-600 font-semibold text-sm mt-1">{formatVND(ticket.price)}</p>
                <span className="inline-block mt-1 bg-slate-100 text-slate-500 text-xs px-2 py-0.5 rounded-full">
                  {ticket.ticket_type}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Draft order list */}
        {draft.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-4">
            <p className="text-sm font-semibold text-slate-600 mb-3">Order</p>
            <div className="flex flex-col gap-3">
              {draft.map((item) => (
                <div key={item.ticket_id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 text-sm truncate">{item.name}</p>
                    <p className="text-xs text-slate-400">{item.ticket_type} · {formatVND(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => changeQty(item.ticket_id, -1)}
                      className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-semibold text-slate-800">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => changeQty(item.ticket_id, 1)}
                      className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-slate-700 w-24 text-right">
                    {formatVND(item.price * item.quantity)}
                  </p>
                  <button
                    onClick={() => removeFromDraft(item.ticket_id)}
                    className="text-slate-300 hover:text-red-400 text-lg leading-none"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3 flex justify-between items-center">
              <span className="font-semibold text-slate-600">Total</span>
              <span className="text-xl font-bold text-slate-800">{formatVND(total)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Sticky checkout bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-3 flex gap-3 items-center">
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700"
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <button
          onClick={handleCheckout}
          disabled={draft.length === 0 || loading}
          className="flex-1 bg-green-500 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-3 rounded-xl text-base transition-colors hover:bg-green-600 active:bg-green-700"
        >
          {loading ? 'Processing…' : 'Checkout'}
        </button>
      </div>
    </div>
  );
}
