import React, { useState } from 'react';
import { X, Download } from 'lucide-react';

const ExportDialog = ({ isOpen, onClose, onExport, totalCount, selectedCount, filters }) => {
  const [format, setFormat] = useState('excel');
  const [exportType, setExportType] = useState('all'); // 'all', 'filtered', 'selected'
  const [exporting, setExporting] = useState(false);

  if (!isOpen) return null;

  const handleExport = async () => {
    setExporting(true);
    try {
      await onExport(format, exportType, filters);
      onClose();
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">Export Beneficiaries</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Export Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              What to export?
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="all"
                  checked={exportType === 'all'}
                  onChange={(e) => setExportType(e.target.value)}
                  className="mr-2"
                />
                <span className="text-sm">
                  All Beneficiaries <span className="text-gray-500">({totalCount} records)</span>
                </span>
              </label>

              {Object.keys(filters).some(key => filters[key]) && (
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="filtered"
                    checked={exportType === 'filtered'}
                    onChange={(e) => setExportType(e.target.value)}
                    className="mr-2"
                  />
                  <span className="text-sm">
                    Filtered Results <span className="text-gray-500">(current filters applied)</span>
                  </span>
                </label>
              )}

              {selectedCount > 0 && (
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="selected"
                    checked={exportType === 'selected'}
                    onChange={(e) => setExportType(e.target.value)}
                    className="mr-2"
                  />
                  <span className="text-sm">
                    Selected Only <span className="text-gray-500">({selectedCount} selected)</span>
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Export Format
            </label>
            <div className="flex space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="excel"
                  checked={format === 'excel'}
                  onChange={(e) => setFormat(e.target.value)}
                  className="mr-2"
                />
                <span className="text-sm">Excel (.xlsx)</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="csv"
                  checked={format === 'csv'}
                  onChange={(e) => setFormat(e.target.value)}
                  className="mr-2"
                />
                <span className="text-sm">CSV (.csv)</span>
              </label>
            </div>
          </div>

          {/* Preview Info */}
          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-800">
              <strong>Export will include:</strong> Beneficiary ID, Name, Contact, Address, SC Details,
              Eligibility Info, Verification Status, and Registration Date
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-2 p-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            disabled={exporting}
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center"
            disabled={exporting}
          >
            {exporting ? (
              'Exporting...'
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export Now
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportDialog;