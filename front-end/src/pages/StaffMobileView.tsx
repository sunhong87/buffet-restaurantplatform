import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { MobileTaskItem } from '../components/MobileTaskItem';
import { MobileTableList } from './MobileTableList';
import { MobileFoodStationList } from './MobileFoodStationList';
import { useRealtimeSocket } from '../hooks/useRealtimeSocket';

interface Task {
  id: number;
  table_id: number | null;
  table: { id: number; name: string } | null;
  task_type: 'Clean_Table' | 'Refill_Food';
  status: 'Pending' | 'Done';
  notes: string;
  created_at: string;
}

type Tab = 'tasks' | 'tables' | 'stations';

export function StaffMobileView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const { user, logout } = useAuth();
  
  const availableTabs = user?.role === 'CHIEF' 
    ? (['stations'] as Tab[]) 
    : (['tasks', 'tables', 'stations'] as Tab[]);

  const [activeTab, setActiveTab] = useState<Tab>(user?.role === 'CHIEF' ? 'stations' : 'tasks');
  
  const lastEvent = useRealtimeSocket();
  const navigate = useNavigate();

  async function fetchPendingTasks() {
    const res = await apiClient.get<Task[]>('/tasks/pending');
    setTasks(res.data);
  }

  useEffect(() => {
    fetchPendingTasks();
  }, []);

  useEffect(() => {
    if (lastEvent?.status === 'Needs_Cleaning') {
      fetchPendingTasks();
    }
  }, [lastEvent]);

  async function handleDone(task: Task) {
    await apiClient.put(`/tasks/${task.id}/status`, { status: 'Done' });
    if (task.table_id) {
      await apiClient.put(`/tables/${task.table_id}/status`, { status: 'Available' });
    }
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm px-4 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Staff View</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400">
            {tasks.length > 0 && (
              <span className="bg-amber-400 text-white text-xs font-bold px-2 py-0.5 rounded-full mr-1">
                {tasks.length}
              </span>
            )}
            tasks pending
          </span>
          <button onClick={logout} className="text-sm font-semibold text-red-500 bg-red-50 px-2 py-1 rounded">Logout</button>
        </div>
      </header>

      {/* Tab bar */}
      <div className="flex bg-white border-b border-slate-200">
        {availableTabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-3 text-sm font-semibold capitalize transition-colors ${
              activeTab === tab
                ? 'text-amber-600 border-b-2 border-amber-500'
                : 'text-slate-500'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'tasks' && (
          <>
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-slate-400">
                <p className="text-xl font-medium">No pending tasks.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 p-4">
                {tasks.map((task) => (
                  <MobileTaskItem key={task.id} task={task} onDone={handleDone} />
                ))}
              </div>
            )}
          </>
        )}
        {activeTab === 'tables' && <MobileTableList lastEvent={lastEvent} />}
        {activeTab === 'stations' && <MobileFoodStationList />}
      </div>

      {/* Floating action button → sell tickets */}
      <button
        onClick={() => navigate('/staff/sell')}
        className="fixed bottom-6 right-6 bg-green-500 text-white rounded-full w-16 h-16 flex items-center justify-center text-3xl shadow-lg hover:bg-green-600 active:bg-green-700 transition-colors"
        title="Sell Tickets"
      >
        $
      </button>
    </div>
  );
}
