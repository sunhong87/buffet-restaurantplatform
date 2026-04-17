import { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import type { Station } from '../components/StationCard';

export function MobileFoodStationList() {
  const [stations, setStations] = useState<Station[]>([]);
  const [expandedStationId, setExpandedStationId] = useState<number | null>(null);
  const [stationDishes, setStationDishes] = useState<Record<number, any[]>>({});
  const { user } = useAuth();
  const canEdit = user?.role === 'MANAGER' || user?.role === 'CHIEF';

  useEffect(() => {
    fetchStations();
  }, []);

  const fetchStations = async () => {
    try {
      const res = await apiClient.get('/stations');
      if (res.data) {
        setStations(res.data.map((s: any) => ({
          id: s.id || s.ID,
          name: s.name,
          location: s.location,
          status: s.status,
          dishCount: s.dishCount || 0
        })));
      }
    } catch (err) {
      console.error('Failed to fetch stations', err);
    }
  };

  const handleMarkEmpty = async (id: number) => {
    try {
      await apiClient.put(`/stations/${id}`, { status: 'Empty' });
      setStations(prev => prev.map(s => s.id === id ? { ...s, status: 'Empty' } : s));
    } catch (err) {
      console.error('Failed to mark empty', err);
      alert('Error updating status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Empty': return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Closed': return 'bg-slate-100 text-slate-800 border-slate-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const handleToggleExpand = async (stationId: number) => {
    if (expandedStationId === stationId) {
      setExpandedStationId(null);
      return;
    }
    
    setExpandedStationId(stationId);
    
    if (!stationDishes[stationId]) {
      try {
        const res = await apiClient.get(`/stations/${stationId}/dishes`);
        setStationDishes(prev => ({ ...prev, [stationId]: res.data || [] }));
      } catch (err) {
        console.error('Failed to fetch dishes for station', err);
      }
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      {stations.map(station => (
        <div key={station.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div 
            className="p-4 cursor-pointer active:bg-slate-50 transition-colors"
            onClick={() => handleToggleExpand(station.id)}
          >
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-lg font-bold text-slate-800">{station.name}</h3>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getStatusColor(station.status)}`}>
                {station.status}
              </span>
            </div>
            
            <p className="text-xs font-medium text-slate-500 mb-3 flex items-center">
              <svg className="w-3.5 h-3.5 mr-1.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {station.location || 'N/A'}
            </p>
            
            <div className="flex justify-between items-center pt-3 border-t border-slate-50">
              <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                {station.dishCount || 0} Dishes
              </span>
              
              <div className="flex gap-2">
                {canEdit && station.status === 'Active' && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleMarkEmpty(station.id); }}
                    className="px-3 py-1.5 bg-rose-50 text-rose-600 active:bg-rose-100 text-xs font-bold rounded-lg transition-colors border border-rose-100/50"
                  >
                    Mark Empty
                  </button>
                )}
              </div>
            </div>
          </div>

          {expandedStationId === station.id && (
            <div className="bg-slate-50 border-t border-slate-100 p-4 animate-in slide-in-from-top-2">
               <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Dishes List</h4>
               {!stationDishes[station.id] ? (
                 <div className="text-xs text-slate-400 font-medium py-2">Loading dishes...</div>
               ) : stationDishes[station.id].length === 0 ? (
                 <div className="text-xs text-slate-400 font-medium italic py-2">No dishes assigned to this station.</div>
               ) : (
                 <ul className="space-y-2">
                   {stationDishes[station.id].map((dish: any) => {
                     const dishId = dish.id || dish.ID;
                     return (
                       <li key={dishId} className="bg-white p-2.5 rounded-lg border border-slate-100 shadow-sm flex justify-between items-center">
                         <span className="text-sm font-bold text-slate-700">{dish.name}</span>
                         <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full">{dish.category}</span>
                       </li>
                     );
                   })}
                 </ul>
               )}
            </div>
          )}
        </div>
      ))}
      {stations.length === 0 && (
        <div className="text-center py-12 text-slate-400 font-medium">
          No food stations found.
        </div>
      )}
    </div>
  );
}
