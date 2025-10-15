/**
 * Applications Page
 * Workflow management with Kanban board view
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Eye, CheckCircle,
  Clock, User, Briefcase, MapPin
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import { useAuth } from '../contexts/AuthContext';
import { applicationsAPI } from '../services/api';

const Applications = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban');
  const [stats, setStats] = useState({});

  // Workflow columns for Kanban board
  const workflowColumns = [
    { id: 'submitted', label: 'Submitted', icon: Clock, color: 'bg-gray-100 border-gray-300' },
    { id: 'ai_eligible', label: 'AI Eligible', icon: CheckCircle, color: 'bg-blue-100 border-blue-300' },
    { id: 'field_verification', label: 'Field Verification', icon: User, color: 'bg-purple-100 border-purple-300' },
    { id: 'district_review', label: 'District Review', icon: Briefcase, color: 'bg-orange-100 border-orange-300' },
    { id: 'state_approval', label: 'State Approval', icon: CheckCircle, color: 'bg-yellow-100 border-yellow-300' },
    { id: 'approved', label: 'Approved', icon: CheckCircle, color: 'bg-green-100 border-green-300' },
  ];

  useEffect(() => {
    fetchApplications();
    fetchStats();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const response = await applicationsAPI.list({ limit: 200 });
      setApplications(response.applications || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
      // Don't show alert popup - just set empty array and show empty state
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await applicationsAPI.getStats();
      setStats(response);
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Silently handle error - stats will show default values (0)
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      submitted: { color: 'bg-gray-100 text-gray-800', label: 'Submitted' },
      ai_screening: { color: 'bg-blue-100 text-blue-800', label: 'AI Screening' },
      ai_eligible: { color: 'bg-green-100 text-green-800', label: 'AI Eligible' },
      ai_rejected: { color: 'bg-red-100 text-red-800', label: 'AI Rejected' },
      field_verification: { color: 'bg-purple-100 text-purple-800', label: 'Field Verification' },
      district_review: { color: 'bg-orange-100 text-orange-800', label: 'District Review' },
      state_approval: { color: 'bg-yellow-100 text-yellow-800', label: 'State Approval' },
      approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
      active: { color: 'bg-green-100 text-green-800', label: 'Active' },
      rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
      withdrawn: { color: 'bg-gray-100 text-gray-800', label: 'Withdrawn' },
    };
    return badges[status] || badges.submitted;
  };

  const getApplicationsByStatus = (status) => {
    return applications.filter(app => app.workflow_status === status);
  };

  const handleViewApplication = (applicationId) => {
    navigate(`/applications/${applicationId}`);
  };

  const canSubmitApplication = () => {
    return ['central_admin', 'state_officer', 'district_officer', 'field_worker'].includes(user?.role);
  };

  // Kanban Board View
  const renderKanbanView = () => (
    <div className="flex space-x-4 overflow-x-auto pb-4">
      {workflowColumns.map(column => {
        const columnApplications = getApplicationsByStatus(column.id);
        const Icon = column.icon;

        return (
          <div key={column.id} className="flex-shrink-0 w-80">
            <div className={`rounded-lg border-2 ${column.color} p-4`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Icon className="w-5 h-5" />
                  <h3 className="font-semibold">{column.label}</h3>
                </div>
                <span className="bg-white px-2 py-1 rounded-full text-sm font-medium">
                  {columnApplications.length}
                </span>
              </div>

              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {columnApplications.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No applications</p>
                ) : (
                  columnApplications.map(app => (
                    <div
                      key={app.application_id}
                      className="bg-white rounded-lg p-4 shadow hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleViewApplication(app.application_id)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 mb-1">
                            {app.beneficiary_name}
                          </h4>
                          <p className="text-sm text-gray-600">{app.project_name}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 text-xs text-gray-500 mt-2">
                        <MapPin className="w-3 h-3" />
                        <span>{app.beneficiary_district}, {app.beneficiary_state}</span>
                      </div>

                      {app.ai_screening_result && (
                        <div className="mt-2 text-xs">
                          <span className="font-medium">AI Score:</span> {app.ai_screening_result.score}/100
                        </div>
                      )}

                      <div className="mt-3 flex justify-between items-center">
                        <span className="text-xs text-gray-500">
                          {new Date(app.submitted_at).toLocaleDateString()}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewApplication(app.application_id);
                          }}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          View →
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  // List View
  const renderListView = () => (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Application ID
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Beneficiary
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Project
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Submitted
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {applications.map(app => {
            const badge = getStatusBadge(app.workflow_status);
            return (
              <tr key={app.application_id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {app.application_id.slice(0, 8)}...
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{app.beneficiary_name}</div>
                  <div className="text-xs text-gray-500">{app.beneficiary_district}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {app.project_name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}>
                    {badge.label}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(app.submitted_at).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button
                    onClick={() => handleViewApplication(app.application_id)}
                    className="text-blue-600 hover:text-blue-800 flex items-center"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-full">
        {/* Header */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Applications</h1>
              <p className="text-gray-600 mt-1">Manage project application workflow</p>
            </div>

            {canSubmitApplication() && (
              <button
                onClick={() => navigate('/applications/submit')}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5 mr-2" />
                Submit Application
              </button>
            )}
          </div>

          {/* Stats */}
          {stats.by_status && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-sm text-gray-600">Total Applications</div>
                <div className="text-2xl font-bold text-gray-900">{stats.total || 0}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-sm text-gray-600">Pending</div>
                <div className="text-2xl font-bold text-orange-600">
                  {(stats.by_status.field_verification || 0) + (stats.by_status.district_review || 0)}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-sm text-gray-600">Approved</div>
                <div className="text-2xl font-bold text-green-600">{stats.by_status.approved || 0}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-sm text-gray-600">Rejected</div>
                <div className="text-2xl font-bold text-red-600">{stats.by_status.rejected || 0}</div>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center space-x-4">
            {/* View Mode Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-4 py-2 rounded-md transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-white shadow text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Kanban Board
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white shadow text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                List View
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        {viewMode === 'kanban' ? renderKanbanView() : renderListView()}
      </div>
    </Layout>
  );
};

export default Applications;
