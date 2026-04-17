import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { ManagerDashboard } from './pages/ManagerDashboard';
import { FloorPlan } from './pages/FloorPlan';
import { MenuManagement } from './pages/MenuManagement';
import { FoodStationManagement } from './pages/FoodStationManagement';
import { Reservations } from './pages/Reservations';
import { RevenueReport } from './pages/RevenueReport';
import { TicketManagement } from './pages/TicketManagement';
import { PaymentManagement } from './pages/PaymentManagement';
import { StaffMobileView } from './pages/StaffMobileView';
import { SellTicketMobile } from './pages/SellTicketMobile';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleRoute } from './components/RoleRoute';
import { Login } from './pages/Login';
import { useEffect } from 'react';

const GlobalEventCatcher = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const handleLogout = () => navigate('/login');
    window.addEventListener('auth_logout', handleLogout);
    return () => window.removeEventListener('auth_logout', handleLogout);
  }, [navigate]);
  return null;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <GlobalEventCatcher />
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Staff mobile — full-screen, no sidebar */}
          <Route path="/staff" element={<ProtectedRoute><RoleRoute allowedRoles={['MANAGER', 'STAFF', 'CHIEF', 'COUNTER']}><StaffMobileView /></RoleRoute></ProtectedRoute>} />
          <Route path="/staff/sell" element={<ProtectedRoute><RoleRoute allowedRoles={['MANAGER', 'COUNTER']}><SellTicketMobile /></RoleRoute></ProtectedRoute>} />

          {/* Manager dashboard — sidebar layout */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="flex min-h-screen bg-slate-50 font-sans">
                  <Sidebar />
                  <main className="flex-1 max-h-screen overflow-y-auto">
                    <Routes>
                      <Route path="/" element={<ManagerDashboard />} /> {/* Accessible to all authenticated via Sidebar limits */}
                      <Route path="/floor-plan" element={<RoleRoute allowedRoles={['MANAGER', 'STAFF', 'COUNTER']}><FloorPlan /></RoleRoute>} />
                      <Route path="/menu" element={<RoleRoute allowedRoles={['MANAGER', 'STAFF', 'CHIEF', 'COUNTER']}><MenuManagement /></RoleRoute>} />
                      <Route path="/stations" element={<RoleRoute allowedRoles={['MANAGER', 'STAFF', 'CHIEF', 'COUNTER']}><FoodStationManagement /></RoleRoute>} />
                      <Route path="/reservations" element={<RoleRoute allowedRoles={['MANAGER', 'COUNTER']}><Reservations /></RoleRoute>} />
                      <Route path="/revenue" element={<RoleRoute allowedRoles={['MANAGER', 'COUNTER']}><RevenueReport /></RoleRoute>} />
                      <Route path="/tickets" element={<RoleRoute allowedRoles={['MANAGER', 'COUNTER']}><TicketManagement /></RoleRoute>} />
                      <Route path="/payments" element={<RoleRoute allowedRoles={['MANAGER', 'COUNTER']}><PaymentManagement /></RoleRoute>} />
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
