import React, { useState, useEffect } from 'react';
import { X, Download, ZoomIn, ZoomOut, CheckCircle, Trash2 } from 'lucide-react';

const DocumentPreviewModal = ({ document: documentData, isOpen, onClose, onDownload, onDelete, onVerify, canVerify }) => {
  const [zoom, setZoom] = useState(100);

  // Reset zoom when modal opens
  useEffect(() => {
    if (isOpen) {
      setZoom(100);
    }
  }, [isOpen]);

  // Close on ESC key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      window.document.addEventListener('keydown', handleEsc);
    }

    return () => {
      window.document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !documentData) return null;

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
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

  // Format file size
  const formatFileSize = (bytes) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const badges = {
      verified: { color: 'bg-green-100 text-green-800', label: 'Verified' },
      pending: { color: 'bg-orange-100 text-orange-800', label: 'Pending' },
      flagged: { color: 'bg-yellow-100 text-yellow-800', label: 'Flagged' },
      rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
    };
    return badges[status] || badges.pending;
  };

  const statusBadge = getStatusBadge(documentData.ai_verification_status);
  const previewUrl = `/api/documents/${documentData.document_id}/preview`;
  const isImage = documentData.mime_type?.includes('image');
  const isPDF = documentData.mime_type?.includes('pdf');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-gray-900">
              {getDocumentTypeLabel(documentData.document_type)}
            </h2>
            <p className="text-sm text-gray-600">{documentData.file_name}</p>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Status Badge */}
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadge.color}`}>
              {statusBadge.label}
            </span>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Preview Area */}
          <div className="flex-1 p-4 overflow-auto bg-gray-50">
            {isImage && (
              <div className="flex items-center justify-center h-full">
                <img
                  src={previewUrl}
                  alt={documentData.file_name}
                  style={{ transform: `scale(${zoom / 100})` }}
                  className="max-w-full transition-transform"
                />
              </div>
            )}

            {isPDF && (
              <iframe
                src={previewUrl}
                className="w-full h-full border-0"
                title={documentData.file_name}
              />
            )}

            {!isImage && !isPDF && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <p className="text-gray-600 mb-4">Preview not available for this file type</p>
                  <button
                    onClick={() => onDownload(documentData)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Download to View
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="w-80 border-l p-4 overflow-auto bg-white">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Document Details</h3>
            
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500">File Name</label>
                <p className="text-sm text-gray-900 break-all">{documentData.file_name}</p>
              </div>

              <div>
                <label className="text-xs text-gray-500">File Size</label>
                <p className="text-sm text-gray-900">{formatFileSize(documentData.file_size)}</p>
              </div>

              <div>
                <label className="text-xs text-gray-500">Type</label>
                <p className="text-sm text-gray-900">{documentData.mime_type}</p>
              </div>

              <div>
                <label className="text-xs text-gray-500">Uploaded</label>
                <p className="text-sm text-gray-900">{formatDate(documentData.uploaded_at)}</p>
              </div>

              {documentData.verified_at && (
                <div>
                  <label className="text-xs text-gray-500">Verified</label>
                  <p className="text-sm text-gray-900">{formatDate(documentData.verified_at)}</p>
                </div>
              )}

              {documentData.ai_confidence_score && (
                <div>
                  <label className="text-xs text-gray-500">AI Confidence</label>
                  <p className="text-sm text-gray-900">{(documentData.ai_confidence_score * 100).toFixed(1)}%</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-6 space-y-2">
              {/* Zoom Controls (for images) */}
              {isImage && (
                <div className="flex items-center space-x-2 mb-4">
                  <button
                    onClick={() => setZoom(Math.max(50, zoom - 25))}
                    className="p-2 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                    disabled={zoom <= 50}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-gray-600 flex-1 text-center">{zoom}%</span>
                  <button
                    onClick={() => setZoom(Math.min(200, zoom + 25))}
                    className="p-2 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                    disabled={zoom >= 200}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Download */}
              <button
                onClick={() => onDownload(documentData)}
                className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </button>

              {/* Verify */}
              {canVerify && documentData.ai_verification_status === 'pending' && (
                <button
                  onClick={() => {
                    onVerify(documentData);
                    onClose();
                  }}
                  className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Verify Document
                </button>
              )}

              {/* Delete */}
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to delete this document?')) {
                    onDelete(documentData);
                    onClose();
                  }
                }}
                className="w-full flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentPreviewModal;