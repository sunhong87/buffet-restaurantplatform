import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, CalendarCheck, UtensilsCrossed, DollarSign, Ticket, ShoppingCart, LogOut, Layers } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { path: '/', name: 'Dashboard', icon: LayoutDashboard, roles: ['MANAGER'] },
  { path: '/floor-plan', name: 'Floor Plan', icon: Users, roles: ['MANAGER', 'STAFF', 'COUNTER'] },
  { path: '/reservations', name: 'Reservations', icon: CalendarCheck, roles: ['MANAGER', 'COUNTER'] },
  { path: '/tickets', name: 'Tickets', icon: Ticket, roles: ['MANAGER', 'COUNTER'] },
  { path: '/payments', name: 'Payments', icon: ShoppingCart, roles: ['MANAGER', 'COUNTER'] },
  { path: '/menu', name: 'Menu', icon: UtensilsCrossed, roles: ['MANAGER', 'STAFF', 'CHIEF', 'COUNTER'] },
  { path: '/stations', name: 'Food Stations', icon: Layers, roles: ['MANAGER', 'STAFF', 'CHIEF', 'COUNTER'] },
  { path: '/revenue', name: 'Revenue', icon: DollarSign, roles: ['MANAGER', 'COUNTER'] },
];

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  return (
    <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col min-h-screen sticky top-0">
      <div className="p-6">
        <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
          Buffet<br /><span className="text-indigo-400">Master</span>
        </h1>
      </div>
      
      <nav className="flex-1 px-4 space-y-2 mt-4">
        {navItems
          .filter(item => item.roles.includes(user?.role || ''))
          .map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-bold ${
                  isActive 
                    ? 'bg-indigo-500/10 text-indigo-400 shadow-sm'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {item.name}
            </NavLink>
          );
        })}
      </nav>
      
      <div className="p-6">
        <div className="flex items-center gap-3 px-4 py-3 bg-slate-800/50 rounded-xl mb-2">
          <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm uppercase">
            {user?.username?.substring(0, 2) || 'US'}
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white capitalize">{user?.username || 'User'}</p>
            <p className="text-xs text-slate-400 font-medium capitalize">{user?.role || 'Staff'}</p>
          </div>
        </div>
        <button 
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 mt-2 bg-slate-800 hover:bg-slate-700 text-red-400 hover:text-red-300 rounded-lg transition-colors font-medium text-sm"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
};
