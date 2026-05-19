import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Navigation from './components/Navigation';
import Login from './pages/Login';
import Register from './pages/Register';
import JobsList from './pages/JobsList';
import JobDetail from './pages/JobDetail';
import ApplyForm from './pages/ApplyForm';
import MyApplications from './pages/MyApplications';
import ApplicationDetail from './pages/ApplicationDetail';
import AdminJobs from './pages/AdminJobs';
import AdminJobForm from './pages/AdminJobForm';
import AdminApplications from './pages/AdminApplications';
import AdminProfiles from './pages/AdminProfiles';
import AdminDashboard from './pages/AdminDashboard';
import NotFound from './pages/NotFound';
import './App.css';

function ProtectedRoute({ children, requiredRole = null }) {
  const { isAuthenticated, isAdmin, isApplicant } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (requiredRole === 'admin' && !isAdmin) {
    return <Navigate to="/jobs" />;
  }

  if (requiredRole === 'applicant' && !isApplicant) {
    return <Navigate to="/admin/jobs" />;
  }

  return children;
}

function AppContent() {

function RootRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (isAdmin) return <Navigate to="/admin/dashboard" />;
  return <Navigate to="/jobs" />;
}


  return (
    <>
      <Navigation />
      <main className="main-content">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Shared Routes */}
          <Route
            path="/jobs"
            element={
              <ProtectedRoute>
                <JobsList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/jobs/:jobId"
            element={
              <ProtectedRoute>
                <JobDetail />
              </ProtectedRoute>
            }
          />

          {/* Applicant Routes */}
          <Route
            path="/apply/:jobId"
            element={
              <ProtectedRoute requiredRole="applicant">
                <ApplyForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-applications"
            element={
              <ProtectedRoute requiredRole="applicant">
                <MyApplications />
              </ProtectedRoute>
            }
          />

          {/* Shared Application Routes */}
          <Route
            path="/applications/:appId"
            element={
              <ProtectedRoute>
                <ApplicationDetail />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/jobs"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminJobs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jobs/new"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminJobForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jobs/:jobId/edit"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminJobForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/applications"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminApplications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/profiles"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminProfiles />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Redirect */}
          {/* Root redirect */}
          <Route path="/" element={<RootRedirect />} />
          {/* 404 catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}
