/**
 * Applications Page
 * Workflow management with Kanban board view
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Eye, CheckCircle,
  Clock, User, Briefcase, MapPin, AlertTriangle, XCircle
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
  const [showDemoData, setShowDemoData] = useState(false);

  // Demo data for showcase
  const demoApplications = [
    {
      application_id: 'APP-DEMO-001',
      beneficiary_id: 'BEN-2024-001',
      beneficiary_name: 'Ramesh Kumar',
      beneficiary_phone: '+91-9876543210',
      beneficiary_state: 'Maharashtra',
      beneficiary_district: 'Mumbai',
      project_id: 'PROJ-2024-001',
      project_name: 'Digital Skills Training Program',
      project_category: 'Skill Development',
      workflow_status: 'submitted',
      submitted_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      last_updated: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      application_id: 'APP-DEMO-002',
      beneficiary_id: 'BEN-2024-002',
      beneficiary_name: 'Priya Singh',
      beneficiary_phone: '+91-9876543211',
      beneficiary_state: 'Maharashtra',
      beneficiary_district: 'Pune',
      project_id: 'PROJ-2024-002',
      project_name: 'Women Entrepreneurship Fund',
      project_category: 'Income Generation',
      workflow_status: 'ai_eligible',
      submitted_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      last_updated: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 87,
        reasoning: 'Strong educational background, excellent income potential, clear project alignment'
      }
    },
    {
      application_id: 'APP-DEMO-003',
      beneficiary_id: 'BEN-2024-003',
      beneficiary_name: 'Suresh Patel',
      beneficiary_phone: '+91-9876543212',
      beneficiary_state: 'Gujarat',
      beneficiary_district: 'Ahmedabad',
      project_id: 'PROJ-2024-003',
      project_name: 'Rural Artisan Support Scheme',
      project_category: 'Income Generation',
      workflow_status: 'ai_eligible',
      submitted_at: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(), // 1.5 days ago
      last_updated: new Date(Date.now() - 35 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 92,
        reasoning: 'Excellent artisan skills, strong community support, proven track record'
      }
    },
    {
      application_id: 'APP-DEMO-004',
      beneficiary_id: 'BEN-2024-004',
      beneficiary_name: 'Anjali Verma',
      beneficiary_phone: '+91-9876543213',
      beneficiary_state: 'Rajasthan',
      beneficiary_district: 'Jaipur',
      project_id: 'PROJ-2024-004',
      project_name: 'Handicraft Business Development',
      project_category: 'Income Generation',
      workflow_status: 'field_verification',
      submitted_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
      last_updated: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 85,
        reasoning: 'Good business plan, adequate skills, reasonable income projections'
      }
    },
    {
      application_id: 'APP-DEMO-005',
      beneficiary_id: 'BEN-2024-005',
      beneficiary_name: 'Vikram Rathore',
      beneficiary_phone: '+91-9876543214',
      beneficiary_state: 'Madhya Pradesh',
      beneficiary_district: 'Bhopal',
      project_id: 'PROJ-2024-005',
      project_name: 'IT Skills Training',
      project_category: 'Skill Development',
      workflow_status: 'field_verification',
      submitted_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), // 4 days ago
      last_updated: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 78,
        reasoning: 'Basic computer knowledge, eager to learn, supportive family environment'
      }
    },
    {
      application_id: 'APP-DEMO-006',
      beneficiary_id: 'BEN-2024-006',
      beneficiary_name: 'Kavita Deshmukh',
      beneficiary_phone: '+91-9876543215',
      beneficiary_state: 'Maharashtra',
      beneficiary_district: 'Nagpur',
      project_id: 'PROJ-2024-006',
      project_name: 'Community Health Worker Program',
      project_category: 'Infrastructure',
      workflow_status: 'district_review',
      submitted_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), // 6 days ago
      last_updated: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 88,
        reasoning: 'Healthcare background, strong community ties, excellent references'
      }
    },
    {
      application_id: 'APP-DEMO-007',
      beneficiary_id: 'BEN-2024-007',
      beneficiary_name: 'Rahul Mishra',
      beneficiary_phone: '+91-9876543216',
      beneficiary_state: 'Uttar Pradesh',
      beneficiary_district: 'Lucknow',
      project_id: 'PROJ-2024-007',
      project_name: 'Dairy Farming Initiative',
      project_category: 'Income Generation',
      workflow_status: 'district_review',
      submitted_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
      last_updated: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 90,
        reasoning: 'Agricultural land available, dairy expertise, good market access'
      }
    },
    {
      application_id: 'APP-DEMO-008',
      beneficiary_id: 'BEN-2024-008',
      beneficiary_name: 'Deepika Rao',
      beneficiary_phone: '+91-9876543217',
      beneficiary_state: 'Karnataka',
      beneficiary_district: 'Bangalore',
      project_id: 'PROJ-2024-008',
      project_name: 'Tech Startup Incubation',
      project_category: 'Skill Development',
      workflow_status: 'state_approval',
      submitted_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
      last_updated: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 95,
        reasoning: 'Strong technical skills, innovative business idea, market potential'
      }
    },
    {
      application_id: 'APP-DEMO-009',
      beneficiary_id: 'BEN-2024-009',
      beneficiary_name: 'Arjun Nair',
      beneficiary_phone: '+91-9876543218',
      beneficiary_state: 'Kerala',
      beneficiary_district: 'Kochi',
      project_id: 'PROJ-2024-009',
      project_name: 'Organic Farming Cooperative',
      project_category: 'Income Generation',
      workflow_status: 'state_approval',
      submitted_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(), // 12 days ago
      last_updated: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 89,
        reasoning: 'Organic farming certification, cooperative experience, strong supply chain'
      }
    },
    {
      application_id: 'APP-DEMO-010',
      beneficiary_id: 'BEN-2024-010',
      beneficiary_name: 'Meena Kumari',
      beneficiary_phone: '+91-9876543219',
      beneficiary_state: 'Bihar',
      beneficiary_district: 'Patna',
      project_id: 'PROJ-2024-010',
      project_name: 'Women Self-Help Group',
      project_category: 'Income Generation',
      workflow_status: 'approved',
      submitted_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
      last_updated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 91,
        reasoning: 'Leadership experience, group formation skills, financial literacy'
      }
    },
    {
      application_id: 'APP-DEMO-011',
      beneficiary_id: 'BEN-2024-011',
      beneficiary_name: 'Sanjay Gupta',
      beneficiary_phone: '+91-9876543220',
      beneficiary_state: 'Delhi',
      beneficiary_district: 'New Delhi',
      project_id: 'PROJ-2024-011',
      project_name: 'Mobile Repair Training',
      project_category: 'Skill Development',
      workflow_status: 'approved',
      submitted_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), // 20 days ago
      last_updated: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: true,
        score: 84,
        reasoning: 'Technical aptitude, market demand, scalable business model'
      }
    },
    {
      application_id: 'APP-DEMO-012',
      beneficiary_id: 'BEN-2024-012',
      beneficiary_name: 'Rajesh Malhotra',
      beneficiary_phone: '+91-9876543221',
      beneficiary_state: 'Haryana',
      beneficiary_district: 'Gurgaon',
      project_id: 'PROJ-2024-012',
      project_name: 'Real Estate Investment',
      project_category: 'Income Generation',
      workflow_status: 'rejected',
      submitted_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days ago
      last_updated: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: false,
        score: 35,
        reasoning: 'Income exceeds eligibility threshold (₹450,000), project not aligned with SC welfare objectives'
      },
      rejection_reason: 'Applicant income (₹450,000) exceeds maximum eligibility limit of ₹300,000. Project category does not align with SC community development objectives.',
      rejected_by: 'District Officer',
      rejected_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      application_id: 'APP-DEMO-013',
      beneficiary_id: 'BEN-2024-013',
      beneficiary_name: 'Nikhil Sharma',
      beneficiary_phone: '+91-9876543222',
      beneficiary_state: 'Punjab',
      beneficiary_district: 'Ludhiana',
      project_id: 'PROJ-2024-013',
      project_name: 'Luxury Boutique Store',
      project_category: 'Income Generation',
      workflow_status: 'rejected',
      submitted_at: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(), // 11 days ago
      last_updated: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: false,
        score: 28,
        reasoning: 'High-risk luxury business model, insufficient relevant experience, unrealistic financial projections'
      },
      rejection_reason: 'Business plan lacks feasibility for target demographic. Project requires significant capital investment beyond program scope. Applicant has insufficient retail experience.',
      rejected_by: 'State Officer',
      rejected_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      application_id: 'APP-DEMO-014',
      beneficiary_id: 'BEN-2024-014',
      beneficiary_name: 'Pooja Reddy',
      beneficiary_phone: '+91-9876543223',
      beneficiary_state: 'Telangana',
      beneficiary_district: 'Hyderabad',
      project_id: 'PROJ-2024-014',
      project_name: 'Import-Export Business',
      project_category: 'Income Generation',
      workflow_status: 'rejected',
      submitted_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days ago
      last_updated: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      ai_screening_result: {
        eligible: false,
        score: 42,
        reasoning: 'Complex regulatory requirements, insufficient documented credentials, high capital requirements'
      },
      rejection_reason: 'Missing required documentation: Import-Export license, business registration, and tax compliance certificates. Project complexity exceeds program support capacity.',
      rejected_by: 'District Officer',
      rejected_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  const demoStats = {
    total: 14,
    by_status: {
      submitted: 1,
      ai_eligible: 2,
      field_verification: 2,
      district_review: 2,
      state_approval: 2,
      approved: 2,
      rejected: 3
    }
  };

  // Workflow columns for Kanban board
  const workflowColumns = [
    { id: 'submitted', label: 'Submitted', icon: Clock, color: 'bg-gray-100 border-gray-300' },
    { id: 'ai_eligible', label: 'AI Eligible', icon: CheckCircle, color: 'bg-blue-100 border-blue-300' },
    { id: 'field_verification', label: 'Field Verification', icon: User, color: 'bg-purple-100 border-purple-300' },
    { id: 'district_review', label: 'District Review', icon: Briefcase, color: 'bg-orange-100 border-orange-300' },
    { id: 'state_approval', label: 'State Approval', icon: CheckCircle, color: 'bg-yellow-100 border-yellow-300' },
    { id: 'approved', label: 'Approved', icon: CheckCircle, color: 'bg-green-100 border-green-300' },
    { id: 'rejected', label: 'Rejected', icon: XCircle, color: 'bg-red-100 border-red-300' },
  ];

  useEffect(() => {
    if (!showDemoData) {
      fetchApplications();
      fetchStats();
    } else {
      // Load demo data
      setApplications(demoApplications);
      setStats(demoStats);
      setLoading(false);
    }
  }, [showDemoData]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const response = await applicationsAPI.list({ limit: 200 });
      setApplications(response.applications || []);
      
      // If no real applications, show demo data by default for showcase
      if (!response.applications || response.applications.length === 0) {
        setShowDemoData(true);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      // Don't show alert popup - just set empty array and show empty state
      setApplications([]);
      // Show demo data on error for showcase
      setShowDemoData(true);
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

  const toggleDemoData = () => {
    setShowDemoData(!showDemoData);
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

                      {app.workflow_status === 'rejected' && app.rejection_reason && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                          <p className="text-xs text-red-800">
                            <span className="font-semibold">Reason:</span> {app.rejection_reason.substring(0, 80)}...
                          </p>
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

            <div className="flex gap-3">
              <button
                onClick={toggleDemoData}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  showDemoData 
                    ? 'bg-purple-600 text-white hover:bg-purple-700' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {showDemoData ? '📊 Demo Data (ON)' : '📊 Demo Data (OFF)'}
              </button>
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
          </div>

          {/* Demo Data Banner */}
          {showDemoData && (
            <div className="bg-purple-50 border-l-4 border-purple-500 p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-purple-900">Demonstration Mode Active</h3>
                  <p className="text-sm text-purple-800 mt-1">
                    Showing sample application workflow for showcase purposes. These demonstrate the complete lifecycle from 
                    submission through AI screening, field verification, district review, state approval, to final approval. 
                    Toggle off to view actual system data.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Stats - Always show with default 0 values */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-600">Total Applications</div>
              <div className="text-2xl font-bold text-gray-900">{stats.total || 0}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-600">Pending</div>
              <div className="text-2xl font-bold text-orange-600">
                {(stats.by_status?.field_verification || 0) + (stats.by_status?.district_review || 0)}
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-600">Approved</div>
              <div className="text-2xl font-bold text-green-600">{stats.by_status?.approved || 0}</div>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <div className="text-sm text-gray-600">Rejected</div>
              <div className="text-2xl font-bold text-red-600">{stats.by_status?.rejected || 0}</div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between">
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

            {/* Application Count */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">
                {applications.length} applications
              </span>
              {showDemoData && (
                <span className="text-xs text-purple-600 font-medium bg-purple-100 px-2 py-1 rounded-full">
                  Demo Mode
                </span>
              )}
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
