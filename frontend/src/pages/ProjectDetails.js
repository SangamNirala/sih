/**
 * Project Details Page
 * View detailed information about a specific project with tabs
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, DollarSign, Calendar, Users, Target, MapPin, Building2, Phone, Mail, FileText, Plus, AlertCircle, Loader2, CheckCircle } from 'lucide-react';
import Layout from '../components/layout/Layout';
import { useAuth } from '../contexts/AuthContext';
import { projectsAPI } from '../services/api';
import MilestoneModal from '../components/projects/MilestoneModal';
import ProjectInfoCard, { InfoRow } from '../components/projects/ProjectInfoCard';

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [milestoneLoading, setMilestoneLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  const fetchProjectDetails = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await projectsAPI.getById(id);
      setProject(result.project);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMilestone = async (milestoneData) => {
    setMilestoneLoading(true);
    
    try {
      await projectsAPI.addMilestone(id, milestoneData);
      await fetchProjectDetails();
      setShowMilestoneModal(false);
      alert('Milestone added successfully!');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add milestone');
    } finally {
      setMilestoneLoading(false);
    }
  };

  const handleUpdateMilestone = async (milestoneData) => {
    if (!editingMilestone) return;
    
    setMilestoneLoading(true);
    
    try {
      await projectsAPI.updateMilestone(id, editingMilestone.milestone_id, milestoneData);
      await fetchProjectDetails();
      setEditingMilestone(null);
      setShowMilestoneModal(false);
      alert('Milestone updated successfully!');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update milestone');
    } finally {
      setMilestoneLoading(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Are you sure you want to delete this project? This will change its status to cancelled.')) {
      return;
    }
    
    setDeleteLoading(true);
    
    try {
      await projectsAPI.delete(id);
      alert('Project deleted successfully!');
      navigate('/projects');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete project');
      setDeleteLoading(false);
    }
  };

  // Helper functions
  const formatCurrency = (amount) => {
    if (!amount) return '₹0';
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)}Cr`;
    } else if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)}L`;
    } else {
      return `₹${amount.toLocaleString('en-IN')}`;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getDaysRemaining = (endDate) => {
    if (!endDate) return 0;
    const today = new Date();
    const end = new Date(endDate);
    const diffTime = end - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusColor = (status) => {
    const colors = {
      planned: 'bg-blue-100 text-blue-800',
      active: 'bg-green-100 text-green-800',
      on_hold: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status] || colors.planned;
  };

  const getCategoryColor = (category) => {
    const colors = {
      income_generation: 'bg-green-100 text-green-800',
      skill_development: 'bg-blue-100 text-blue-800',
      infrastructure: 'bg-purple-100 text-purple-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const getMilestoneStatusColor = (status) => {
    const colors = {
      pending: 'bg-gray-100 text-gray-800',
      in_progress: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      missed: 'bg-red-100 text-red-800'
    };
    return colors[status] || colors.pending;
  };

  const canEdit = () => {
    return ['central_admin', 'state_officer', 'district_officer'].includes(user?.role);
  };

  const canDelete = () => {
    return user?.role === 'central_admin';
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-3" />
            <p className="text-red-800 text-lg">{error}</p>
            <Link to="/projects" className="mt-4 inline-block text-blue-600 hover:text-blue-700">
              ← Back to Projects
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  if (!project) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-600">Project not found</p>
          <Link to="/projects" className="mt-4 inline-block text-blue-600 hover:text-blue-700">
            ← Back to Projects
            </Link>
        </div>
      </Layout>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'milestones', label: 'Milestones' },
    { id: 'beneficiaries', label: 'Beneficiaries' },
    { id: 'financial', label: 'Financial' },
    { id: 'documents', label: 'Documents' },
    { id: 'history', label: 'History' }
  ];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/projects"
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Projects
          </Link>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.project_name}</h1>
              <p className="text-gray-600 mb-3">Code: {project.project_code}</p>
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(project.status)}`}>
                  {project.status.replace(/_/g, ' ').toUpperCase()}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getCategoryColor(project.category)}`}>
                  {project.category.replace(/_/g, ' ').toUpperCase()}
                </span>
              </div>
            </div>
            
            <div className="flex gap-2">
              {canEdit() && (
                <button
                  onClick={() => navigate(`/projects/${id}/edit`)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
              )}
              {canDelete() && (
                <button
                  onClick={handleDeleteProject}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
                  disabled={deleteLoading}
                >
                  {deleteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {/* Budget Card */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-5 h-5 text-blue-600" />
              <p className="text-sm text-gray-600">Budget</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(project.budget_utilized || 0)}</p>
            <p className="text-sm text-gray-600">/ {formatCurrency(project.budget_allocated)}</p>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${Math.min(project.budget_utilization_percentage || 0, 100)}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 mt-1">{(project.budget_utilization_percentage || 0).toFixed(1)}% utilized</p>
          </div>

          {/* Timeline Card */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-green-600" />
              <p className="text-sm text-gray-600">Timeline</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{project.duration_months || 0} months</p>
            <p className="text-sm text-gray-600">
              {formatDate(project.start_date)} - {formatDate(project.end_date)}
            </p>
            {project.status === 'active' && getDaysRemaining(project.end_date) > 0 && (
              <p className="text-xs text-gray-500 mt-1">{getDaysRemaining(project.end_date)} days remaining</p>
            )}
          </div>

          {/* Beneficiaries Card */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-purple-600" />
              <p className="text-sm text-gray-600">Beneficiaries</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{project.enrolled_beneficiaries || 0}</p>
            <p className="text-sm text-gray-600">/ {project.target_beneficiaries}</p>
            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-purple-600 h-2 rounded-full transition-all"
                style={{ width: `${Math.min(project.enrollment_percentage || 0, 100)}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500 mt-1">{(project.enrollment_percentage || 0).toFixed(1)}% enrolled</p>
          </div>

          {/* Milestones Card */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-orange-600" />
              <p className="text-sm text-gray-600">Milestones</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {project.milestones?.filter(m => m.status === 'completed').length || 0}
            </p>
            <p className="text-sm text-gray-600">/ {project.milestones?.length || 0} completed</p>
            <p className="text-xs text-gray-500 mt-1">
              {project.milestones?.length 
                ? `${((project.milestones.filter(m => m.status === 'completed').length / project.milestones.length) * 100).toFixed(0)}% complete`
                : 'No milestones yet'}
            </p>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="border-b border-gray-200">
            <div className="flex overflow-x-auto">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-3 font-medium text-sm whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Project Information */}
                <ProjectInfoCard title="Project Information" icon={FileText}>
                  <div>
                    <p className="text-sm text-gray-600">Description</p>
                    <p className="text-base text-gray-900 mt-1">{project.description}</p>
                  </div>
                  
                  {project.objectives && project.objectives.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Objectives</p>
                      <ul className="space-y-1">
                        {project.objectives.map((obj, index) => (
                          <li key={index} className="flex items-start gap-2 text-gray-900">
                            <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </ProjectInfoCard>

                {/* Geographic Details */}
                <ProjectInfoCard title="Geographic Details" icon={MapPin}>
                  <InfoRow label="State" value={project.state} />
                  <InfoRow label="District" value={project.district} />
                  {project.block && <InfoRow label="Block" value={project.block} />}
                  {project.villages_covered && project.villages_covered.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Villages Covered</p>
                      <div className="flex flex-wrap gap-2">
                        {project.villages_covered.map((village, index) => (
                          <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                            {village}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </ProjectInfoCard>

                {/* Budget & Funding */}
                <ProjectInfoCard title="Budget & Funding" icon={DollarSign}>
                  <InfoRow label="Budget Allocated" value={formatCurrency(project.budget_allocated)} />
                  <InfoRow label="Budget Utilized" value={formatCurrency(project.budget_utilized || 0)} />
                  <InfoRow 
                    label="Budget Remaining" 
                    value={formatCurrency((project.budget_allocated || 0) - (project.budget_utilized || 0))} 
                  />
                  {project.funding_source && <InfoRow label="Funding Source" value={project.funding_source} />}
                  
                  <div className="pt-2">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Utilization</span>
                      <span className="font-medium text-gray-900">{(project.budget_utilization_percentage || 0).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-blue-600 h-3 rounded-full transition-all"
                        style={{ width: `${Math.min(project.budget_utilization_percentage || 0, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </ProjectInfoCard>

                {/* Timeline */}
                <ProjectInfoCard title="Timeline" icon={Calendar}>
                  <InfoRow label="Start Date" value={formatDate(project.start_date)} />
                  <InfoRow label="End Date" value={formatDate(project.end_date)} />
                  {project.actual_start_date && <InfoRow label="Actual Start Date" value={formatDate(project.actual_start_date)} />}
                  {project.actual_end_date && <InfoRow label="Actual End Date" value={formatDate(project.actual_end_date)} />}
                  <InfoRow label="Duration" value={`${project.duration_months || 0} months`} />
                  {project.status === 'active' && getDaysRemaining(project.end_date) > 0 && (
                    <InfoRow label="Days Remaining" value={getDaysRemaining(project.end_date)} />
                  )}
                </ProjectInfoCard>

                {/* Beneficiary Details */}
                <ProjectInfoCard title="Beneficiary Details" icon={Users}>
                  <InfoRow label="Target Beneficiaries" value={project.target_beneficiaries} />
                  <InfoRow label="Enrolled Beneficiaries" value={project.enrolled_beneficiaries || 0} />
                  
                  <div className="pt-2">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Enrollment Progress</span>
                      <span className="font-medium text-gray-900">{(project.enrollment_percentage || 0).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-purple-600 h-3 rounded-full transition-all"
                        style={{ width: `${Math.min(project.enrollment_percentage || 0, 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {project.eligible_criteria && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                        Eligibility Criteria
                      </summary>
                      <div className="mt-2 space-y-1 text-sm">
                        {project.eligible_criteria.min_age && project.eligible_criteria.max_age && (
                          <p className="text-gray-600">
                            Age Range: {project.eligible_criteria.min_age} - {project.eligible_criteria.max_age} years
                          </p>
                        )}
                        {project.eligible_criteria.education_level && (
                          <p className="text-gray-600">
                            Education: {project.eligible_criteria.education_level}
                          </p>
                        )}
                        {project.eligible_criteria.income_threshold && (
                          <p className="text-gray-600">
                            Income Threshold: ₹{project.eligible_criteria.income_threshold.toLocaleString('en-IN')}
                          </p>
                        )}
                        {project.eligible_criteria.other_criteria && project.eligible_criteria.other_criteria.length > 0 && (
                          <div>
                            <p className="text-gray-600 font-medium mb-1">Other Criteria:</p>
                            <ul className="list-disc list-inside pl-2">
                              {project.eligible_criteria.other_criteria.map((criterion, index) => (
                                <li key={index} className="text-gray-600">{criterion}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </details>
                  )}
                </ProjectInfoCard>

                {/* Management Details */}
                <ProjectInfoCard title="Management Details" icon={Building2}>
                  {project.project_manager_name && <InfoRow label="Project Manager" value={project.project_manager_name} />}
                  {project.implementing_agency && <InfoRow label="Implementing Agency" value={project.implementing_agency} />}
                  
                  {project.contact_person && (project.contact_person.name || project.contact_person.phone || project.contact_person.email) && (
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Contact Person</p>
                      <div className="space-y-1">
                        {project.contact_person.name && (
                          <p className="text-gray-900">{project.contact_person.name}</p>
                        )}
                        {project.contact_person.phone && (
                          <a href={`tel:${project.contact_person.phone}`} className="flex items-center gap-2 text-blue-600 hover:text-blue-700">
                            <Phone className="w-4 h-4" />
                            {project.contact_person.phone}
                          </a>
                        )}
                        {project.contact_person.email && (
                          <a href={`mailto:${project.contact_person.email}`} className="flex items-center gap-2 text-blue-600 hover:text-blue-700">
                            <Mail className="w-4 h-4" />
                            {project.contact_person.email}
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </ProjectInfoCard>

                {/* Tags */}
                {project.tags && project.tags.length > 0 && (
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Tags</h3>
                    <div className="flex flex-wrap gap-2">
                      {project.tags.map((tag, index) => (
                        <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Milestones Tab */}
            {activeTab === 'milestones' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Project Milestones</h2>
                  {canEdit() && (
                    <button
                      onClick={() => {
                        setEditingMilestone(null);
                        setShowMilestoneModal(true);
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Milestone
                    </button>
                  )}
                </div>

                {(!project.milestones || project.milestones.length === 0) ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <Target className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 mb-4">No milestones added yet</p>
                    {canEdit() && (
                      <button
                        onClick={() => {
                          setEditingMilestone(null);
                          setShowMilestoneModal(true);
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Add First Milestone
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {project.milestones
                      .sort((a, b) => new Date(a.target_date) - new Date(b.target_date))
                      .map((milestone, index) => (
                        <div key={index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold text-gray-900 mb-1">{milestone.name}</h3>
                              {milestone.description && (
                                <p className="text-gray-600 text-sm mb-2">{milestone.description}</p>
                              )}
                              <div className="flex flex-wrap gap-2 items-center">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${getMilestoneStatusColor(milestone.status)}`}>
                                  {milestone.status.replace(/_/g, ' ').toUpperCase()}
                                </span>
                                <span className="text-sm text-gray-600">
                                  Target: {formatDate(milestone.target_date)}
                                </span>
                                {milestone.completion_date && (
                                  <span className="text-sm text-green-600">
                                    Completed: {formatDate(milestone.completion_date)}
                                  </span>
                                )}
                              </div>
                            </div>
                            {canEdit() && (
                              <button
                                onClick={() => {
                                  setEditingMilestone(milestone);
                                  setShowMilestoneModal(true);
                                }}
                                className="ml-4 p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {/* Progress Bar */}
                          <div className="mb-2">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-gray-600">Progress</span>
                              <span className="font-medium text-gray-900">{milestone.completion_percentage || 0}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full transition-all ${
                                  milestone.status === 'completed' ? 'bg-green-600' :
                                  milestone.status === 'in_progress' ? 'bg-blue-600' :
                                  milestone.status === 'missed' ? 'bg-red-600' : 'bg-gray-400'
                                }`}
                                style={{ width: `${Math.min(milestone.completion_percentage || 0, 100)}%` }}
                              ></div>
                            </div>
                          </div>

                          {milestone.notes && (
                            <p className="text-sm text-gray-600 mt-2 italic">Notes: {milestone.notes}</p>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* Beneficiaries Tab */}
            {activeTab === 'beneficiaries' && (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">Beneficiary enrollment will be implemented in Phase 6</p>
                <p className="text-sm text-gray-500 mt-2">
                  Target: {project.target_beneficiaries} | Enrolled: {project.enrolled_beneficiaries || 0}
                </p>
              </div>
            )}

            {/* Financial Tab */}
            {activeTab === 'financial' && (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">Financial tracking will be implemented in Phase 7</p>
                <p className="text-sm text-gray-500 mt-2">
                  Allocated: {formatCurrency(project.budget_allocated)} | Utilized: {formatCurrency(project.budget_utilized || 0)}
                </p>
              </div>
            )}

            {/* Documents Tab */}
            {activeTab === 'documents' && (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">Project documents management</p>
                <p className="text-sm text-gray-500 mt-2">Upload and manage project-related documents</p>
              </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">Audit trail and activity history</p>
                <p className="text-sm text-gray-500 mt-2">
                  Created on {formatDate(project.created_at)} by {project.created_by || 'N/A'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Milestone Modal */}
      <MilestoneModal
        isOpen={showMilestoneModal}
        onClose={() => {
          setShowMilestoneModal(false);
          setEditingMilestone(null);
        }}
        onSubmit={editingMilestone ? handleUpdateMilestone : handleAddMilestone}
        milestone={editingMilestone}
        loading={milestoneLoading}
      />
    </Layout>
  );
};

export default ProjectDetails;
