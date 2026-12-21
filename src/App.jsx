import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Signup from './Signup';
import Login from './Login';
import ResetPassword from './pages/ResetPassword';
import DashboardLayout from './components/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import Quotations from './pages/Quotations';
import Projects from './pages/Projects';
import ProjectDetails from './pages/ProjectDetails';
import Billing from './pages/Billing';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import Support from './pages/Support';
import NewProject from './pages/NewProject';
import AdminLayout from './components/AdminLayout';
import AdminDashboard from './pages/AdminDashboard';
import AdminProjects from './pages/AdminProjects';
import AdminQuoteDetails from './pages/AdminQuoteDetails';
import AdminConfigurations from './pages/AdminConfigurations';
import AdminCustomers from './pages/AdminCustomers';
import AdminCustomerDetails from './pages/AdminCustomerDetails';
import AdminTickets from './pages/AdminTickets';
import AdminHourPurchases from './pages/AdminHourPurchases';
import NotFound from './pages/NotFound';

import { SocketProvider } from './context/SocketContext';
import ScrollToTop from './components/ScrollToTop';

function App() {
  return (
    <SocketProvider>
      <Router>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        
        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="projects" element={<AdminProjects />} />
          <Route path="quotes/:id" element={<AdminQuoteDetails />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="customers/:id" element={<AdminCustomerDetails />} />
          <Route path="hour-purchases" element={<AdminHourPurchases />} />
          <Route path="tickets" element={<AdminTickets />} />
          <Route path="configurations" element={<AdminConfigurations />} />
          <Route path="*" element={<NotFound embedded />} />
        </Route>

        {/* Customer Dashboard Routes */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard/home" replace />} />
          <Route path="home" element={<DashboardHome />} />
          <Route path="quotations" element={<Quotations />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:id" element={<ProjectDetails />} />
          <Route path="billing" element={<Billing />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="support" element={<Support />} />
          <Route path="new-project" element={<NewProject />} />
          <Route path="*" element={<NotFound embedded />} />
        </Route>

        {/* 404 Catch-all */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Router>
    </SocketProvider>
  );
}

export default App;
