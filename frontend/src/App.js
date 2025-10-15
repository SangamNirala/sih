/**
 * Main App Component
 * Handles routing and authentication
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import './App.css';

// Public Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';

// Protected Pages
import Dashboard from './pages/Dashboard';
import Beneficiaries from './pages/Beneficiaries';
import BeneficiaryRegister from './pages/BeneficiaryRegister';
import BeneficiaryDetails from './pages/BeneficiaryDetails';
import Projects from './pages/Projects';
import ProjectCreate from './pages/ProjectCreate';
import ProjectDetails from './pages/ProjectDetails';
import Applications from './pages/Applications';
import ApplicationDetails from './pages/ApplicationDetails';
import ApplicationSubmit from './pages/ApplicationSubmit';
import Documents from './pages/Documents';
import Analytics from './pages/Analytics';
import Reports from './pages/Reports';
import Profile from './pages/Profile';
import AIQuery from './pages/AIQuery';
import FraudAlerts from './pages/FraudAlerts';

// Components
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Beneficiaries Routes */}
          <Route
            path="/beneficiaries"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer', 'field_worker']}>
                <Beneficiaries />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiaries/register"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer', 'field_worker']}>
                <BeneficiaryRegister />
              </ProtectedRoute>
            }
          />
          <Route
            path="/beneficiaries/:id"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer', 'field_worker']}>
                <BeneficiaryDetails />
              </ProtectedRoute>
            }
          />

          {/* Projects Routes */}
          <Route
            path="/projects"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer']}>
                <Projects />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/create"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer']}>
                <ProjectCreate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer']}>
                <ProjectDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/edit"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer']}>
                <ProjectCreate />
              </ProtectedRoute>
            }
          />

          {/* Applications Routes */}
          <Route
            path="/applications"
            element={
              <ProtectedRoute>
                <Applications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/applications/submit"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer', 'field_worker']}>
                <ApplicationSubmit />
              </ProtectedRoute>
            }
          />
          <Route
            path="/applications/:id"
            element={
              <ProtectedRoute>
                <ApplicationDetails />
              </ProtectedRoute>
            }
          />

          {/* Documents Route */}
          <Route
            path="/documents"
            element={
              <ProtectedRoute>
                <Documents />
              </ProtectedRoute>
            }
          />

          {/* Analytics Route */}
          <Route
            path="/analytics"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer']}>
                <Analytics />
              </ProtectedRoute>
            }
          />

          {/* AI Query Route */}
          <Route
            path="/ai-query"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer', 'field_worker']}>
                <AIQuery />
              </ProtectedRoute>
            }
          />

          {/* Fraud Alerts Route */}
          <Route
            path="/fraud-alerts"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer']}>
                <FraudAlerts />
              </ProtectedRoute>
            }
          />

          {/* Reports Route */}
          <Route
            path="/reports"
            element={
              <ProtectedRoute roles={['central_admin', 'state_officer', 'district_officer']}>
                <Reports />
              </ProtectedRoute>
            }
          />

          {/* Profile Route */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Fallback - Redirect to landing */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
