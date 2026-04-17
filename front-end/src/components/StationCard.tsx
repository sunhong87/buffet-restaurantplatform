import React from 'react';

export interface Station {
  id: number;
  name: string;
  location: string;
  status: 'Active' | 'Empty' | 'Closed';
  dishCount?: number;
}

interface StationCardProps {
  station: Station;
  canEdit: boolean;
  onMarkEmpty: (id: number) => void;
  onClick: (id: number) => void;
}

export const StationCard: React.FC<StationCardProps> = ({ station, canEdit, onMarkEmpty, onClick }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Empty': return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Closed': return 'bg-slate-100 text-slate-800 border-slate-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div 
      className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 border border-slate-100 cursor-pointer overflow-hidden group"
      onClick={() => onClick(station.id)}
    >
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-xl font-black text-slate-800 group-hover:text-indigo-600 transition-colors">{station.name}</h3>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${getStatusColor(station.status)}`}>
            {station.status}
          </span>
        </div>
        <p className="text-sm font-medium text-slate-500 mb-5 flex items-center">
          <svg className="w-4 h-4 mr-1.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {station.location || 'No location set'}
        </p>
        
        <div className="flex justify-between items-center pt-4 border-t border-slate-100">
          <span className="text-sm font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            {station.dishCount || 0} Dishes
          </span>
          <div className="flex items-center">
             {/* "Hết hàng" / Mark Empty button always visible unless already empty or closed */}
            {canEdit && station.status === 'Active' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkEmpty(station.id);
                }}
                className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 text-sm font-bold rounded-lg transition-colors border border-rose-100/50"
              >
                Mark Empty
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
