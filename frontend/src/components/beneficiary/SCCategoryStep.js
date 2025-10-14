import React from 'react';
import { FileText, Building, Calendar } from 'lucide-react';

const SCCategoryStep = ({ formData, setFormData, errors, setErrors }) => {
  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      sc_category_details: {
        ...prev.sc_category_details,
        [field]: value
      }
    }));
    
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-orange-50 border-l-4 border-orange-500 p-4 mb-6">
        <h3 className="text-lg font-semibold text-orange-900 mb-1">SC Category Details</h3>
        <p className="text-sm text-orange-700">
          SC certificate details are mandatory for eligibility under PM-AJAY GIA scheme
        </p>
      </div>

      {/* SC Certificate Number */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          SC Certificate Number <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={formData.sc_category_details.certificate_number}
            onChange={(e) => handleChange('certificate_number', e.target.value.toUpperCase())}
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent uppercase ${
              errors.certificate_number ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="MH/SC/2024/12345"
          />
        </div>
        <p className="mt-1 text-xs text-gray-500">Format: State/SC/Year/Number (e.g., MH/SC/2024/12345)</p>
        {errors.certificate_number && (
          <p className="mt-1 text-sm text-red-600">{errors.certificate_number}</p>
        )}
      </div>

      {/* Issuing Authority */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Issuing Authority <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <Building className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={formData.sc_category_details.issuing_authority}
            onChange={(e) => handleChange('issuing_authority', e.target.value)}
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent ${
              errors.issuing_authority ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="District Magistrate, District Name"
          />
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Name of the office/authority that issued the SC certificate
        </p>
        {errors.issuing_authority && (
          <p className="mt-1 text-sm text-red-600">{errors.issuing_authority}</p>
        )}
      </div>

      {/* Certificate Validity Date */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Certificate Validity Date <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="date"
            value={formData.sc_category_details.validity}
            onChange={(e) => handleChange('validity', e.target.value)}
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent ${
              errors.validity ? 'border-red-500' : 'border-gray-300'
            }`}
            min={new Date().toISOString().split('T')[0]}
          />
        </div>
        <p className="mt-1 text-xs text-gray-500">Certificate must be valid (future date)</p>
        {errors.validity && <p className="mt-1 text-sm text-red-600">{errors.validity}</p>}
      </div>

      {/* Information Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
        <h4 className="text-sm font-semibold text-blue-900 mb-2">Important Information</h4>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>SC certificate should be issued by a competent authority</li>
          <li>Certificate number must be unique and not already registered</li>
          <li>Validity date must be in the future</li>
          <li>You will need to upload the certificate document in the next steps</li>
        </ul>
      </div>
    </div>
  );
};

export default SCCategoryStep;