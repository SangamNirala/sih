import React, { useState, useEffect } from 'react';
import { UploadCloud, FileText, AlertCircle } from 'lucide-react';
import { documentsAPI } from '../../services/api';
import DocumentCard from './DocumentCard';
import DocumentUploader from './DocumentUploader';
import DocumentPreviewModal from './DocumentPreviewModal';
import DocumentVerifyDialog from './DocumentVerifyDialog';
import { useAuth } from '../../contexts/AuthContext';

const BeneficiaryDocumentsTab = ({ beneficiaryId }) => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showUploader, setShowUploader] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState('sc_certificate');
  const [documentTypes, setDocumentTypes] = useState([]);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [verifyDocument, setVerifyDocument] = useState(null);

  // Check if user can verify documents
  const canVerify = ['central_admin', 'state_officer', 'district_officer'].includes(user?.role);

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
      const data = await documentsAPI.getByBeneficiary(beneficiaryId);
      setDocuments(data.documents);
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
    if (beneficiaryId) {
      fetchDocuments();
    }
  }, [beneficiaryId]);

  // Handle upload
  const handleUpload = async (formData, onProgress) => {
    const result = await documentsAPI.upload(formData, onProgress);
    await fetchDocuments();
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
      alert('Failed to delete document');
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Loading documents...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-2" />
          <p className="text-red-600">
            {typeof error === 'string' ? error : JSON.stringify(error)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <div className="bg-white border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Upload New Document</h3>
          <button
            onClick={() => setShowUploader(!showUploader)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <UploadCloud className="h-4 w-4 mr-2" />
            {showUploader ? 'Hide Uploader' : 'Upload Document'}
          </button>
        </div>

        {showUploader && (
          <div className="space-y-4">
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
            <DocumentUploader
              beneficiaryId={beneficiaryId}
              documentType={selectedDocType}
              onUpload={handleUpload}
            />
          </div>
        )}
      </div>

      {/* Documents Grid */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Uploaded Documents ({documents.length})
        </h3>

        {documents.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-600">No documents uploaded yet</p>
            <button
              onClick={() => setShowUploader(true)}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Upload First Document
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <DocumentCard
                key={doc.document_id}
                document={doc}
                onPreview={setPreviewDocument}
                onDownload={handleDownload}
                onDelete={handleDelete}
                onVerify={setVerifyDocument}
                canVerify={canVerify}
              />
            ))}
          </div>
        )}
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
    </div>
  );
};

export default BeneficiaryDocumentsTab;