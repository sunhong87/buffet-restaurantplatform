import React from 'react';
import { Users, Calendar, AlertCircle } from 'lucide-react';

export const ManagerDashboard: React.FC = () => {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in zoom-in duration-500">
      <h1 className="text-3xl font-black text-slate-800 tracking-tight">Manager Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl p-6 text-white shadow-xl shadow-indigo-200">
          <div className="flex justify-between items-start">
            <h2 className="text-lg font-semibold text-indigo-100">Live Guests</h2>
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <Users className="w-6 h-6" />
            </div>
          </div>
          <p className="text-4xl font-black mt-4">124</p>
          <p className="text-sm text-indigo-200 mt-2 font-medium">+12% from yesterday</p>
        </div>

        <div className="bg-gradient-to-br from-rose-500 to-pink-500 rounded-2xl p-6 text-white shadow-xl shadow-rose-200">
          <div className="flex justify-between items-start">
            <h2 className="text-lg font-semibold text-rose-100">Needs Cleaning</h2>
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <AlertCircle className="w-6 h-6" />
            </div>
          </div>
          <p className="text-4xl font-black mt-4">3</p>
          <p className="text-sm text-rose-200 mt-2 font-medium">Tables waiting for staff</p>
        </div>

        <div className="bg-gradient-to-br from-teal-500 to-emerald-500 rounded-2xl p-6 text-white shadow-xl shadow-teal-200">
          <div className="flex justify-between items-start">
            <h2 className="text-lg font-semibold text-teal-100">Upcoming Bookings</h2>
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
          <p className="text-4xl font-black mt-4">14</p>
          <p className="text-sm text-teal-200 mt-2 font-medium">For the next 4 hours</p>
        </div>
      </div>
    </div>
  );
};
