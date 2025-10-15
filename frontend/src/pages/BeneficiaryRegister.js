/**
 * Beneficiary Registration Page
 * Multi-step form for registering new beneficiaries
 */

import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { useAuth } from '../contexts/AuthContext';
import { beneficiariesAPI } from '../services/api';

// Import step components
import StepIndicator from '../components/beneficiary/StepIndicator';
import PersonalInfoStep from '../components/beneficiary/PersonalInfoStep';
import SCCategoryStep from '../components/beneficiary/SCCategoryStep';
import EligibilityStep from '../components/beneficiary/EligibilityStep';
import DocumentUploadStep from '../components/beneficiary/DocumentUploadStep';
import ReviewStep from '../components/beneficiary/ReviewStep';

const BeneficiaryRegister = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [termsAccepted, setTermsAccepted] = useState(false);

  const steps = [
    'Personal Info',
    'SC Category',
    'Eligibility',
    'Documents',
    'Review & Submit'
  ];

  const [formData, setFormData] = useState({
    personal_info: {
      name: '',
      father_name: '',
      dob: '',
      gender: '',
      phone: '',
      email: '',
      address: ''
    },
    sc_category_details: {
      certificate_number: '',
      issuing_authority: '',
      validity: ''
    },
    eligibility_info: {
      income: 0,
      education: '',
      occupation: '',
      family_size: 1
    },
    documents: {},
    state: user?.state || '',
    district: user?.district || ''
  });

  // Validation functions
  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.personal_info.name) newErrors.name = 'Name is required';
    if (!formData.personal_info.father_name) newErrors.father_name = "Father's name is required";
    if (!formData.personal_info.dob) newErrors.dob = 'Date of birth is required';
    if (!formData.personal_info.gender) newErrors.gender = 'Gender is required';
    if (!formData.personal_info.phone) newErrors.phone = 'Phone number is required';
    if (!formData.personal_info.address) newErrors.address = 'Address is required';
    
    // Validate email format if provided
    if (formData.personal_info.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.personal_info.email)) {
        newErrors.email = 'Invalid email format';
      }
    }

    // Validate phone format
    const phoneRegex = /^(\+91)?[6-9]\d{9}$/;
    if (formData.personal_info.phone && !phoneRegex.test(formData.personal_info.phone.replace(/\s/g, ''))) {
      newErrors.phone = 'Invalid phone number format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.sc_category_details.certificate_number) {
      newErrors.certificate_number = 'Certificate number is required';
    }
    if (!formData.sc_category_details.issuing_authority) {
      newErrors.issuing_authority = 'Issuing authority is required';
    }
    if (!formData.sc_category_details.validity) {
      newErrors.validity = 'Validity date is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = () => {
    const newErrors = {};
    if (formData.eligibility_info.income < 0) {
      newErrors.income = 'Income must be a positive number';
    }
    if (!formData.eligibility_info.education) {
      newErrors.education = 'Education level is required';
    }
    if (!formData.eligibility_info.occupation) {
      newErrors.occupation = 'Occupation is required';
    }
    if (formData.eligibility_info.family_size < 1) {
      newErrors.family_size = 'Family size must be at least 1';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep4 = () => {
    const newErrors = {};
    const requiredDocs = ['sc_certificate', 'income_proof', 'identity_proof', 'photo'];
    
    requiredDocs.forEach(doc => {
      if (!formData.documents[doc]) {
        newErrors[doc] = 'This document is required';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    let isValid = true;

    if (currentStep === 1) isValid = validateStep1();
    else if (currentStep === 2) isValid = validateStep2();
    else if (currentStep === 3) isValid = validateStep3();
    else if (currentStep === 4) isValid = validateStep4();

    if (isValid && currentStep < 5) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
  };

  const handleSubmit = async () => {
    if (!termsAccepted) {
      alert('Please accept the terms and conditions');
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      // Prepare submission data (excluding documents for now - those would be uploaded separately)
      const submissionData = {
        personal_info: formData.personal_info,
        sc_category_details: formData.sc_category_details,
        eligibility_info: formData.eligibility_info,
        state: formData.state,
        district: formData.district
      };

      const response = await beneficiariesAPI.register(submissionData);
      
      // Success
      alert(`Beneficiary registered successfully! Beneficiary ID: ${response.beneficiary_id}`);
      navigate(`/beneficiaries/${response.beneficiary_id}`);
    } catch (error) {
      console.error('Registration error:', error);
      let errorMessage = 'Failed to register beneficiary. Please try again.';
      
      // Handle different error formats from backend
      if (error.response?.data?.detail) {
        const detail = error.response.data.detail;
        
        // Handle array of Pydantic validation errors
        if (Array.isArray(detail)) {
          errorMessage = detail.map(err => {
            if (typeof err === 'object' && err !== null && err.msg) {
              const field = err.loc?.filter(l => l !== 'body').join('.') || 'field';
              return `${field}: ${err.msg}`;
            }
            return String(err);
          }).join('; ');
        }
        // Handle single Pydantic validation error object
        else if (typeof detail === 'object' && detail !== null) {
          if (detail.msg) {
            const field = detail.loc?.filter(l => l !== 'body').join('.') || 'field';
            errorMessage = `${field}: ${detail.msg}`;
          } else {
            errorMessage = JSON.stringify(detail);
          }
        }
        // Handle string errors
        else if (typeof detail === 'string') {
          errorMessage = detail;
        }
        // Fallback for other types
        else {
          errorMessage = String(detail);
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // CRITICAL: Ensure errorMessage is always a string
      if (typeof errorMessage !== 'string') {
        errorMessage = String(errorMessage);
      }
      
      alert(errorMessage);
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <PersonalInfoStep formData={formData} setFormData={setFormData} errors={errors} setErrors={setErrors} />;
      case 2:
        return <SCCategoryStep formData={formData} setFormData={setFormData} errors={errors} setErrors={setErrors} />;
      case 3:
        return <EligibilityStep formData={formData} setFormData={setFormData} errors={errors} setErrors={setErrors} />;
      case 4:
        return <DocumentUploadStep formData={formData} setFormData={setFormData} errors={errors} setErrors={setErrors} />;
      case 5:
        return <ReviewStep formData={formData} setCurrentStep={setCurrentStep} />;
      default:
        return null;
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link
            to="/beneficiaries"
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Beneficiaries
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Register New Beneficiary</h1>
          <p className="text-gray-600">Complete all steps to register a new beneficiary in PM-AJAY GIA</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Step Indicator */}
          <StepIndicator currentStep={currentStep} totalSteps={5} steps={steps} />

          {/* Step Content */}
          <div className="mt-8">
            {renderStep()}
          </div>

          {/* Terms & Conditions (Only on Review Step) */}
          {currentStep === 5 && (
            <div className="mt-6 flex items-start space-x-3">
              <input
                type="checkbox"
                id="terms"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="terms" className="text-sm text-gray-700">
                I hereby declare that all the information provided is true and accurate. I accept the terms and conditions 
                and understand that any false information may result in rejection or legal action.
              </label>
            </div>
          )}

          {/* Error Message */}
          {errors.submit && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800">
                {typeof errors.submit === 'string' ? errors.submit : JSON.stringify(errors.submit)}
              </p>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-8 flex justify-between">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className={`flex items-center px-6 py-2 rounded-lg font-medium transition-colors ${
                currentStep === 1
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <ChevronLeft className="w-5 h-5 mr-1" />
              Previous
            </button>

            {currentStep < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Next
                <ChevronRight className="w-5 h-5 ml-1" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading || !termsAccepted}
                className={`flex items-center px-6 py-2 rounded-lg font-medium transition-colors ${
                  loading || !termsAccepted
                    ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5 mr-1" />
                    Submit Registration
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default BeneficiaryRegister;
