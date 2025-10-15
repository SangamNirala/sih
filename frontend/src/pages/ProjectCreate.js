/**
 * Project Create Page
 * Multi-step form for creating new projects
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, ChevronLeft, Plus, X, Sparkles, Calendar, DollarSign, Users, Building2, MapPin, FileText, Loader2 } from 'lucide-react';
import Layout from '../components/layout/Layout';
import { useAuth } from '../contexts/AuthContext';
import { projectsAPI } from '../services/api';
import StepIndicator from '../components/projects/StepIndicator';

// Indian states list (moved outside component for better performance)
const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

const ProjectCreate = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [termsAccepted, setTermsAccepted] = useState(false);

  const steps = [
    'Basic Info',
    'Geographic',
    'Budget & Timeline',
    'Beneficiaries',
    'Review & Submit'
  ];

  const [formData, setFormData] = useState({
    project_name: '',
    project_code: '',
    category: '',
    description: '',
    objectives: [],
    state: user?.role === 'central_admin' ? '' : (user?.state || ''),
    district: user?.role === 'central_admin' || user?.role === 'state_officer' ? '' : (user?.district || ''),
    block: '',
    villages_covered: [],
    budget_allocated: '',
    funding_source: '',
    start_date: '',
    end_date: '',
    target_beneficiaries: '',
    eligible_criteria: {
      min_age: '',
      max_age: '',
      education_level: '',
      income_threshold: '',
      other_criteria: []
    },
    implementing_agency: '',
    contact_person: {
      name: '',
      phone: '',
      email: ''
    },
    tags: []
  });

  // Auto-save to localStorage
  useEffect(() => {
    const savedData = localStorage.getItem('project_draft');
    if (savedData) {
      const confirmed = window.confirm('Found a saved draft. Would you like to restore it?');
      if (confirmed) {
        setFormData(JSON.parse(savedData));
      }
    }
  }, []);

  useEffect(() => {
    if (currentStep > 1) {
      localStorage.setItem('project_draft', JSON.stringify(formData));
    }
  }, [formData, currentStep]);

  // Generate project code
  const generateProjectCode = () => {
    const stateCode = formData.state.substring(0, 2).toUpperCase();
    const year = new Date().getFullYear();
    const catCode = formData.category.substring(0, 2).toUpperCase();
    const timestamp = Date.now().toString().slice(-6);
    return `GIA-${stateCode}-${year}-${catCode}-${timestamp}`;
  };

  // Calculate duration in months
  const calculateDuration = () => {
    if (!formData.start_date || !formData.end_date) return 0;
    const start = new Date(formData.start_date);
    const end = new Date(formData.end_date);
    const days = (end - start) / (1000 * 60 * 60 * 24);
    return (days / 30).toFixed(1);
  };

  // Validation functions
  const validateStep1 = () => {
    const newErrors = {};
    
    if (!formData.project_name || formData.project_name.trim().length < 3) {
      newErrors.project_name = 'Project name must be at least 3 characters';
    }
    if (formData.project_name.length > 200) {
      newErrors.project_name = 'Project name must not exceed 200 characters';
    }
    
    if (!formData.category) {
      newErrors.category = 'Please select a category';
    }
    
    if (!formData.description || formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }
    if (formData.description.length > 2000) {
      newErrors.description = 'Description must not exceed 2000 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    
    if (!formData.state) {
      newErrors.state = 'Please select a state';
    }
    
    if (!formData.district) {
      newErrors.district = 'Please enter district name';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = () => {
    const newErrors = {};
    
    if (!formData.budget_allocated || parseFloat(formData.budget_allocated) <= 0) {
      newErrors.budget_allocated = 'Budget must be greater than 0';
    }
    
    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    }
    
    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
    }
    
    if (formData.start_date && formData.end_date) {
      const start = new Date(formData.start_date);
      const end = new Date(formData.end_date);
      if (end <= start) {
        newErrors.end_date = 'End date must be after start date';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep4 = () => {
    const newErrors = {};
    
    if (!formData.target_beneficiaries || parseInt(formData.target_beneficiaries) <= 0) {
      newErrors.target_beneficiaries = 'Target beneficiaries must be greater than 0';
    }
    
    // Validate eligibility criteria if provided
    if (formData.eligible_criteria.min_age && formData.eligible_criteria.max_age) {
      if (parseInt(formData.eligible_criteria.min_age) >= parseInt(formData.eligible_criteria.max_age)) {
        newErrors.max_age = 'Maximum age must be greater than minimum age';
      }
    }
    
    // Validate contact person phone if provided
    if (formData.contact_person.phone && !formData.contact_person.phone.match(/^[+]?[0-9]{10,15}$/)) {
      newErrors.contact_phone = 'Please enter a valid phone number';
    }
    
    // Validate contact person email if provided
    if (formData.contact_person.email && !formData.contact_person.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      newErrors.contact_email = 'Please enter a valid email address';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    let isValid = false;
    
    switch (currentStep) {
      case 1:
        isValid = validateStep1();
        break;
      case 2:
        isValid = validateStep2();
        break;
      case 3:
        isValid = validateStep3();
        break;
      case 4:
        isValid = validateStep4();
        break;
      default:
        isValid = true;
    }
    
    if (isValid && currentStep < steps.length) {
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

  const handleCancel = () => {
    const hasData = formData.project_name || formData.description;
    if (hasData) {
      const confirmed = window.confirm('Are you sure you want to cancel? All entered data will be lost.');
      if (confirmed) {
        localStorage.removeItem('project_draft');
        navigate('/projects');
      }
    } else {
      navigate('/projects');
    }
  };

  const handleSubmit = async () => {
    if (!validateStep4() || !termsAccepted) {
      if (!termsAccepted) {
        alert('Please accept the terms and conditions');
      }
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      // Prepare submission data
      const submissionData = {
        project_name: formData.project_name,
        project_code: formData.project_code || undefined,
        category: formData.category,
        description: formData.description,
        objectives: formData.objectives.length > 0 ? formData.objectives : undefined,
        state: formData.state,
        district: formData.district,
        block: formData.block || undefined,
        villages_covered: formData.villages_covered.length > 0 ? formData.villages_covered : undefined,
        budget_allocated: parseFloat(formData.budget_allocated),
        funding_source: formData.funding_source || undefined,
        start_date: formData.start_date,
        end_date: formData.end_date,
        target_beneficiaries: parseInt(formData.target_beneficiaries),
        implementing_agency: formData.implementing_agency || undefined,
        tags: formData.tags.length > 0 ? formData.tags : undefined
      };

      // Add eligibility criteria if provided
      const hasEligibilityCriteria = formData.eligible_criteria.min_age || 
                                     formData.eligible_criteria.max_age || 
                                     formData.eligible_criteria.education_level || 
                                     formData.eligible_criteria.income_threshold ||
                                     formData.eligible_criteria.other_criteria.length > 0;
      
      if (hasEligibilityCriteria) {
        submissionData.eligible_criteria = {
          min_age: formData.eligible_criteria.min_age ? parseInt(formData.eligible_criteria.min_age) : undefined,
          max_age: formData.eligible_criteria.max_age ? parseInt(formData.eligible_criteria.max_age) : undefined,
          education_level: formData.eligible_criteria.education_level || undefined,
          income_threshold: formData.eligible_criteria.income_threshold ? parseFloat(formData.eligible_criteria.income_threshold) : undefined,
          other_criteria: formData.eligible_criteria.other_criteria.length > 0 ? formData.eligible_criteria.other_criteria : undefined
        };
      }

      // Add contact person if provided
      const hasContactPerson = formData.contact_person.name || 
                               formData.contact_person.phone || 
                               formData.contact_person.email;
      
      if (hasContactPerson) {
        submissionData.contact_person = {
          name: formData.contact_person.name || undefined,
          phone: formData.contact_person.phone || undefined,
          email: formData.contact_person.email || undefined
        };
      }

      const result = await projectsAPI.create(submissionData);
      
      // Clear draft
      localStorage.removeItem('project_draft');
      
      // Success
      alert('Project created successfully!');
      navigate(`/projects/${result.project.project_id}`);
    } catch (err) {
      console.error('Project creation error:', err);
      
      // Parse error message
      let errorMessage = 'Failed to create project. Please try again.';
      
      if (err.response?.data?.detail) {
        if (Array.isArray(err.response.data.detail)) {
          errorMessage = err.response.data.detail.map(e => e.msg || JSON.stringify(e)).join(', ');
        } else if (typeof err.response.data.detail === 'object') {
          errorMessage = err.response.data.detail.msg || JSON.stringify(err.response.data.detail);
        } else {
          errorMessage = err.response.data.detail;
        }
      }
      
      setErrors({ submit: errorMessage });
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Dynamic list handlers
  const addToList = (field, value) => {
    if (value && value.trim() && !formData[field].includes(value.trim())) {
      setFormData(prev => ({
        ...prev,
        [field]: [...prev[field], value.trim()]
      }));
    }
  };

  const removeFromList = (field, index) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const addToNestedList = (parentField, childField, value) => {
    if (value && value.trim() && !formData[parentField][childField].includes(value.trim())) {
      setFormData(prev => ({
        ...prev,
        [parentField]: {
          ...prev[parentField],
          [childField]: [...prev[parentField][childField], value.trim()]
        }
      }));
    }
  };

  const removeFromNestedList = (parentField, childField, index) => {
    setFormData(prev => ({
      ...prev,
      [parentField]: {
        ...prev[parentField],
        [childField]: prev[parentField][childField].filter((_, i) => i !== index)
      }
    }));
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/projects"
            onClick={handleCancel}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Projects
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Create New Project</h1>
          <p className="text-gray-600 mt-1">Fill in the project details to create a new GIA project</p>
        </div>

        {/* Step Indicator */}
        <StepIndicator steps={steps} currentStep={currentStep} />

        {/* Form */}
        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Step 1: Basic Information */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Basic Information</h2>
                <p className="text-gray-600 mb-6">Provide the core details about the project</p>
              </div>

              {/* Project Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.project_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, project_name: e.target.value }))}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.project_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="e.g., Skill Development Program for SC Youth"
                  maxLength={200}
                />
                <div className="flex justify-between mt-1">
                  {errors.project_name && <p className="text-sm text-red-600">{errors.project_name}</p>}
                  <p className="text-xs text-gray-500 ml-auto">{formData.project_name.length}/200</p>
                </div>
              </div>

              {/* Project Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Code (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formData.project_code}
                    onChange={(e) => setFormData(prev => ({ ...prev, project_code: e.target.value }))}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="GIA-MH-2025-IN-001"
                  />
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, project_code: generateProjectCode() }))}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
                    disabled={!formData.state || !formData.category}
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">Auto-generated based on state and category (if not provided)</p>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.category ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select Category</option>
                  <option value="income_generation">Income Generation</option>
                  <option value="skill_development">Skill Development</option>
                  <option value="infrastructure">Infrastructure</option>
                </select>
                {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category}</p>}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Description <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={5}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.description ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Describe the project objectives, target outcomes, and implementation strategy"
                    maxLength={2000}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  {errors.description && <p className="text-sm text-red-600">{errors.description}</p>}
                  <p className="text-xs text-gray-500 ml-auto">{formData.description.length}/2000</p>
                </div>
              </div>

              {/* Objectives */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Objectives (Optional)
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    id="objective-input"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter an objective and click Add"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addToList('objectives', e.target.value);
                        e.target.value = '';
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById('objective-input');
                      addToList('objectives', input.value);
                      input.value = '';
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
                {formData.objectives.length > 0 && (
                  <ul className="space-y-2">
                    {formData.objectives.map((obj, index) => (
                      <li key={index} className="flex items-center gap-2 bg-gray-50 p-2 rounded">
                        <span className="flex-1 text-sm text-gray-700">{index + 1}. {obj}</span>
                        <button
                          type="button"
                          onClick={() => removeFromList('objectives', index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Geographic Details */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Geographic Details</h2>
                <p className="text-gray-600 mb-6">Specify the project location and coverage area</p>
              </div>

              {/* State */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.state ? 'border-red-500' : 'border-gray-300'
                    }`}
                    disabled={user?.role !== 'central_admin' && user?.state}
                  >
                    <option value="">Select State</option>
                    {INDIAN_STATES.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
                {errors.state && <p className="mt-1 text-sm text-red-600">{errors.state}</p>}
              </div>

              {/* District */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  District <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => setFormData(prev => ({ ...prev, district: e.target.value }))}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.district ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="e.g., Mumbai"
                    disabled={user?.role === 'district_officer' && user?.district}
                  />
                </div>
                {errors.district && <p className="mt-1 text-sm text-red-600">{errors.district}</p>}
              </div>

              {/* Block */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Block (Optional)
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.block}
                    onChange={(e) => setFormData(prev => ({ ...prev, block: e.target.value }))}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Andheri"
                  />
                </div>
              </div>

              {/* Villages Covered */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Villages Covered (Optional)
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    id="village-input"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter village name and click Add"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addToList('villages_covered', e.target.value);
                        e.target.value = '';
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById('village-input');
                      addToList('villages_covered', input.value);
                      input.value = '';
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
                {formData.villages_covered.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.villages_covered.map((village, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                      >
                        {village}
                        <button
                          type="button"
                          onClick={() => removeFromList('villages_covered', index)}
                          className="hover:text-blue-900"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Budget & Timeline */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Budget & Timeline</h2>
                <p className="text-gray-600 mb-6">Define the financial allocation and project schedule</p>
              </div>

              {/* Budget Allocated */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Budget Allocated (₹) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="number"
                    value={formData.budget_allocated}
                    onChange={(e) => setFormData(prev => ({ ...prev, budget_allocated: e.target.value }))}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.budget_allocated ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="e.g., 5000000"
                    min="0"
                    step="10000"
                  />
                </div>
                {errors.budget_allocated && <p className="mt-1 text-sm text-red-600">{errors.budget_allocated}</p>}
                {formData.budget_allocated && parseFloat(formData.budget_allocated) > 0 && (
                  <p className="mt-1 text-sm text-gray-600">
                    ₹{parseFloat(formData.budget_allocated).toLocaleString('en-IN')} ({
                      parseFloat(formData.budget_allocated) >= 10000000
                        ? `₹${(parseFloat(formData.budget_allocated) / 10000000).toFixed(2)} Crore`
                        : `₹${(parseFloat(formData.budget_allocated) / 100000).toFixed(2)} Lakh`
                    })
                  </p>
                )}
              </div>

              {/* Funding Source */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Funding Source (Optional)
                </label>
                <input
                  type="text"
                  value={formData.funding_source}
                  onChange={(e) => setFormData(prev => ({ ...prev, funding_source: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Central Government, State Government, CSR"
                />
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.start_date ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                </div>
                {errors.start_date && <p className="mt-1 text-sm text-red-600">{errors.start_date}</p>}
              </div>

              {/* End Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.end_date ? 'border-red-500' : 'border-gray-300'
                    }`}
                    min={formData.start_date}
                  />
                </div>
                {errors.end_date && <p className="mt-1 text-sm text-red-600">{errors.end_date}</p>}
              </div>

              {/* Duration */}
              {formData.start_date && formData.end_date && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">
                    Duration: <span className="text-lg">{calculateDuration()}</span> months
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Beneficiary & Management */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Beneficiary & Management</h2>
                <p className="text-gray-600 mb-6">Define target beneficiaries and management details</p>
              </div>

              {/* Target Beneficiaries */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Beneficiaries <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Users className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="number"
                    value={formData.target_beneficiaries}
                    onChange={(e) => setFormData(prev => ({ ...prev, target_beneficiaries: e.target.value }))}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.target_beneficiaries ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="e.g., 500"
                    min="1"
                  />
                </div>
                {errors.target_beneficiaries && <p className="mt-1 text-sm text-red-600">{errors.target_beneficiaries}</p>}
              </div>

              {/* Eligibility Criteria (Expandable) */}
              <details className="border border-gray-300 rounded-lg p-4">
                <summary className="cursor-pointer font-medium text-gray-900">
                  Eligibility Criteria (Optional)
                </summary>
                <div className="mt-4 space-y-4">
                  {/* Age Range */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Minimum Age
                      </label>
                      <input
                        type="number"
                        value={formData.eligible_criteria.min_age}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          eligible_criteria: { ...prev.eligible_criteria, min_age: e.target.value }
                        }))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="18"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Maximum Age
                      </label>
                      <input
                        type="number"
                        value={formData.eligible_criteria.max_age}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          eligible_criteria: { ...prev.eligible_criteria, max_age: e.target.value }
                        }))}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                          errors.max_age ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="60"
                        min="0"
                      />
                      {errors.max_age && <p className="mt-1 text-sm text-red-600">{errors.max_age}</p>}
                    </div>
                  </div>

                  {/* Education Level */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Education Level
                    </label>
                    <select
                      value={formData.eligible_criteria.education_level}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        eligible_criteria: { ...prev.eligible_criteria, education_level: e.target.value }
                      }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Any</option>
                      <option value="5th Pass">5th Pass</option>
                      <option value="8th Pass">8th Pass</option>
                      <option value="10th Pass">10th Pass</option>
                      <option value="12th Pass">12th Pass</option>
                      <option value="Graduate">Graduate</option>
                    </select>
                  </div>

                  {/* Income Threshold */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Income Threshold (₹/year)
                    </label>
                    <input
                      type="number"
                      value={formData.eligible_criteria.income_threshold}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        eligible_criteria: { ...prev.eligible_criteria, income_threshold: e.target.value }
                      }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., 300000"
                      min="0"
                    />
                  </div>

                  {/* Other Criteria */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Other Criteria
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        id="criteria-input"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter criterion and click Add"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addToNestedList('eligible_criteria', 'other_criteria', e.target.value);
                            e.target.value = '';
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.getElementById('criteria-input');
                          addToNestedList('eligible_criteria', 'other_criteria', input.value);
                          input.value = '';
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Add
                      </button>
                    </div>
                    {formData.eligible_criteria.other_criteria.length > 0 && (
                      <ul className="space-y-1">
                        {formData.eligible_criteria.other_criteria.map((criterion, index) => (
                          <li key={index} className="flex items-center gap-2 bg-gray-50 p-2 rounded text-sm">
                            <span className="flex-1 text-gray-700">• {criterion}</span>
                            <button
                              type="button"
                              onClick={() => removeFromNestedList('eligible_criteria', 'other_criteria', index)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </details>

              {/* Implementing Agency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Implementing Agency (Optional)
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.implementing_agency}
                    onChange={(e) => setFormData(prev => ({ ...prev, implementing_agency: e.target.value }))}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., District Administration Office"
                  />
                </div>
              </div>

              {/* Contact Person (Expandable) */}
              <details className="border border-gray-300 rounded-lg p-4">
                <summary className="cursor-pointer font-medium text-gray-900">
                  Contact Person (Optional)
                </summary>
                <div className="mt-4 space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name
                    </label>
                    <input
                      type="text"
                      value={formData.contact_person.name}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        contact_person: { ...prev.contact_person, name: e.target.value }
                      }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Full Name"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={formData.contact_person.phone}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        contact_person: { ...prev.contact_person, phone: e.target.value }
                      }))}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.contact_phone ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="+919876543210"
                    />
                    {errors.contact_phone && <p className="mt-1 text-sm text-red-600">{errors.contact_phone}</p>}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.contact_person.email}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        contact_person: { ...prev.contact_person, email: e.target.value }
                      }))}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.contact_email ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="email@example.com"
                    />
                    {errors.contact_email && <p className="mt-1 text-sm text-red-600">{errors.contact_email}</p>}
                  </div>
                </div>
              </details>
            </div>
          )}

          {/* Step 5: Review & Submit */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">Review & Submit</h2>
                <p className="text-gray-600 mb-6">Review all information before submitting</p>
              </div>

              {/* Validation Summary */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-green-800 font-medium">✓ All required fields are complete</p>
              </div>

              {/* Review Sections */}
              <div className="space-y-4">
                {/* Basic Information */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-gray-900">Basic Information</h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-blue-600 hover:text-blue-700 text-sm"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-600">Project Name:</p>
                      <p className="text-gray-900 font-medium">{formData.project_name}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Project Code:</p>
                      <p className="text-gray-900 font-medium">{formData.project_code || 'Auto-generated'}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Category:</p>
                      <p className="text-gray-900 font-medium capitalize">{formData.category.replace(/_/g, ' ')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Objectives:</p>
                      <p className="text-gray-900 font-medium">{formData.objectives.length} defined</p>
                    </div>
                  </div>
                </div>

                {/* Geographic Details */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-gray-900">Geographic Details</h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-blue-600 hover:text-blue-700 text-sm"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-600">State:</p>
                      <p className="text-gray-900 font-medium">{formData.state}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">District:</p>
                      <p className="text-gray-900 font-medium">{formData.district}</p>
                    </div>
                    {formData.block && (
                      <div>
                        <p className="text-gray-600">Block:</p>
                        <p className="text-gray-900 font-medium">{formData.block}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-gray-600">Villages:</p>
                      <p className="text-gray-900 font-medium">{formData.villages_covered.length} villages</p>
                    </div>
                  </div>
                </div>

                {/* Budget & Timeline */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-gray-900">Budget & Timeline</h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-blue-600 hover:text-blue-700 text-sm"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-600">Budget Allocated:</p>
                      <p className="text-gray-900 font-medium">₹{parseFloat(formData.budget_allocated).toLocaleString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Funding Source:</p>
                      <p className="text-gray-900 font-medium">{formData.funding_source || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Start Date:</p>
                      <p className="text-gray-900 font-medium">{new Date(formData.start_date).toLocaleDateString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">End Date:</p>
                      <p className="text-gray-900 font-medium">{new Date(formData.end_date).toLocaleDateString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Duration:</p>
                      <p className="text-gray-900 font-medium">{calculateDuration()} months</p>
                    </div>
                  </div>
                </div>

                {/* Beneficiary & Management */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-semibold text-gray-900">Beneficiary & Management</h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(4)}
                      className="text-blue-600 hover:text-blue-700 text-sm"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-600">Target Beneficiaries:</p>
                      <p className="text-gray-900 font-medium">{formData.target_beneficiaries}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Implementing Agency:</p>
                      <p className="text-gray-900 font-medium">{formData.implementing_agency || 'Not specified'}</p>
                    </div>
                    {formData.contact_person.name && (
                      <div>
                        <p className="text-gray-600">Contact Person:</p>
                        <p className="text-gray-900 font-medium">{formData.contact_person.name}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Terms & Conditions */}
              <div className="bg-gray-50 border border-gray-300 rounded-lg p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">
                    I confirm that all information provided is accurate and complete. I understand that this project will be subject to review and approval by appropriate authorities.
                  </span>
                </label>
              </div>

              {/* Error Display */}
              {errors.submit && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800">{errors.submit}</p>
                </div>
              )}
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-6 mt-6 border-t">
            <div>
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevious}
                  className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                  disabled={loading}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
              )}
              {currentStep === 1 && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={loading}
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex gap-3">
              {currentStep < steps.length && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  disabled={loading}
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              {currentStep === steps.length && (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 flex items-center gap-2"
                  disabled={loading || !termsAccepted}
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Project
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ProjectCreate;
