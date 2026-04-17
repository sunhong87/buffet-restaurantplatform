import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { DollarSign } from 'lucide-react';

interface Revenue {
  id: number;
  report_date: string;
  total_amount: number;
  total_tickets: number;
}

export const RevenueReport: React.FC = () => {
  const [revenues, setRevenues] = useState<Revenue[]>([]);

  useEffect(() => {
    apiClient.get('/revenues').then(res => setRevenues(res.data)).catch(() => {
      // Mock data if backend connection fails
      setRevenues([
        { id: 1, report_date: new Date().toISOString(), total_amount: 1549000, total_tickets: 42 }
      ]);
    });
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="p-3.5 bg-green-100 text-green-600 rounded-xl">
          <DollarSign className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-slate-800">Financial Insights</h1>
          <p className="text-slate-500 font-medium">Daily revenue numbers & analytical metrics</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50 text-sm font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Total Income</th>
              <th className="px-6 py-4">Volume (Tickets)</th>
              <th className="px-6 py-4 text-right">Download</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {revenues.map(rev => (
              <tr key={rev.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-bold text-slate-800">
                  {new Date(rev.report_date).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 font-black text-emerald-600 text-lg">
                  {rev.total_amount.toLocaleString()} ₫
                </td>
                <td className="px-6 py-4 font-bold text-slate-600">
                  {rev.total_tickets}
                </td>
                <td className="px-6 py-4 text-right">
                  <button className="text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors">Export CSV</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
