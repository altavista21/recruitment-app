import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Toaster } from 'react-hot-toast';
import AppLayout from '@/components/layout/AppLayout';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import VerifyEmailPage from '@/pages/VerifyEmailPage';
import DashboardPage from '@/pages/DashboardPage';
import JobsPage from '@/pages/JobsPage';
import ProfilePage from '@/pages/ProfilePage';
import MyApplicationsPage from '@/pages/MyApplicationsPage';
import ManageJobsPage from '@/pages/ManageJobsPage';
import JobApplicantsPage from '@/pages/JobApplicantsPage';
import ApplicationsPage from '@/pages/ApplicationsPage';
import ManageTestsPage from '@/pages/ManageTestsPage';
import TakeTestPage from '@/pages/TakeTestPage';
import ScoringPage from '@/pages/ScoringPage';
import CandidatesPage from '@/pages/CandidatesPage';
import InterviewsPage from '@/pages/InterviewsPage';
import NotificationsPage from '@/pages/NotificationsPage';
import AuditLogsPage from '@/pages/AuditLogsPage';
import { Loader2 } from 'lucide-react';

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />

          {/* Protected routes */}
          <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="interviews" element={<InterviewsPage />} />

            {/* Candidate routes */}
            <Route path="jobs" element={<JobsPage />} />
            <Route path="my-applications" element={<ProtectedRoute roles={['candidate']}><MyApplicationsPage /></ProtectedRoute>} />
            <Route path="profile" element={<ProtectedRoute roles={['candidate']}><ProfilePage /></ProtectedRoute>} />
            <Route path="test/:id" element={<ProtectedRoute roles={['candidate']}><TakeTestPage /></ProtectedRoute>} />

            {/* HR/Admin routes */}
            <Route path="manage-jobs" element={<ProtectedRoute roles={['admin', 'hr']}><ManageJobsPage /></ProtectedRoute>} />
            <Route path="jobs/:id/applicants" element={<ProtectedRoute roles={['admin', 'hr']}><JobApplicantsPage /></ProtectedRoute>} />
            <Route path="applications" element={<ProtectedRoute roles={['admin', 'hr']}><ApplicationsPage /></ProtectedRoute>} />
            <Route path="manage-tests" element={<ProtectedRoute roles={['admin', 'hr']}><ManageTestsPage /></ProtectedRoute>} />
            <Route path="scoring" element={<ProtectedRoute roles={['admin', 'hr']}><ScoringPage /></ProtectedRoute>} />
            <Route path="candidates" element={<ProtectedRoute roles={['admin', 'hr']}><CandidatesPage /></ProtectedRoute>} />

            {/* Admin only */}
            <Route path="audit-logs" element={<ProtectedRoute roles={['admin']}><AuditLogsPage /></ProtectedRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
