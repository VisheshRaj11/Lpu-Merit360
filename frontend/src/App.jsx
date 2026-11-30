import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { FrameLayout } from './components/layout/FrameLayout';

// Public pages
import { Landing } from './pages/public/Landing';
import { Login } from './pages/public/Login';
import { Register } from './pages/public/Register';

// Student pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { ApplicationForm } from './pages/student/ApplicationForm';
import { DocumentUpload } from './pages/student/DocumentUpload';
import { ScholarshipResult } from './pages/student/ScholarshipResult';
import { Simulator } from './pages/student/Simulator';
import { ExternalSchemes } from './pages/student/ExternalSchemes';
import { ChatbotPanel } from './pages/student/ChatbotPanel';

// Officer pages
import { ReviewQueue } from './pages/officer/ReviewQueue';
import { DocumentInspector } from './pages/officer/DocumentInspector';

// Admin pages
import { AnalyticsDashboard } from './pages/admin/AnalyticsDashboard';
import { RulesEditor } from './pages/admin/RulesEditor';
import { PolicyManager } from './pages/admin/PolicyManager';
import { AuditLogViewer } from './pages/admin/AuditLogViewer';

// Protected Route Guard
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 rounded-full border-2 border-[#FF5722] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <FrameLayout>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Student Routes */}
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/application"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT']}>
                    <ApplicationForm />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/upload"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT']}>
                    <DocumentUpload />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/scholarship"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT']}>
                    <ScholarshipResult />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/simulator"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT', 'OFFICER', 'ADMIN']}>
                    <Simulator />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/schemes"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT']}>
                    <ExternalSchemes />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/chatbot"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT', 'OFFICER', 'ADMIN']}>
                    <ChatbotPanel />
                  </ProtectedRoute>
                }
              />

              {/* Officer Routes */}
              <Route
                path="/officer/queue"
                element={
                  <ProtectedRoute allowedRoles={['OFFICER', 'ADMIN']}>
                    <ReviewQueue />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/officer/inspect/:docId"
                element={
                  <ProtectedRoute allowedRoles={['OFFICER', 'ADMIN']}>
                    <DocumentInspector />
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AnalyticsDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/rules"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <RulesEditor />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/policies"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <PolicyManager />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/audit"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AuditLogViewer />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </FrameLayout>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
