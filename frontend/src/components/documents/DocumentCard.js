import React from 'react';
import { FileText, Download, Eye, Trash2, CheckCircle, AlertCircle, Clock, Shield } from 'lucide-react';

const DocumentCard = ({ document, onPreview, onDownload, onDelete, onVerify, onAIVerify, canVerify, verifying }) => {
  // Get status badge color
  const getStatusBadge = (status) => {
    const badges = {
      verified: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Verified' },
      pending: { color: 'bg-orange-100 text-orange-800', icon: Clock, label: 'Pending' },
      flagged: { color: 'bg-yellow-100 text-yellow-800', icon: AlertCircle, label: 'Flagged' },
      rejected: { color: 'bg-red-100 text-red-800', icon: AlertCircle, label: 'Rejected' },
    };
    return badges[status] || badges.pending;
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Get document type label
  const getDocumentTypeLabel = (type) => {
    const labels = {
      sc_certificate: 'SC Certificate',
      income_proof: 'Income Proof',
      identity_proof: 'Identity Proof',
      address_proof: 'Address Proof',
      photo: 'Photo',
    };
    return labels[type] || type;
  };

  // Get file icon based on mime type
  const getFileIcon = () => {
    if (document.mime_type?.includes('image')) {
      return (
        <img
          src={`/api/documents/${document.document_id}/preview`}
          alt={document.file_name}
          className="w-full h-32 object-cover rounded-t-lg"
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
      );
    }
    return null;
  };

  const statusBadge = getStatusBadge(document.ai_verification_status);
  const StatusIcon = statusBadge.icon;

  return (
    <div className="bg-white border rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Thumbnail or Icon */}
      <div className="relative">
        {document.mime_type?.includes('image') ? (
          <>
            <img
              src={`/api/documents/${document.document_id}/preview`}
              alt={document.file_name}
              className="w-full h-32 object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextElementSibling.style.display = 'flex';
              }}
            />
            <div className="hidden w-full h-32 items-center justify-center bg-gray-100">
              <FileText className="h-12 w-12 text-gray-400" />
            </div>
          </>
        ) : (
          <div className="w-full h-32 flex items-center justify-center bg-gray-100">
            <FileText className="h-12 w-12 text-gray-400" />
          </div>
        )}

        {/* Status Badge */}
        <div className="absolute top-2 right-2">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusBadge.color}`}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {statusBadge.label}
          </span>
        </div>
      </div>

      {/* Document Info */}
      <div className="p-4">
        <h3 className="text-sm font-semibold text-gray-900 truncate mb-1">
          {getDocumentTypeLabel(document.document_type)}
        </h3>
        <p className="text-xs text-gray-600 truncate mb-2" title={document.file_name}>
          {document.file_name}
        </p>
        
        <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
          <span>{formatFileSize(document.file_size)}</span>
          <span>{formatDate(document.uploaded_at)}</span>
        </div>

        {/* Actions */}
        <div className="flex flex-col space-y-2">
          <div className="flex space-x-2">
            {/* Preview */}
            <button
              onClick={() => onPreview(document)}
              className="p-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
              title="Preview"
            >
              <Eye className="h-4 w-4" />
            </button>

            {/* Download */}
            <button
              onClick={() => onDownload(document)}
              className="p-1.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
              title="Download"
            >
              <Download className="h-4 w-4" />
            </button>

            {/* Verify (if user is officer and status is pending) */}
            {canVerify && document.ai_verification_status === 'pending' && (
              <button
                onClick={() => onVerify(document)}
                className="p-1.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                title="Verify"
              >
                <CheckCircle className="h-4 w-4" />
              </button>
            )}

            {/* Delete */}
            <button
              onClick={() => onDelete(document)}
              className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          
          {/* AI Verify Button */}
          {canVerify && onAIVerify && document.ai_verification_status !== 'verified' && (
            <button
              onClick={() => onAIVerify(document)}
              disabled={verifying}
              className="w-full px-3 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center transition-colors"
              title="Verify with AI"
            >
              <Shield className="w-3 h-3 mr-1" />
              {verifying ? 'Verifying...' : 'Verify with AI'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentCard;
