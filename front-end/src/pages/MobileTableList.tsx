import { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import type { TableStatusEvent } from '../hooks/useRealtimeSocket';

interface Table {
  id: number;
  name: string;
  seats: number;
  floor: string;
  status: string;
}

interface MobileTableListProps {
  lastEvent: TableStatusEvent | null;
}

export function MobileTableList({ lastEvent }: MobileTableListProps) {
  const [tables, setTables] = useState<Table[]>([]);

  async function fetchDirtyTables() {
    const res = await apiClient.get<Table[]>('/tables');
    setTables(res.data.filter((t) => t.status === 'Needs_Cleaning'));
  }

  useEffect(() => {
    fetchDirtyTables();
  }, []);

  useEffect(() => {
    if (lastEvent) fetchDirtyTables();
  }, [lastEvent]);

  async function handleMarkClean(table: Table) {
    await apiClient.put(`/tables/${table.id}/status`, { status: 'Available' });
    setTables((prev) => prev.filter((t) => t.id !== table.id));
  }

  if (tables.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <p className="text-xl font-medium">All tables are clean.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {tables.map((table) => (
        <div
          key={table.id}
          className="flex items-center justify-between bg-white rounded-xl shadow-sm px-4 py-4 min-h-20"
        >
          <div>
            <p className="text-lg font-bold text-slate-800">{table.name}</p>
            <p className="text-sm text-slate-400">{table.floor || 'No floor'} · {table.seats} seats</p>
          </div>
          <button
            onClick={() => handleMarkClean(table)}
            className="px-5 py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 active:bg-green-700 transition-colors"
          >
            Mark Clean
          </button>
        </div>
      ))}
    </div>
  );
}
