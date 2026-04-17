import React, { useEffect, useState } from 'react';
import apiClient from '../services/apiClient';
import { UtensilsCrossed, PlusCircle, Pencil, Trash2, Filter } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface Menu {
  id: number;
  name: string;
  category: string;
  available_shift?: string;
  available_days?: string;
}

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const MenuManagement: React.FC = () => {
  const { user } = useAuth();
  const canEdit = user?.role === 'MANAGER' || user?.role === 'CHIEF';

  const [menus, setMenus] = useState<Menu[]>([]);
  const [isEditing, setIsEditing] = useState<Menu | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({ 
    name: '', 
    category: '', 
    available_shift: 'AllDay',
    available_days: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun'
  });
  
  const [shiftFilter, setShiftFilter] = useState('');
  const [dayFilter, setDayFilter] = useState('');

  useEffect(() => {
    fetchMenus();
  }, [shiftFilter, dayFilter]);

  const fetchMenus = async () => {
    try {
      const res = await apiClient.get('/menus', {
        params: { 
          shift: shiftFilter || undefined, 
          day: dayFilter || undefined 
        }
      });
      // Assume array comes from data. If it returns standard ID struct, map it
      if (res.data) {
        setMenus(res.data.map((m: any) => ({
          id: m.ID || m.id,
          name: m.name,
          category: m.category,
          available_shift: m.available_shift || 'AllDay',
          available_days: m.available_days || 'Mon,Tue,Wed,Thu,Fri,Sat,Sun'
        })));
      }
    } catch (error) {
      console.error('Failed to fetch menus', error);
      setMenus([
        { id: 1, name: 'Hàu nướng phô mai', category: 'Hải sản' },
        { id: 2, name: 'Sườn nướng BBQ', category: 'Thịt' }
      ]);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this menu?')) return;
    try {
      await apiClient.delete(`/menus/${id}`);
      setMenus(menus.filter(m => m.id !== id));
    } catch (error) {
      console.error('Failed to delete menu', error);
      alert('Error deleting menu');
    }
  };

  const handleSave = async () => {
    try {
      if (isEditing) {
        // Update
        await apiClient.put(`/menus/${isEditing.id}`, formData);
      } else {
        // Add
        await apiClient.post('/menus', formData);
      }
      setIsEditing(null);
      setIsAdding(false);
      setFormData({ name: '', category: '', available_shift: 'AllDay', available_days: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun' });
      fetchMenus();
    } catch (error) {
      console.error('Failed to save menu', error);
      alert('Error saving menu');
    }
  };

  const openEdit = (menu: Menu) => {
    setIsEditing(menu);
    setFormData({ 
      name: menu.name, 
      category: menu.category,
      available_shift: menu.available_shift || 'AllDay',
      available_days: menu.available_days || 'Mon,Tue,Wed,Thu,Fri,Sat,Sun'
    });
    setIsAdding(false);
  };

  const openAdd = () => {
    setIsAdding(true);
    setIsEditing(null);
    setFormData({ name: '', category: 'Thịt', available_shift: 'AllDay', available_days: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun' }); // Default category
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-rose-100 text-rose-600 rounded-xl">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Menu Management</h1>
            <p className="text-slate-500 font-medium">Add, update, or remove buffet dishes</p>
          </div>
        </div>
        {canEdit && (
          <button 
            onClick={openAdd}
            className="flex items-center px-4 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-all shadow-md"
          >
            <PlusCircle className="w-5 h-5 mr-2" />
            Add Item
          </button>
        )}
      </div>

      <div className="flex gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-6 items-center">
        <Filter className="w-5 h-5 text-slate-400 ml-2" />
        <span className="font-bold text-sm text-slate-600 mr-2">Filters:</span>
        <select 
          value={shiftFilter}
          onChange={(e) => setShiftFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-rose-500 outline-none"
        >
          <option value="">All Shifts</option>
          <option value="AllDay">AllDay</option>
          <option value="Lunch">Lunch</option>
          <option value="Dinner">Dinner</option>
        </select>
        <select 
          value={dayFilter}
          onChange={(e) => setDayFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-rose-500 outline-none"
        >
          <option value="">All Days</option>
          {ALL_DAYS.map(day => (
            <option key={day} value={day}>{day}</option>
          ))}
        </select>
      </div>

      {(isAdding || isEditing) && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-700 mb-1">Dish Name</label>
            <input 
              type="text" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-rose-500 outline-none"
              placeholder="e.g. Lobster Thermidor"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-700 mb-1">Category</label>
            <select 
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-rose-500 outline-none"
            >
              <option value="Hải sản">Hải sản</option>
              <option value="Thịt">Thịt</option>
              <option value="Rau củ">Rau củ</option>
              <option value="Tráng miệng">Tráng miệng</option>
              <option value="Đồ uống">Đồ uống</option>
            </select>
          </div>
          
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-700 mb-1">Shift</label>
            <select 
              value={formData.available_shift}
              onChange={(e) => setFormData({...formData, available_shift: e.target.value})}
              className="w-full border border-slate-200 rounded-lg px-4 py-2 focus:ring-2 focus:ring-rose-500 outline-none"
            >
              <option value="AllDay">AllDay</option>
              <option value="Lunch">Lunch</option>
              <option value="Dinner">Dinner</option>
            </select>
          </div>

          <div className="flex-[2_2_0%]">
            <label className="block text-sm font-bold text-slate-700 mb-1">Available Days</label>
            <div className="flex gap-2 mt-2 flex-wrap">
              {ALL_DAYS.map(day => {
                const daysArr = formData.available_days ? formData.available_days.split(',') : [];
                const isActive = daysArr.includes(day);
                return (
                  <button
                    key={day}
                    onClick={() => {
                      let newDays = [...daysArr];
                      if (isActive) newDays = newDays.filter(d => d !== day);
                      else newDays.push(day);
                      setFormData({...formData, available_days: newDays.join(',')});
                    }}
                    className={`px-3 py-1 text-xs font-bold rounded-full border transition-colors ${
                      isActive 
                        ? 'bg-indigo-100 text-indigo-700 border-indigo-200' 
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex gap-2">
            <button 
              onClick={handleSave}
              className="px-6 py-2 bg-emerald-500 text-white font-bold rounded-lg hover:bg-emerald-600 transition-all shadow-md"
            >
              Save
            </button>
            <button 
              onClick={() => { setIsAdding(false); setIsEditing(null); }}
              className="px-6 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 transition-all shadow-md"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-sm font-bold text-slate-500 uppercase tracking-wider">
              <th className="px-6 py-4 w-20">ID</th>
              <th className="px-6 py-4">Dish Name</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Availability</th>
              {canEdit && <th className="px-6 py-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {menus.map((m) => {
              const days = m.available_days ? m.available_days.split(',') : [];
              const dayStr = days.length === 7 ? 'Everyday' : days.length === 0 ? 'None' : days.join(', ');
              
              return (
              <tr key={m.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-500">#{m.id}</td>
                <td className="px-6 py-4 font-bold text-slate-800">{m.name}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full border border-indigo-100 uppercase tracking-widest">{m.category}</span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-slate-700">{m.available_shift || 'AllDay'}</span>
                    <span className="text-xs text-slate-500">{dayStr}</span>
                  </div>
                </td>
                {canEdit && (
                <td className="px-6 py-4 text-right space-x-3">
                  <button 
                    onClick={() => openEdit(m)}
                    className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors inline-flex items-center"
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDelete(m.id)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors inline-flex items-center"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
                )}
              </tr>
            )})}
            {menus.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-slate-500 font-medium">No dishes found. Add some!</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
