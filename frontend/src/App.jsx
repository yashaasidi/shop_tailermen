import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Customers from './pages/Customers';
// Measurements is now merged into Customers
import Orders from './pages/Orders';
import Payments from './pages/Payments';
import Appointments from './pages/Appointments';
import Users from './pages/Users';

import { useContext } from 'react';
import SidebarContext from './context/SidebarContext';

const Layout = ({ children }) => {
  const { isCollapsed, isMobileOpen, closeMobileMenu } = useContext(SidebarContext);

  return (
    <div className="min-h-screen bg-background text-text flex overflow-x-hidden relative">
      <Sidebar />

      {/* Mobile Overlay Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[45] md:hidden backdrop-blur-sm transition-opacity"
          onClick={closeMobileMenu}
        />
      )}

      <div className={`flex flex-col min-h-screen flex-1 transition-all duration-300 ${isCollapsed ? 'md:pl-20' : 'md:pl-64'} pl-0`}>
        <Navbar />
        <main className="flex-1 bg-background relative z-0">
          <div className="max-w-[1600px] mx-auto p-3 sm:p-4 md:p-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Shared Protected Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin', 'staff']} />}>
        <Route path="/customers" element={<Layout><Customers /></Layout>} />
        <Route path="/orders" element={<Layout><Orders /></Layout>} />
        <Route path="/appointments" element={<Layout><Appointments /></Layout>} />
      </Route>

      {/* Admin Only Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/" element={<Layout><Dashboard /></Layout>} />
        <Route path="/payments" element={<Layout><Payments /></Layout>} />
        <Route path="/users" element={<Layout><Users /></Layout>} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
