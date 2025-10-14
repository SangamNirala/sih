import React from 'react';
import { Edit2, User, FileText, Briefcase, Upload } from 'lucide-react';

const ReviewStep = ({ formData, setCurrentStep }) => {
  const calculateAge = (dob) => {
    if (!dob) return 'N/A';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border-l-4 border-blue-600 p-4 mb-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-1">Review & Submit</h3>
        <p className="text-sm text-blue-700">
          Please review all information carefully before submitting
        </p>
      </div>

      {/* Personal Information */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <User className="h-5 w-5 text-blue-600" />
            <h4 className="text-lg font-semibold text-gray-900">Personal Information</h4>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
          >
            <Edit2 className="h-4 w-4" />
            <span className="text-sm">Edit</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Full Name</p>
            <p className="text-sm font-medium text-gray-900">{formData.personal_info.name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Father's Name</p>
            <p className="text-sm font-medium text-gray-900">{formData.personal_info.father_name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Date of Birth (Age)</p>
            <p className="text-sm font-medium text-gray-900">
              {formData.personal_info.dob || 'N/A'} ({calculateAge(formData.personal_info.dob)} years)
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Gender</p>
            <p className="text-sm font-medium text-gray-900 capitalize">{formData.personal_info.gender || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Phone Number</p>
            <p className="text-sm font-medium text-gray-900">{formData.personal_info.phone || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Email</p>
            <p className="text-sm font-medium text-gray-900">{formData.personal_info.email || 'Not Provided'}</p>
          </div>
          <div className="md:col-span-2">
            <p className="text-xs text-gray-500 mb-1">Address</p>
            <p className="text-sm font-medium text-gray-900">{formData.personal_info.address || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* SC Category Details */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <FileText className="h-5 w-5 text-orange-500" />
            <h4 className="text-lg font-semibold text-gray-900">SC Category Details</h4>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
          >
            <Edit2 className="h-4 w-4" />
            <span className="text-sm">Edit</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Certificate Number</p>
            <p className="text-sm font-medium text-gray-900">{formData.sc_category_details.certificate_number || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Issuing Authority</p>
            <p className="text-sm font-medium text-gray-900">{formData.sc_category_details.issuing_authority || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Validity Date</p>
            <p className="text-sm font-medium text-gray-900">{formData.sc_category_details.validity || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Eligibility Information */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Briefcase className="h-5 w-5 text-green-600" />
            <h4 className="text-lg font-semibold text-gray-900">Eligibility Information</h4>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep(3)}
            className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
          >
            <Edit2 className="h-4 w-4" />
            <span className="text-sm">Edit</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Annual Income</p>
            <p className="text-sm font-medium text-gray-900">{formatCurrency(formData.eligibility_info.income)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Education Level</p>
            <p className="text-sm font-medium text-gray-900">{formData.eligibility_info.education || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Occupation</p>
            <p className="text-sm font-medium text-gray-900">{formData.eligibility_info.occupation || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Family Size</p>
            <p className="text-sm font-medium text-gray-900">{formData.eligibility_info.family_size || 'N/A'} members</p>
          </div>
        </div>
      </div>

      {/* Documents */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Upload className="h-5 w-5 text-purple-600" />
            <h4 className="text-lg font-semibold text-gray-900">Uploaded Documents</h4>
          </div>
          <button
            type="button"
            onClick={() => setCurrentStep(4)}
            className="text-blue-600 hover:text-blue-800 flex items-center space-x-1"
          >
            <Edit2 className="h-4 w-4" />
            <span className="text-sm">Edit</span>
          </button>
        </div>
        <div className="space-y-2">
          {Object.keys(formData.documents || {}).length > 0 ? (
            Object.entries(formData.documents).map(([key, doc]) => (
              <div key={key} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div className="flex items-center space-x-2">
                  <FileText className="h-4 w-4 text-gray-600" />
                  <span className="text-sm text-gray-700">{doc.name}</span>
                </div>
                <span className="text-xs text-gray-500">
                  {(doc.size / 1024).toFixed(2)} KB
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">No documents uploaded</p>
          )}
        </div>
      </div>

      {/* State & District */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h4 className="text-lg font-semibold text-gray-900 mb-4">Geographic Information</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">State</p>
            <p className="text-sm font-medium text-gray-900">{formData.state || 'N/A'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">District</p>
            <p className="text-sm font-medium text-gray-900">{formData.district || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Terms & Conditions */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-yellow-900 mb-2">⚠️ Declaration</h4>
        <p className="text-sm text-yellow-800">
          I hereby declare that all the information provided above is true and correct to the best of my knowledge. 
          I understand that any false information may result in rejection of my application and legal action.
        </p>
      </div>
    </div>
  );
};

export default ReviewStep;
