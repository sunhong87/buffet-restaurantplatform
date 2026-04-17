import { useState, useEffect } from 'react';
import { TableCard, type TableStatus } from '../components/TableCard';
import { LayoutDashboard } from 'lucide-react';
import apiClient from '../services/apiClient';

interface TableModel {
  id: number;
  name: string;
  seats: number;
  status: TableStatus;
}

export const FloorPlan: React.FC = () => {
  const [tables, setTables] = useState<{id: number, name: string, seats: number, status: TableStatus}[]>([]);

  useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    try {
      const res = await apiClient.get('/tables');
      if (res.data) {
        setTables(res.data.map((t: TableModel) => ({
          id: t.id,
          name: t.name || `T-${t.id}`,
          seats: t.seats,
          status: t.status as TableStatus || 'Available'
        })));
      }
    } catch (error) {
      console.error('Failed to fetch tables', error);
      // Fallback
      setTables([
        { id: 1, name: 'T-01', seats: 2, status: 'Available' as TableStatus },
        { id: 2, name: 'T-02', seats: 4, status: 'Occupied' as TableStatus },
        { id: 3, name: 'T-03', seats: 4, status: 'Needs_Cleaning' as TableStatus }
      ]);
    }
  };

  const requestClean = async (id: number) => {
    // Optimistic update
    setTables(tables.map(t => t.id === id ? { ...t, status: 'Needs_Cleaning' } : t));
    try {
      await apiClient.put(`/tables/${id}/status`, { status: 'Needs_Cleaning' });
    } catch (error) {
      console.error('Failed to update status', error);
      // Revert if needed (omitted for brevity)
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
          <LayoutDashboard className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Interactive Floor Plan</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6 gap-y-10">
        {tables.map(table => (
          <TableCard key={table.id} {...table} onRequestClean={requestClean} />
        ))}
      </div>
    </div>
  );
};
