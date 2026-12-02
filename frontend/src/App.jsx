import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import ReportEmergencyPage from './pages/ReportEmergencyPage';
import NearbyServicesPage from './pages/NearbyServicesPage';
import TrackReportPage from './pages/TrackReportPage';
import LoginPage from './pages/LoginPage';
import ControlDashboardPage from './pages/ControlDashboardPage';
import ResourcesPage from './pages/ResourcesPage';
import TeamViewPage from './pages/TeamViewPage';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/report" element={<ReportEmergencyPage />} />
        <Route path="/nearby" element={<NearbyServicesPage />} />
        <Route path="/track" element={<TrackReportPage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin', 'dispatcher']}>
              <ControlDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/resources"
          element={
            <ProtectedRoute allowedRoles={['admin', 'dispatcher']}>
              <ResourcesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/team"
          element={
            <ProtectedRoute allowedRoles={['admin', 'dispatcher', 'team']}>
              <TeamViewPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  );
}
