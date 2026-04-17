import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { StationCard, type Station } from '../components/StationCard';
import { Layers, PlusCircle, X, Trash2 } from 'lucide-react';

interface Menu {
  id: number;
  name: string;
  category: string;
}

export const FoodStationManagement: React.FC = () => {
  const { user } = useAuth();
  const canEdit = user?.role === 'MANAGER' || user?.role === 'CHIEF';

  const [stations, setStations] = useState<Station[]>([]);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [stationDishes, setStationDishes] = useState<Menu[]>([]);
  const [allMenus, setAllMenus] = useState<Menu[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', location: '', status: 'Active' });
  const [selectedDishToAdd, setSelectedDishToAdd] = useState<number | ''>('');

  useEffect(() => {
    fetchStations();
    fetchAllMenus();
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
      // Fallback UI data
      setStations([
        { id: 1, name: 'Quầy Hải sản', location: 'Khu A', status: 'Active', dishCount: 3 },
        { id: 2, name: 'Quầy Thịt nướng', location: 'Khu B', status: 'Empty', dishCount: 5 }
      ]);
    }
  };

  const fetchAllMenus = async () => {
    try {
      const res = await apiClient.get('/menus');
      if (res.data) {
        setAllMenus(res.data.map((m: any) => ({
          id: m.id || m.ID,
          name: m.name,
          category: m.category
        })));
      }
    } catch (err) {
      console.error('Failed to fetch menus', err);
      setAllMenus([
        { id: 1, name: 'Hàu nướng phô mai', category: 'Hải sản' },
        { id: 2, name: 'Sườn nướng BBQ', category: 'Thịt' }
      ]);
    }
  };

  const loadStationDetails = async (id: number) => {
    const station = stations.find(s => s.id === id);
    if (station) {
      setSelectedStation(station);
      setFormData({ name: station.name, location: station.location, status: station.status });
      setIsFormOpen(true);
      fetchStationDishes(id);
    }
  };

  const fetchStationDishes = async (id: number) => {
    try {
      const res = await apiClient.get(`/stations/${id}/dishes`);
      if (res.data) {
        setStationDishes(res.data);
      } else {
        setStationDishes([]);
      }
    } catch (err) {
      console.error('Failed to fetch dishes for station', err);
      if (id === 1) setStationDishes([{ id: 1, name: 'Hàu nướng phô mai', category: 'Hải sản' }]);
      else setStationDishes([]);
    }
  };

  const handleMarkEmpty = async (id: number) => {
    try {
      await apiClient.put(`/stations/${id}`, { status: 'Empty' });
      // optimistic update
      setStations(prev => prev.map(s => s.id === id ? { ...s, status: 'Empty' } : s));
      if (selectedStation?.id === id) {
        setFormData(prev => ({ ...prev, status: 'Empty' }));
        setSelectedStation(prev => prev ? { ...prev, status: 'Empty' } : null);
      }
    } catch (err) {
      console.error('Failed to mark empty', err);
      alert('Error updating status');
    }
  };

  const handleSaveStation = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      if (selectedStation && selectedStation.id !== 0) {
        await apiClient.put(`/stations/${selectedStation.id}`, formData);
      } else {
        await apiClient.post('/stations', formData);
      }
      setIsFormOpen(false);
      fetchStations();
    } catch (err) {
      console.error('Failed to save station', err);
      alert('Error saving station');
    }
  };

  const handleDeleteStation = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Delete this station?')) return;
    try {
      await apiClient.delete(`/stations/${id}`);
      setIsFormOpen(false);
      fetchStations();
    } catch (err) {
      console.error('Failed to delete station', err);
      alert('Error deleting station');
    }
  };

  const handleAssignDish = async () => {
    if (!selectedDishToAdd || !selectedStation) return;
    try {
      await apiClient.post(`/stations/${selectedStation.id}/dishes`, { menu_id: Number(selectedDishToAdd) });
      setSelectedDishToAdd('');
      fetchStationDishes(selectedStation.id);
      fetchStations(); // to update count
    } catch (err) {
      console.error('Failed to assign dish', err);
      alert('Error assigning dish');
    }
  };

  const handleRemoveDish = async (dishId: number) => {
    if (!selectedStation) return;
    try {
      await apiClient.delete(`/stations/${selectedStation.id}/dishes/${dishId}`);
      fetchStationDishes(selectedStation.id);
      fetchStations(); // to update count
    } catch (err) {
      console.error('Failed to remove dish', err);
      alert('Error removing dish');
    }
  };

  const openCreateForm = () => {
    setFormData({ name: '', location: '', status: 'Active' });
    setSelectedStation({ id: 0, name: '', location: '', status: 'Active' });
    setStationDishes([]);
    setIsFormOpen(true);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500 relative">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-indigo-100 text-indigo-600 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Food Stations</h1>
            <p className="text-slate-500 font-medium">Manage buffet stations and assigned dishes</p>
          </div>
        </div>
        {canEdit && (
          <button 
            onClick={openCreateForm}
            className="flex items-center px-4 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-all shadow-md"
          >
            <PlusCircle className="w-5 h-5 mr-2" />
            Add Station
          </button>
        )}
      </div>

      <div className={`grid gap-6 ${isFormOpen ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'} transition-all duration-300`}>
        {/* Main List */}
        <div className={`space-y-4 ${isFormOpen ? 'lg:col-span-1' : 'col-span-full'}`}>
          <div className={`grid gap-4 ${isFormOpen ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'}`}>
             {stations.map(station => (
              <StationCard 
                key={station.id}
                station={station}
                canEdit={canEdit}
                onMarkEmpty={handleMarkEmpty}
                onClick={loadStationDetails}
              />
            ))}
            {stations.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-500 font-medium bg-white rounded-2xl border border-dashed border-slate-200">
                No stations found. {canEdit && "Add some!"}
              </div>
            )}
          </div>
        </div>

        {/* Side Panel */}
        {isFormOpen && selectedStation && (
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden sticky top-8 self-start animate-in slide-in-from-right-8 duration-300 flex flex-col max-h-[80vh]">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-xl font-black text-slate-800">
                {selectedStation.id === 0 ? 'New Station' : 'Station Details'}
              </h2>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Station Info Form */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Basic Info</h3>
                
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Station Name</label>
                  <input 
                    type="text" 
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    readOnly={!canEdit}
                    className={`w-full border border-slate-200 rounded-lg px-4 py-2 outline-none ${canEdit ? 'focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500' : 'bg-slate-50 text-slate-500'}`}
                    placeholder="e.g. Seafood Station"
                  />
                </div>
                
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-bold text-slate-700 mb-1">Location</label>
                    <input 
                      type="text" 
                      value={formData.location}
                      onChange={e => setFormData({...formData, location: e.target.value})}
                      readOnly={!canEdit}
                      className={`w-full border border-slate-200 rounded-lg px-4 py-2 outline-none ${canEdit ? 'focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500' : 'bg-slate-50 text-slate-500'}`}
                      placeholder="e.g. Area A"
                    />
                  </div>
                  
                  <div className="w-32">
                    <label className="block text-sm font-bold text-slate-700 mb-1">Status</label>
                    <select 
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value})}
                      disabled={!canEdit}
                      className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50 disabled:text-slate-500"
                    >
                      <option value="Active">Active</option>
                      <option value="Empty">Empty</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                </div>

                {canEdit && (
                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button"
                      onClick={handleSaveStation}
                      className="flex-1 bg-indigo-600 text-white font-bold py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-200"
                    >
                      Save Info
                    </button>
                    {selectedStation.id !== 0 && (
                      <button 
                        type="button"
                        onClick={(e) => handleDeleteStation(e, selectedStation.id)}
                        className="px-4 bg-rose-50 text-rose-600 font-bold py-2 rounded-lg hover:bg-rose-100 transition-colors border border-rose-100 font-medium"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Assigned Dishes */}
              {selectedStation.id !== 0 && (
                <div className="pt-6 border-t border-slate-100 space-y-4 relative">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    Assigned Dishes
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs">{stationDishes.length}</span>
                  </h3>
                  
                  {canEdit && (
                    <div className="flex gap-2">
                      <select 
                        value={selectedDishToAdd}
                        onChange={e => setSelectedDishToAdd(Number(e.target.value))}
                        className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="">Select dish to add...</option>
                        {allMenus
                          .filter(m => !stationDishes.some(sd => (sd as any).id === (m as any).id || (sd as any).ID === (m as any).id))
                          .map(m => (
                            <option key={(m as any).id || (m as any).ID} value={(m as any).id || (m as any).ID}>
                              {m.name} ({m.category})
                            </option>
                          ))}
                      </select>
                      <button 
                        onClick={handleAssignDish}
                        disabled={!selectedDishToAdd}
                        className="px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  <div className="space-y-2 mt-4 max-h-60 overflow-y-auto pr-1">
                    {stationDishes.map(dish => {
                      const dishId = (dish as any).id || (dish as any).ID;
                      return (
                        <div key={dishId} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100 group hover:border-indigo-100 transition-colors">
                          <div>
                            <p className="font-bold text-slate-800 text-sm">{dish.name}</p>
                            <p className="text-xs text-slate-500 font-medium">{dish.category}</p>
                          </div>
                          {canEdit && (
                            <button 
                              onClick={() => handleRemoveDish(dishId)}
                              className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                              title="Remove dish"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )
                    })}
                    {stationDishes.length === 0 && (
                      <p className="text-sm text-slate-500 text-center py-4 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                        No dishes assigned yet.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
