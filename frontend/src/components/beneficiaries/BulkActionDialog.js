import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';

const BulkActionDialog = ({ isOpen, action, count, onClose, onConfirm }) => {
  const [notes, setNotes] = useState('');
  const [confirming, setConfirming] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setConfirming(true);
    try {
      await onConfirm(notes);
      onClose();
    } catch (error) {
      console.error('Bulk action failed:', error);
      alert('Bulk action failed. Please try again.');
    } finally {
      setConfirming(false);
    }
  };

  const getActionDetails = () => {
    const actions = {
      verify: {
        title: 'Verify Beneficiaries',
        description: `Mark ${count} selected beneficiaries as verified`,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
      },
      reject: {
        title: 'Reject Beneficiaries',
        description: `Mark ${count} selected beneficiaries as rejected`,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
      },
      delete: {
        title: 'Delete Beneficiaries',
        description: `Set ${count} selected beneficiaries to inactive`,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
      },
      update_status: {
        title: 'Update Status',
        description: `Update status for ${count} selected beneficiaries`,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
      },
    };
    return actions[action] || actions.verify;
  };

  const actionDetails = getActionDetails();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">{actionDetails.title}</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Warning */}
          <div className={`p-4 rounded-lg border ${actionDetails.bgColor} ${actionDetails.borderColor}`}>
            <div className="flex items-start">
              <AlertTriangle className={`h-5 w-5 ${actionDetails.color} mr-3 mt-0.5`} />
              <div>
                <p className={`text-sm font-medium ${actionDetails.color}`}>
                  Confirm Bulk Action
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  {actionDetails.description}
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes {(action === 'verify' || action === 'reject') && '*'}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Provide reason for this action..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required={action === 'verify' || action === 'reject'}
            />
          </div>

          {/* Info */}
          <div className="text-xs text-gray-500">
            <p>• This action will be applied to {count} beneficiaries</p>
            <p>• All changes will be logged for audit</p>
            <p>• This action cannot be undone</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-2 p-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            disabled={confirming}
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            disabled={confirming || ((action === 'verify' || action === 'reject') && !notes.trim())}
          >
            {confirming ? 'Processing...' : 'Confirm Action'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkActionDialog;
