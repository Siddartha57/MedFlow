import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';

// Lazy load pages for performance
import { lazy, Suspense } from 'react';

const Landing = lazy(() => import('./pages/Landing'));
const PatientLogin = lazy(() => import('./pages/auth/PatientLogin'));
const DoctorLogin = lazy(() => import('./pages/auth/DoctorLogin'));
const DoctorRegister = lazy(() => import('./pages/auth/DoctorRegister'));

// Patient Portal
const PatientDashboard = lazy(() => import('./pages/patient/Dashboard'));
const PatientAppointments = lazy(() => import('./pages/patient/Appointments'));
const PatientReports = lazy(() => import('./pages/patient/Reports'));
const PatientPrescriptions = lazy(() => import('./pages/patient/Prescriptions'));
const PatientFollowUps = lazy(() => import('./pages/patient/FollowUps'));
const PatientProfile = lazy(() => import('./pages/patient/Profile'));

// Doctor Portal
const DoctorDashboard = lazy(() => import('./pages/doctor/Dashboard'));
const DoctorPatientView = lazy(() => import('./pages/doctor/PatientView'));
const DoctorPrescriptionCreate = lazy(() => import('./pages/doctor/PrescriptionCreate'));
const DoctorAvailability = lazy(() => import('./pages/doctor/Availability'));
const DoctorAppointments = lazy(() => import('./pages/doctor/Appointments'));
const DoctorReports = lazy(() => import('./pages/doctor/Reports'));
const DoctorFollowUps = lazy(() => import('./pages/doctor/FollowUps'));
const DoctorProfile = lazy(() => import('./pages/doctor/Profile'));

// Consultation Workspace
const Consultation = lazy(() => import('./pages/Consultation'));

// Loading component
const PageLoader = () => (
  <div className="flex h-screen w-full items-center justify-center bg-background">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
  </div>
);

// Protected Route wrappers
const ProtectedPatientRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user || user.role !== 'patient') return <Navigate to="/auth/patient-login" />;
  return children;
};

const ProtectedDoctorRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user || user.role !== 'doctor') return <Navigate to="/auth/doctor-login" />;
  return children;
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              
              {/* Auth Routes */}
              <Route path="/auth/patient-login" element={<PatientLogin />} />
              <Route path="/auth/doctor-login" element={<DoctorLogin />} />
              <Route path="/auth/doctor-register" element={<DoctorRegister />} />
              
              {/* Patient Routes */}
              <Route path="/patient/dashboard" element={<ProtectedPatientRoute><PatientDashboard /></ProtectedPatientRoute>} />
              <Route path="/patient/appointments" element={<ProtectedPatientRoute><PatientAppointments /></ProtectedPatientRoute>} />
              <Route path="/patient/reports" element={<ProtectedPatientRoute><PatientReports /></ProtectedPatientRoute>} />
              <Route path="/patient/prescriptions" element={<ProtectedPatientRoute><PatientPrescriptions /></ProtectedPatientRoute>} />
              <Route path="/patient/follow-ups" element={<ProtectedPatientRoute><PatientFollowUps /></ProtectedPatientRoute>} />
              <Route path="/patient/profile" element={<ProtectedPatientRoute><PatientProfile /></ProtectedPatientRoute>} />
              
              {/* Doctor Routes */}
              <Route path="/doctor/dashboard" element={<ProtectedDoctorRoute><DoctorDashboard /></ProtectedDoctorRoute>} />
              <Route path="/doctor/appointments" element={<ProtectedDoctorRoute><DoctorAppointments /></ProtectedDoctorRoute>} />
              <Route path="/doctor/appointments/:id" element={<ProtectedDoctorRoute><DoctorPatientView /></ProtectedDoctorRoute>} />
              <Route path="/doctor/reports" element={<ProtectedDoctorRoute><DoctorReports /></ProtectedDoctorRoute>} />
              <Route path="/doctor/prescriptions/create" element={<ProtectedDoctorRoute><DoctorPrescriptionCreate /></ProtectedDoctorRoute>} />
              <Route path="/doctor/availability" element={<ProtectedDoctorRoute><DoctorAvailability /></ProtectedDoctorRoute>} />
              <Route path="/doctor/follow-ups" element={<ProtectedDoctorRoute><DoctorFollowUps /></ProtectedDoctorRoute>} />
              <Route path="/doctor/profile" element={<ProtectedDoctorRoute><DoctorProfile /></ProtectedDoctorRoute>} />
              
              {/* Consultation Workspace (Shared, checks role inside) */}
              <Route path="/consultation" element={<Consultation />} />
              
              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Suspense>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
