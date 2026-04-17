import React from 'react';
import { Users, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../contexts/AuthContext';

export type TableStatus = 'Available' | 'Occupied' | 'Needs_Cleaning';

interface TableCardProps {
  id: number;
  name: string;
  seats: number;
  status: TableStatus;
  onRequestClean: (id: number) => void;
}

export const TableCard: React.FC<TableCardProps> = ({ id, name, seats, status, onRequestClean }) => {
  const { user } = useAuth();
  const statusColors = {
    Available: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    Occupied: 'bg-rose-100 text-rose-800 border-rose-300',
    Needs_Cleaning: 'bg-amber-100 text-amber-800 border-amber-300',
  };

  return (
    <div className={clsx('relative flex flex-col items-center justify-center p-4 border-2 rounded-xl shadow-sm transition-all duration-300 hover:shadow-md', statusColors[status])}>
      <div className="absolute top-2 right-2 text-xs font-bold px-2 py-0.5 rounded-full bg-white/50 backdrop-blur-sm">
        {status.replace('_', ' ')}
      </div>
      
      <span className="text-2xl font-black mt-2">{name}</span>
      
      <div className="flex items-center gap-1 mt-2 text-sm font-medium opacity-80">
        <Users className="w-4 h-4" />
        {seats} Seats
      </div>

      {status === 'Occupied' && user?.role !== 'COUNTER' && (
        <button 
          onClick={() => onRequestClean(id)}
          className="mt-4 px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-sm font-medium flex items-center justify-center w-full transition-colors"
        >
          <AlertTriangle className="w-4 h-4 mr-1.5" />
          Request Clean
        </button>
      )}

      {status === 'Needs_Cleaning' && (
        <div className="mt-4 w-full text-center text-xs font-bold text-amber-600 uppercase tracking-widest">
          Waiting for staff
        </div>
      )}
    </div>
  );
};
