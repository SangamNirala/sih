/**
 * Application Details Page
 * View and manage single application
 */

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, MessageSquare,
  CheckCircle, XCircle, Send, AlertTriangle
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import { useAuth } from '../contexts/AuthContext';
import { applicationsAPI } from '../services/api';

const ApplicationDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionModal, setActionModal] = useState({ show: false, type: null, notes: '' });

  useEffect(() => {
    fetchApplication();
  }, [id]);

  const fetchApplication = async () => {
    setLoading(true);
    try {
      const response = await applicationsAPI.getById(id);
      setApplication(response.application);
    } catch (error) {
      console.error('Error fetching application:', error);
      alert('Failed to load application details');
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return;

    try {
      setSubmitting(true);
      await applicationsAPI.addComment(id, comment);
      setComment('');
      fetchApplication();
      alert('Comment added successfully');
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    try {
      await applicationsAPI.approve(id, actionModal.notes);
      setActionModal({ show: false, type: null, notes: '' });
      fetchApplication();
      alert('Application approved successfully');
    } catch (error) {
      console.error('Error approving:', error);
      alert(error.response?.data?.detail || 'Failed to approve application');
    }
  };

  const handleReject = async () => {
    if (!actionModal.notes.trim()) {
      alert('Please provide rejection reason');
      return;
    }

    try {
      await applicationsAPI.reject(id, actionModal.notes);
      setActionModal({ show: false, type: null, notes: '' });
      fetchApplication();
      alert('Application rejected');
    } catch (error) {
      console.error('Error rejecting:', error);
      alert(error.response?.data?.detail || 'Failed to reject application');
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    try {
      await applicationsAPI.updateStatus(id, {
        workflow_status: newStatus,
        notes: actionModal.notes,
      });
      setActionModal({ show: false, type: null, notes: '' });
      fetchApplication();
      alert('Status updated successfully');
    } catch (error) {
      console.error('Error updating status:', error);
      alert(error.response?.data?.detail || 'Failed to update status');
    }
  };

  const canApprove = () => {
    return ['central_admin', 'state_officer'].includes(user?.role);
  };

  const canReject = () => {
    return ['central_admin', 'state_officer', 'district_officer'].includes(user?.role);
  };

  const canVerify = () => {
    return ['central_admin', 'field_worker'].includes(user?.role);
  };

  const getStatusBadge = (status) => {
    const badges = {
      submitted: { color: 'bg-gray-100 text-gray-800', label: 'Submitted' },
      ai_eligible: { color: 'bg-green-100 text-green-800', label: 'AI Eligible' },
      ai_rejected: { color: 'bg-red-100 text-red-800', label: 'AI Rejected' },
      field_verification: { color: 'bg-purple-100 text-purple-800', label: 'Field Verification' },
      district_review: { color: 'bg-orange-100 text-orange-800', label: 'District Review' },
      state_approval: { color: 'bg-yellow-100 text-yellow-800', label: 'State Approval' },
      approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
      rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
    };
    return badges[status] || badges.submitted;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (!application) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Application not found</p>
          <Link to="/applications" className="text-blue-600 hover:text-blue-800">
            Back to Applications
          </Link>
        </div>
      </Layout>
    );
  }

  const badge = getStatusBadge(application.workflow_status);

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/applications"
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Applications
          </Link>

          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Application Details
              </h1>
              <p className="text-gray-600">ID: {application.application_id}</p>
            </div>

            <span className={`px-4 py-2 rounded-full text-sm font-medium ${badge.color}`}>
              {badge.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Application Info */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Application Information</h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-600">Beneficiary Name</label>
                  <p className="font-medium">{application.beneficiary_name}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Phone</label>
                  <p className="font-medium">{application.beneficiary_phone}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Project Name</label>
                  <p className="font-medium">{application.project_name}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Project Category</label>
                  <p className="font-medium capitalize">{application.project_category.replace('_', ' ')}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">District</label>
                  <p className="font-medium">{application.beneficiary_district}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">State</label>
                  <p className="font-medium">{application.beneficiary_state}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Submitted On</label>
                  <p className="font-medium">
                    {new Date(application.submitted_at).toLocaleString()}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Last Updated</label>
                  <p className="font-medium">
                    {new Date(application.last_updated).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* AI Screening Results */}
            {application.ai_screening_result && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold mb-4">AI Screening Results</h2>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <span className="font-medium">Eligibility Score</span>
                    <span className="text-2xl font-bold text-blue-600">
                      {application.ai_screening_result.score}/100
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <span className="font-medium">Status</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      application.ai_screening_result.eligible
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {application.ai_screening_result.eligible ? 'Eligible' : 'Not Eligible'}
                    </span>
                  </div>

                  <div>
                    <label className="text-sm text-gray-600 font-medium">Reasoning:</label>
                    <p className="text-sm text-gray-700 mt-1">
                      {application.ai_screening_result.reasoning}
                    </p>
                  </div>

                  {application.ai_screening_result.flags && application.ai_screening_result.flags.length > 0 && (
                    <div>
                      <label className="text-sm text-gray-600 font-medium">Flags:</label>
                      <ul className="mt-1 space-y-1">
                        {application.ai_screening_result.flags.map((flag, index) => (
                          <li key={index} className="text-sm text-red-600 flex items-start">
                            <AlertTriangle className="w-4 h-4 mr-1 mt-0.5" />
                            {flag}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Comments */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <MessageSquare className="w-5 h-5 mr-2" />
                Comments
              </h2>

              {/* Comment List */}
              <div className="space-y-4 mb-4 max-h-96 overflow-y-auto">
                {application.comments && application.comments.length > 0 ? (
                  application.comments.map((comment) => (
                    <div key={comment.comment_id} className="border-l-4 border-blue-500 pl-4 py-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-medium text-gray-900">{comment.user_name}</span>
                            <span className="text-xs text-gray-500">
                              ({comment.user_role.replace('_', ' ')})
                            </span>
                          </div>
                          <p className="text-sm text-gray-700">{comment.comment}</p>
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(comment.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-4">No comments yet</p>
                )}
              </div>

              {/* Add Comment */}
              <div className="border-t pt-4">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={handleAddComment}
                  disabled={submitting || !comment.trim()}
                  className="mt-2 flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitting ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Actions */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold mb-4">Actions</h2>

              <div className="space-y-3">
                {canVerify() && application.workflow_status === 'ai_eligible' && (
                  <button
                    onClick={() => setActionModal({ show: true, type: 'verify', notes: '' })}
                    className="w-full flex items-center justify-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark as Verified
                  </button>
                )}

                {canApprove() && application.workflow_status === 'district_review' && (
                  <button
                    onClick={() => setActionModal({ show: true, type: 'approve', notes: '' })}
                    className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve Application
                  </button>
                )}

                {canReject() && !['rejected', 'approved', 'active'].includes(application.workflow_status) && (
                  <button
                    onClick={() => setActionModal({ show: true, type: 'reject', notes: '' })}
                    className="w-full flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject Application
                  </button>
                )}
              </div>
            </div>

            {/* Status Timeline */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-semibold mb-4">Status History</h2>

              <div className="space-y-4">
                {application.status_history && application.status_history.map((entry, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-2 h-2 mt-2 bg-blue-600 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 capitalize">
                        {entry.status.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-gray-500">
                        by {entry.changed_by_name} ({entry.changed_by_role.replace('_', ' ')})
                      </p>
                      {entry.notes && (
                        <p className="text-xs text-gray-600 mt-1">{entry.notes}</p>
                      )}
                      <p className="text-xs text-gray-400">
                        {new Date(entry.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Action Modal */}
        {actionModal.show && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-lg font-semibold mb-4">
                {actionModal.type === 'approve' && 'Approve Application'}
                {actionModal.type === 'reject' && 'Reject Application'}
                {actionModal.type === 'verify' && 'Verify Application'}
              </h3>

              <textarea
                value={actionModal.notes}
                onChange={(e) => setActionModal({ ...actionModal, notes: e.target.value })}
                placeholder={actionModal.type === 'reject' ? 'Rejection reason (required)' : 'Add notes (optional)'}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />

              <div className="mt-4 flex space-x-3">
                <button
                  onClick={() => setActionModal({ show: false, type: null, notes: '' })}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (actionModal.type === 'approve') handleApprove();
                    else if (actionModal.type === 'reject') handleReject();
                    else if (actionModal.type === 'verify') handleUpdateStatus('field_verification');
                  }}
                  className={`flex-1 px-4 py-2 text-white rounded-lg ${
                    actionModal.type === 'reject'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ApplicationDetails;
