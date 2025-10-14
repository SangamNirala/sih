import React, { useState, useEffect } from 'react';
import { X, Filter } from 'lucide-react';
import { systemAPI } from '../../services/api';

const BeneficiaryFilters = ({ filters, onFilterChange, onApply, onClear, showFilters, onToggle }) => {
  const [enums, setEnums] = useState(null);
  const [localFilters, setLocalFilters] = useState(filters);

  useEffect(() => {
    const fetchEnums = async () => {
      try {
        const data = await systemAPI.getEnums();
        setEnums(data);
      } catch (error) {
        console.error('Error fetching enums:', error);
      }
    };
    fetchEnums();
  }, []);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleChange = (key, value) => {
    setLocalFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApply(localFilters);
  };

  const handleClear = () => {
    const clearedFilters = {
      search: '',
      state: '',
      district: '',
      status: '',
      verification_status: '',
      min_age: '',
      max_age: '',
      gender: '',
      min_score: 0,
      max_score: 100,
      has_documents: false,
      document_verified: false,
      created_from: '',
      created_to: '',
    };
    setLocalFilters(clearedFilters);
    onClear();
  };

  if (!showFilters) return null;

  return (
    <div className="bg-white border rounded-lg p-6 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <Filter className="h-5 w-5 mr-2" />
          Filters
        </h3>
        <button
          onClick={onToggle}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Basic Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
        {/* State */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
          <input
            type="text"
            value={localFilters.state || ''}
            onChange={(e) => handleChange('state', e.target.value)}
            placeholder="e.g., Maharashtra"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* District */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
          <input
            type="text"
            value={localFilters.district || ''}
            onChange={(e) => handleChange('district', e.target.value)}
            placeholder="e.g., Pune"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            value={localFilters.status || ''}
            onChange={(e) => handleChange('status', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All</option>
            {enums?.beneficiary_statuses?.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        {/* Verification Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Verification</label>
          <select
            value={localFilters.verification_status || ''}
            onChange={(e) => handleChange('verification_status', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All</option>
            {enums?.verification_statuses?.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Advanced Filters */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Advanced Filters</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Age Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Min Age</label>
            <input
              type="number"
              value={localFilters.min_age || ''}
              onChange={(e) => handleChange('min_age', e.target.value)}
              placeholder="18"
              min="18"
              max="60"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Age</label>
            <input
              type="number"
              value={localFilters.max_age || ''}
              onChange={(e) => handleChange('max_age', e.target.value)}
              placeholder="60"
              min="18"
              max="60"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
            <select
              value={localFilters.gender || ''}
              onChange={(e) => handleChange('gender', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Eligibility Score Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Min Score</label>
            <input
              type="number"
              value={localFilters.min_score || 0}
              onChange={(e) => handleChange('min_score', parseFloat(e.target.value) || 0)}
              placeholder="0"
              min="0"
              max="100"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Score</label>
            <input
              type="number"
              value={localFilters.max_score || 100}
              onChange={(e) => handleChange('max_score', parseFloat(e.target.value) || 100)}
              placeholder="100"
              min="0"
              max="100"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
            <input
              type="date"
              value={localFilters.created_from || ''}
              onChange={(e) => handleChange('created_from', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
            <input
              type="date"
              value={localFilters.created_to || ''}
              onChange={(e) => handleChange('created_to', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Checkboxes */}
        <div className="flex space-x-6 mt-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={localFilters.has_documents || false}
              onChange={(e) => handleChange('has_documents', e.target.checked)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700">Has Documents</span>
          </label>

          <label className="flex items-center">
            <input
              type="checkbox"
              checked={localFilters.document_verified || false}
              onChange={(e) => handleChange('document_verified', e.target.checked)}
              className="mr-2"
            />
            <span className="text-sm text-gray-700">All Documents Verified</span>
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-2 mt-6 pt-4 border-t">
        <button
          onClick={handleClear}
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          Clear All
        </button>
        <button
          onClick={handleApply}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Apply Filters
        </button>
      </div>
    </div>
  );
};

export default BeneficiaryFilters;
