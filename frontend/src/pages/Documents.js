/**
 * Documents Page
 * Document management and upload
 */

import React, { useState, useEffect } from 'react';
import { UploadCloud, Filter, X, Search, FileText, AlertCircle } from 'lucide-react';
import Layout from '../components/layout/Layout';
import { documentsAPI, beneficiariesAPI, aiAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import DocumentCard from '../components/documents/DocumentCard';
import DocumentUploader from '../components/documents/DocumentUploader';
import DocumentPreviewModal from '../components/documents/DocumentPreviewModal';
import DocumentVerifyDialog from '../components/documents/DocumentVerifyDialog';
import DocumentVerificationCard from '../components/documents/DocumentVerificationCard';

const Documents = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Upload section state
  const [showUploader, setShowUploader] = useState(false);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState('');
  const [selectedDocType, setSelectedDocType] = useState('sc_certificate');
  const [documentTypes, setDocumentTypes] = useState([]);
  const [beneficiarySearch, setBeneficiarySearch] = useState('');
  
  // Filters state
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    beneficiary_id: '',
    document_type: '',
    verification_status: '',
  });
  
  // Pagination state
  const [pagination, setPagination] = useState({
    skip: 0,
    limit: 12,
    total: 0,
  });
  
  // Modal state
  const [previewDocument, setPreviewDocument] = useState(null);
  const [verifyDocument, setVerifyDocument] = useState(null);
  
  // AI Verification state
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [verification, setVerification] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  // Check if user can verify documents
  const canVerify = ['central_admin', 'state_officer', 'district_officer', 'field_worker'].includes(user?.role);

  // Fetch beneficiaries for dropdown
  useEffect(() => {
    const fetchBeneficiaries = async () => {
      try {
        const data = await beneficiariesAPI.list({ limit: 100 });
        setBeneficiaries(data.beneficiaries);
      } catch (err) {
        console.error('Error fetching beneficiaries:', err);
      }
    };
    fetchBeneficiaries();
  }, []);

  // Fetch document types
  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const data = await documentsAPI.getTypes();
        setDocumentTypes(data.document_types);
      } catch (err) {
        console.error('Error fetching document types:', err);
      }
    };
    fetchTypes();
  }, []);

  // Fetch documents
  const fetchDocuments = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        ...filters,
        skip: pagination.skip,
        limit: pagination.limit,
      };
      
      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (!params[key]) delete params[key];
      });
      
      const data = await documentsAPI.list(params);
      setDocuments(data.documents);
      setPagination(prev => ({ ...prev, total: data.total }));
    } catch (err) {
      let errorMessage = 'Failed to load documents';
      if (err.response?.data?.detail) {
        const detail = err.response.data.detail;
        // Ensure error is always a string
        if (typeof detail === 'string') {
          errorMessage = detail;
        } else if (typeof detail === 'object' && detail !== null) {
          errorMessage = detail.msg || JSON.stringify(detail);
        } else {
          errorMessage = String(detail);
        }
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [filters, pagination.skip, pagination.limit]);

  // Handle upload
  const handleUpload = async (formData, onProgress) => {
    const result = await documentsAPI.upload(formData, onProgress);
    await fetchDocuments();
    setShowUploader(false);
    return result;
  };

  // Handle download
  const handleDownload = async (document) => {
    try {
      const blob = await documentsAPI.download(document.document_id);
      const url = window.URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.file_name;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download document');
    }
  };

  // Handle delete
  const handleDelete = async (document) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      await documentsAPI.delete(document.document_id);
      await fetchDocuments();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete document');
    }
  };

  // Handle verify
  const handleVerifySubmit = async (data) => {
    try {
      await documentsAPI.verify(verifyDocument.document_id, data);
      await fetchDocuments();
      setVerifyDocument(null);
    } catch (err) {
      throw err;
    }
  };

  // Handle AI document verification
  const handleVerifyDocument = async (document) => {
    try {
      setVerifying(true);
      setSelectedDocument(document);
      
      const response = await aiAPI.verifyDocument(document.document_id, true);
      setVerification(response.verification);
      setShowVerificationModal(true);
      
      // Refresh document list to show updated verification status
      await fetchDocuments();
    } catch (error) {
      console.error('Verification error:', error);
      alert(error.response?.data?.detail || 'Failed to verify document');
    } finally {
      setVerifying(false);
    }
  };

  // Apply filters
  const applyFilters = () => {
    setPagination(prev => ({ ...prev, skip: 0 }));
    fetchDocuments();
  };

  // Clear filters
  const clearFilters = () => {
    setFilters({
      beneficiary_id: '',
      document_type: '',
      verification_status: '',
    });
    setPagination(prev => ({ ...prev, skip: 0 }));
  };

  // Filtered beneficiaries for dropdown
  const filteredBeneficiaries = beneficiaries.filter(b =>
    b.personal_info?.name?.toLowerCase().includes(beneficiarySearch.toLowerCase()) ||
    b.beneficiary_id.includes(beneficiarySearch)
  );

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Documents</h1>
            <p className="text-gray-600">Manage and verify beneficiary documents</p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
            >
              <Filter className="w-5 h-5 mr-2" />
              {showFilters ? 'Hide Filters' : 'Filters'}
            </button>
            <button
              onClick={() => setShowUploader(!showUploader)}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <UploadCloud className="w-5 h-5 mr-2" />
              {showUploader ? 'Hide Uploader' : 'Upload Document'}
            </button>
          </div>
        </div>

        {/* Upload Section */}
        {showUploader && (
          <div className="bg-white border rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload New Document</h3>
            <div className="space-y-4">
              {/* Beneficiary Selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Beneficiary *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search beneficiary by name or ID..."
                    value={beneficiarySearch}
                    onChange={(e) => setBeneficiarySearch(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {beneficiarySearch && (
                    <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-auto">
                      {filteredBeneficiaries.length > 0 ? (
                        filteredBeneficiaries.map((b) => (
                          <button
                            key={b.beneficiary_id}
                            onClick={() => {
                              setSelectedBeneficiary(b.beneficiary_id);
                              setBeneficiarySearch(b.personal_info?.name || b.beneficiary_id);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-blue-50 text-sm"
                          >
                            <p className="font-medium">{b.personal_info?.name}</p>
                            <p className="text-xs text-gray-500">{b.beneficiary_id}</p>
                          </button>
                        ))
                      ) : (
                        <p className="px-4 py-2 text-sm text-gray-500">No beneficiaries found</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Document Type Selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Type *
                </label>
                <select
                  value={selectedDocType}
                  onChange={(e) => setSelectedDocType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {documentTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* File Uploader */}
              {selectedBeneficiary && (
                <DocumentUploader
                  beneficiaryId={selectedBeneficiary}
                  documentType={selectedDocType}
                  onUpload={handleUpload}
                />
              )}
              
              {!selectedBeneficiary && (
                <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                  <p className="text-gray-600">Please select a beneficiary to upload documents</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Filters Panel */}
        {showFilters && (
          <div className="bg-white border rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
              <button
                onClick={() => setShowFilters(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Beneficiary Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Beneficiary
                </label>
                <select
                  value={filters.beneficiary_id}
                  onChange={(e) => setFilters({ ...filters, beneficiary_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Beneficiaries</option>
                  {beneficiaries.map((b) => (
                    <option key={b.beneficiary_id} value={b.beneficiary_id}>
                      {b.personal_info?.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Document Type Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Type
                </label>
                <select
                  value={filters.document_type}
                  onChange={(e) => setFilters({ ...filters, document_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Types</option>
                  {documentTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Verification Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Verification Status
                </label>
                <select
                  value={filters.verification_status}
                  onChange={(e) => setFilters({ ...filters, verification_status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="flagged">Flagged</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 mt-4">
              <button
                onClick={clearFilters}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Clear Filters
              </button>
              <button
                onClick={applyFilters}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}

        {/* Documents Grid */}
        <div className="bg-white border rounded-lg p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Documents ({pagination.total})
            </h3>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading documents...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <p className="text-red-600">
                  {typeof error === 'string' ? error : JSON.stringify(error)}
                </p>
              </div>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No documents found</p>
              <button
                onClick={() => setShowUploader(true)}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Upload First Document
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {documents.map((doc) => (
                  <DocumentCard
                    key={doc.document_id}
                    document={doc}
                    onPreview={setPreviewDocument}
                    onDownload={handleDownload}
                    onDelete={handleDelete}
                    onVerify={setVerifyDocument}
                    onAIVerify={handleVerifyDocument}
                    canVerify={canVerify}
                    verifying={verifying && selectedDocument?.document_id === doc.document_id}
                  />
                ))}
              </div>

              {/* Pagination */}
              {pagination.total > pagination.limit && (
                <div className="flex items-center justify-between mt-6 pt-6 border-t">
                  <p className="text-sm text-gray-600">
                    Showing {pagination.skip + 1} to {Math.min(pagination.skip + pagination.limit, pagination.total)} of {pagination.total} documents
                  </p>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, skip: Math.max(0, prev.skip - prev.limit) }))}
                      disabled={pagination.skip === 0}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, skip: prev.skip + prev.limit }))}
                      disabled={pagination.skip + pagination.limit >= pagination.total}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      <DocumentPreviewModal
        document={previewDocument}
        isOpen={!!previewDocument}
        onClose={() => setPreviewDocument(null)}
        onDownload={handleDownload}
        onDelete={handleDelete}
        onVerify={setVerifyDocument}
        canVerify={canVerify}
      />

      {/* Verify Dialog */}
      <DocumentVerifyDialog
        document={verifyDocument}
        isOpen={!!verifyDocument}
        onClose={() => setVerifyDocument(null)}
        onSubmit={handleVerifySubmit}
      />

      {/* AI Verification Modal */}
      {showVerificationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">AI Verification Results</h2>
                <button
                  onClick={() => setShowVerificationModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              
              <DocumentVerificationCard 
                verification={verification}
                documentType={selectedDocument?.document_type}
              />
              
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowVerificationModal(false)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Documents;
