import React from 'react';
import { useAuth } from '../contexts/AuthContext';

interface RoleRouteProps {
    allowedRoles: string[];
    children: React.ReactNode;
}

export const RoleRoute: React.FC<RoleRouteProps> = ({ allowedRoles, children }) => {
    const { user, isInitialized } = useAuth();

    if (!isInitialized) return null;

    if (!user || (!allowedRoles.includes(user.role) && !allowedRoles.includes('ALL'))) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
                <div className="bg-white p-8 rounded-xl shadow-md text-center max-w-sm">
                    <h2 className="text-xl font-bold text-red-600 mb-2">Access Denied</h2>
                    <p className="text-slate-600 mb-6">You do not have permission to view this section.</p>
                    <button onClick={() => window.history.back()} className="px-5 py-2 bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-800 transition">
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return <>{children}</>;
};
