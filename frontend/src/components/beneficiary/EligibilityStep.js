import React from 'react';
import { DollarSign, GraduationCap, Briefcase, Users } from 'lucide-react';

const EligibilityStep = ({ formData, setFormData, errors, setErrors }) => {
  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      eligibility_info: {
        ...prev.eligibility_info,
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
      <div className="bg-green-50 border-l-4 border-green-600 p-4 mb-6">
        <h3 className="text-lg font-semibold text-green-900 mb-1">Eligibility Information</h3>
        <p className="text-sm text-green-700">
          Please provide accurate information to assess eligibility for PM-AJAY GIA scheme
        </p>
      </div>

      {/* Annual Income */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Annual Income (INR) <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <DollarSign className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="number"
            value={formData.eligibility_info.income}
            onChange={(e) => handleChange('income', parseFloat(e.target.value) || 0)}
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
              errors.income ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="45000"
            min="0"
            step="1000"
          />
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Total annual household income in Indian Rupees
        </p>
        {errors.income && <p className="mt-1 text-sm text-red-600">{errors.income}</p>}
      </div>

      {/* Education Level */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Education Level <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <GraduationCap className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <select
            value={formData.eligibility_info.education}
            onChange={(e) => handleChange('education', e.target.value)}
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent appearance-none ${
              errors.education ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Select Education Level</option>
            <option value="Illiterate">Illiterate</option>
            <option value="Primary (1-5)">Primary (1-5)</option>
            <option value="Middle School (6-8)">Middle School (6-8)</option>
            <option value="Secondary (9-10)">Secondary (9-10)</option>
            <option value="Higher Secondary (11-12)">Higher Secondary (11-12)</option>
            <option value="Graduate">Graduate</option>
            <option value="Post Graduate">Post Graduate</option>
            <option value="Technical/Vocational">Technical/Vocational</option>
          </select>
        </div>
        {errors.education && <p className="mt-1 text-sm text-red-600">{errors.education}</p>}
      </div>

      {/* Occupation */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Current Occupation <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <Briefcase className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <select
            value={formData.eligibility_info.occupation}
            onChange={(e) => handleChange('occupation', e.target.value)}
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent appearance-none ${
              errors.occupation ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Select Occupation</option>
            <option value="Unemployed">Unemployed</option>
            <option value="Agricultural Labour">Agricultural Labour</option>
            <option value="Farmer">Farmer</option>
            <option value="Daily Wage Worker">Daily Wage Worker</option>
            <option value="Small Business">Small Business</option>
            <option value="Self Employed">Self Employed</option>
            <option value="Skilled Worker">Skilled Worker</option>
            <option value="Government Employee">Government Employee</option>
            <option value="Private Employee">Private Employee</option>
            <option value="Student">Student</option>
            <option value="Other">Other</option>
          </select>
        </div>
        {errors.occupation && <p className="mt-1 text-sm text-red-600">{errors.occupation}</p>}
      </div>

      {/* Family Size */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Family Size <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <Users className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
          <input
            type="number"
            value={formData.eligibility_info.family_size}
            onChange={(e) => handleChange('family_size', parseInt(e.target.value) || 1)}
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${
              errors.family_size ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="5"
            min="1"
            max="20"
          />
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Total number of family members including the beneficiary
        </p>
        {errors.family_size && <p className="mt-1 text-sm text-red-600">{errors.family_size}</p>}
      </div>

      {/* Eligibility Criteria Info */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-6">
        <h4 className="text-sm font-semibold text-yellow-900 mb-2">📋 PM-AJAY GIA Eligibility Criteria</h4>
        <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
          <li>Belongs to Scheduled Caste (SC) category</li>
          <li>Age between 18-60 years</li>
          <li>Income below poverty line or low-income group</li>
          <li>Willing to participate in skill development or income generation activities</li>
          <li>Not previously enrolled in similar government schemes</li>
        </ul>
      </div>
    </div>
  );
};

export default EligibilityStep;