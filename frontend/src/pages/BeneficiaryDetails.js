/**
 * Beneficiary Details Page
 * View complete beneficiary information with tabs
 */

import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, User, FileText, Briefcase, Upload, History, 
  Edit, CheckCircle, XCircle, MapPin, Phone, Mail, Calendar,
  RefreshCw, Shield, Lightbulb
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import { useAuth } from '../contexts/AuthContext';
import { beneficiariesAPI, aiAPI } from '../services/api';
import AIAssessmentCard from '../components/beneficiary/AIAssessmentCard';
import ProjectRecommendationsTab from '../components/beneficiary/ProjectRecommendationsTab';
import FraudDetectionCard from '../components/beneficiary/FraudDetectionCard';

const BeneficiaryDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [beneficiary, setBeneficiary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('personal');
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verificationData, setVerificationData] = useState({
    verification_status: '',
    verification_notes: ''
  });

  useEffect(() => {
    fetchBeneficiary();
  }, [id]);

  const fetchBeneficiary = async () => {
    setLoading(true);
    try {
      const response = await beneficiariesAPI.getById(id);
      setBeneficiary(response.beneficiary);
    } catch (error) {
      console.error('Error fetching beneficiary:', error);
      alert('Failed to load beneficiary details');
    } finally {
      setLoading(false);
    }
  };

  const calculateAge = (dob) => {
    if (!dob) return 'N/A';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-100 text-green-800 border-green-200',
      inactive: 'bg-gray-100 text-gray-800 border-gray-200',
      completed: 'bg-blue-100 text-blue-800 border-blue-200'
    };
    return (
      <span className={`px-3 py-1 text-sm font-medium rounded-full border ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getVerificationBadge = (verification_status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      verified: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200'
    };
    const icons = {
      pending: '⏳',
      verified: '✅',
      rejected: '❌'
    };
    return (
      <span className={`px-3 py-1 text-sm font-medium rounded-full border ${styles[verification_status] || 'bg-gray-100 text-gray-800'}`}>
        {icons[verification_status]} {verification_status.charAt(0).toUpperCase() + verification_status.slice(1)}
      </span>
    );
  };

  const canEdit = () => {
    return ['central_admin', 'state_officer', 'district_officer', 'field_worker'].includes(user?.role);
  };

  const canVerify = () => {
    return ['central_admin', 'state_officer', 'district_officer'].includes(user?.role);
  };

  const handleVerify = async () => {
    if (!verificationData.verification_status) {
      alert('Please select verification status');
      return;
    }

    try {
      await beneficiariesAPI.verify(id, verificationData);
      alert(`Beneficiary ${verificationData.verification_status} successfully!`);
      setShowVerifyModal(false);
      fetchBeneficiary();
    } catch (error) {
      console.error('Verification error:', error);
      alert(error.response?.data?.detail || 'Failed to verify beneficiary');
    }
  };

  const [reassessing, setReassessing] = useState(false);

  const handleReassess = async () => {
    try {
      setReassessing(true);
      const response = await aiAPI.reassess(id);
      
      // Update beneficiary with new assessment
      setBeneficiary(prev => ({
        ...prev,
        ai_analysis: response.assessment,
        ai_eligibility_score: response.assessment.score,
      }));
      
      alert('AI reassessment completed successfully');
    } catch (error) {
      console.error('Reassess error:', error);
      alert(error.response?.data?.detail || 'Failed to reassess beneficiary');
    } finally {
      setReassessing(false);
    }
  };

  // Batch document verification
  const [batchVerifying, setBatchVerifying] = useState(false);

  const handleBatchVerify = async () => {
    try {
      setBatchVerifying(true);
      const response = await aiAPI.batchVerifyDocuments(id);
      
      const message = `Batch verification completed!\n\nTotal: ${response.summary.total_documents}\nVerified: ${response.summary.verified}\nFlagged: ${response.summary.flagged}\nErrors: ${response.summary.errors}`;
      alert(message);
      
      // Refresh beneficiary data
      fetchBeneficiary();
    } catch (error) {
      console.error('Batch verification error:', error);
      alert(error.response?.data?.detail || 'Failed to verify documents');
    } finally {
      setBatchVerifying(false);
    }
  };

  const tabs = [
    { id: 'personal', label: 'Personal Info', icon: User },
    { id: 'sc_category', label: 'SC Category', icon: FileText },
    { id: 'eligibility', label: 'Eligibility', icon: Briefcase },
    { id: 'ai_assessment', label: 'AI Assessment', icon: CheckCircle },
    { id: 'recommendations', label: 'Project Recommendations', icon: Lightbulb },
    { id: 'fraud_detection', label: 'Fraud Detection', icon: Shield },
    { id: 'documents', label: 'Documents', icon: Upload },
    { id: 'history', label: 'History', icon: History },
  ];

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (!beneficiary) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Beneficiary not found</p>
          <Link to="/beneficiaries" className="text-blue-600 hover:text-blue-800">
            Back to Beneficiaries
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/beneficiaries"
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Beneficiaries
          </Link>
          
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {beneficiary.personal_info?.name}
              </h1>
              <p className="text-gray-600">
                Beneficiary ID: {beneficiary.beneficiary_id}
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              {getVerificationBadge(beneficiary.verification_status)}
              {getStatusBadge(beneficiary.status)}
              {canEdit() && (
                <button className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </button>
              )}
              {canVerify() && beneficiary.verification_status === 'pending' && (
                <button 
                  onClick={() => setShowVerifyModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Verify
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="border-b border-gray-200">
            <div className="flex overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-5 h-5 mr-2" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-6">
            {/* Personal Info Tab */}
            {activeTab === 'personal' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex items-start space-x-3">
                      <User className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Full Name</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.personal_info?.name || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <User className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Father's Name</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.personal_info?.father_name || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Calendar className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Date of Birth</p>
                        <p className="text-base font-medium text-gray-900">
                          {beneficiary.personal_info?.dob || 'N/A'} ({calculateAge(beneficiary.personal_info?.dob)} years)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <User className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Gender</p>
                        <p className="text-base font-medium text-gray-900 capitalize">{beneficiary.personal_info?.gender || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Phone className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Phone Number</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.personal_info?.phone || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Mail className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.personal_info?.email || 'Not Provided'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3 md:col-span-2">
                      <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Address</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.personal_info?.address || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">State</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.state || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">District</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.district || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SC Category Tab */}
            {activeTab === 'sc_category' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">SC Category Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex items-start space-x-3">
                      <FileText className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Certificate Number</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.sc_category_details?.certificate_number || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <FileText className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Issuing Authority</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.sc_category_details?.issuing_authority || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Calendar className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Validity Date</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.sc_category_details?.validity || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Eligibility Tab */}
            {activeTab === 'eligibility' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Eligibility Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex items-start space-x-3">
                      <Briefcase className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Annual Income</p>
                        <p className="text-base font-medium text-gray-900">{formatCurrency(beneficiary.eligibility_info?.income || 0)}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Briefcase className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Education Level</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.eligibility_info?.education || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <Briefcase className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Occupation</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.eligibility_info?.occupation || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <User className="w-5 h-5 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm text-gray-500">Family Size</p>
                        <p className="text-base font-medium text-gray-900">{beneficiary.eligibility_info?.family_size || 'N/A'} members</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Eligibility Score */}
                {beneficiary.ai_eligibility_score !== null && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-blue-900 mb-2">🤖 AI Eligibility Assessment</h4>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-blue-800">Eligibility Score:</span>
                      <span className="text-xl font-bold text-blue-900">{beneficiary.ai_eligibility_score}/100</span>
                    </div>
                    <div className="w-full bg-blue-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${beneficiary.ai_eligibility_score}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* AI Assessment Tab */}
            {activeTab === 'ai_assessment' && (
              <div className="space-y-6">
                {beneficiary.ai_analysis ? (
                  <>
                    <AIAssessmentCard assessment={beneficiary.ai_analysis} />
                    
                    {/* Reassess Button */}
                    {canEdit() && (
                      <div className="flex justify-center">
                        <button
                          onClick={handleReassess}
                          disabled={reassessing}
                          className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                        >
                          <RefreshCw className={`w-5 h-5 mr-2 ${reassessing ? 'animate-spin' : ''}`} />
                          {reassessing ? 'Reassessing...' : 'Reassess with AI'}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-12">
                    <div className="mb-4">
                      <XCircle className="w-16 h-16 text-gray-400 mx-auto" />
                    </div>
                    <p className="text-gray-600 mb-4">No AI assessment available yet.</p>
                    {canEdit() && (
                      <button
                        onClick={handleReassess}
                        disabled={reassessing}
                        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                      >
                        {reassessing ? 'Running Assessment...' : 'Run AI Assessment'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Project Recommendations Tab */}
            {activeTab === 'recommendations' && (
              <ProjectRecommendationsTab beneficiaryId={beneficiary.beneficiary_id} />
            )}

            {/* Fraud Detection Tab */}
            {activeTab === 'fraud_detection' && (
              <FraudDetectionCard beneficiaryId={beneficiary.beneficiary_id} />
            )}

            {/* Documents Tab */}
            {activeTab === 'documents' && (
              <div className="space-y-6">
                {/* Batch Verify Button */}
                {canEdit() && beneficiary.documents && beneficiary.documents.length > 0 && (
                  <div className="mb-4">
                    <button
                      onClick={handleBatchVerify}
                      disabled={batchVerifying}
                      className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 flex items-center"
                    >
                      <Shield className={`w-5 h-5 mr-2 ${batchVerifying ? 'animate-spin' : ''}`} />
                      {batchVerifying ? 'Verifying All Documents...' : 'Verify All Documents with AI'}
                    </button>
                  </div>
                )}
                
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Uploaded Documents</h3>
                  {beneficiary.documents && beneficiary.documents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {beneficiary.documents.map((docId, index) => (
                        <div key={index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <FileText className="w-8 h-8 text-blue-600" />
                              <div>
                                <p className="text-sm font-medium text-gray-900">Document {index + 1}</p>
                                <p className="text-xs text-gray-500">ID: {docId.slice(0, 12)}...</p>
                              </div>
                            </div>
                            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                              View
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600 text-center py-8">No documents uploaded yet</p>
                  )}
                </div>
              </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Activity Timeline</h3>
                  <div className="space-y-4">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-2 h-2 mt-2 bg-blue-600 rounded-full"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">Beneficiary Registered</p>
                        <p className="text-xs text-gray-500">
                          {new Date(beneficiary.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {beneficiary.verification_status !== 'pending' && (
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0 w-2 h-2 mt-2 bg-green-600 rounded-full"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            Verification: {beneficiary.verification_status.charAt(0).toUpperCase() + beneficiary.verification_status.slice(1)}
                          </p>
                          <p className="text-xs text-gray-500">Updated recently</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Verification Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Verify Beneficiary</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Verification Decision <span className="text-red-500">*</span>
                </label>
                <select
                  value={verificationData.verification_status}
                  onChange={(e) => setVerificationData(prev => ({ ...prev, verification_status: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Decision</option>
                  <option value="verified">✅ Approve (Verified)</option>
                  <option value="rejected">❌ Reject</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={verificationData.verification_notes}
                  onChange={(e) => setVerificationData(prev => ({ ...prev, verification_notes: e.target.value }))}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Add any comments or reasons..."
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => setShowVerifyModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleVerify}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Submit Verification
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default BeneficiaryDetails;
