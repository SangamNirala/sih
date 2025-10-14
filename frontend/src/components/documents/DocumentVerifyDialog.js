import React, { useState } from 'react';
import { X, CheckCircle } from 'lucide-react';

const DocumentVerifyDialog = ({ document, isOpen, onClose, onSubmit }) => {
  const [verificationStatus, setVerificationStatus] = useState('verified');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !document) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!notes.trim()) {
      alert('Please provide verification notes');
      return;
    }

    setSubmitting(true);

    try {
      await onSubmit({
        verification_status: verificationStatus,
        verification_notes: notes,
      });
      onClose();
    } catch (error) {
      console.error('Verification failed:', error);
      alert('Verification failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">Verify Document</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Document Info */}
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-900">
              {getDocumentTypeLabel(document.document_type)}
            </p>
            <p className="text-xs text-gray-600 mt-1">{document.file_name}</p>
          </div>

          {/* Verification Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Verification Status *
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="verified"
                  checked={verificationStatus === 'verified'}
                  onChange={(e) => setVerificationStatus(e.target.value)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-900">Verified</span>
                <span className="ml-2 text-xs text-gray-500">Document is authentic and valid</span>
              </label>

              <label className="flex items-center">
                <input
                  type="radio"
                  value="flagged"
                  checked={verificationStatus === 'flagged'}
                  onChange={(e) => setVerificationStatus(e.target.value)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-900">Flagged</span>
                <span className="ml-2 text-xs text-gray-500">Requires additional review</span>
              </label>

              <label className="flex items-center">
                <input
                  type="radio"
                  value="rejected"
                  checked={verificationStatus === 'rejected'}
                  onChange={(e) => setVerificationStatus(e.target.value)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-900">Rejected</span>
                <span className="ml-2 text-xs text-gray-500">Document is invalid or fake</span>
              </label>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Verification Notes *
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Provide details about the verification..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center"
              disabled={submitting}
            >
              {submitting ? (
                'Submitting...'
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Submit Verification
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DocumentVerifyDialog;