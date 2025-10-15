/**
 * Application Submission Page
 * Submit new application for a project
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Layout from '../components/layout/Layout';
import { useAuth } from '../contexts/AuthContext';
import { applicationsAPI, beneficiariesAPI, projectsAPI } from '../services/api';

const ApplicationSubmit = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    beneficiary_id: '',
    project_id: '',
    additional_notes: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [beneficiariesRes, projectsRes] = await Promise.all([
        beneficiariesAPI.list({ limit: 100 }),
        projectsAPI.list({ limit: 100 }),
      ]);

      setBeneficiaries(beneficiariesRes.beneficiaries || []);
      setProjects(projectsRes.projects || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.beneficiary_id) {
      newErrors.beneficiary_id = 'Please select a beneficiary';
    }

    if (!formData.project_id) {
      newErrors.project_id = 'Please select a project';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    try {
      setSubmitting(true);
      const response = await applicationsAPI.submit(formData);

      alert(`Application submitted successfully!\n\nApplication ID: ${response.application_id}\nStatus: ${response.workflow_status}`);
      navigate(`/applications/${response.application_id}`);
    } catch (error) {
      console.error('Submission error:', error);
      alert(error.response?.data?.detail || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBeneficiary = beneficiaries.find(b => b.beneficiary_id === formData.beneficiary_id);
  const selectedProject = projects.find(p => p.project_id === formData.project_id);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link
            to="/applications"
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Applications
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">Submit New Application</h1>
          <p className="text-gray-600">Submit an application for a beneficiary to join a project</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-6">
          {/* Select Beneficiary */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Beneficiary <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.beneficiary_id}
              onChange={(e) => setFormData({ ...formData, beneficiary_id: e.target.value })}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                errors.beneficiary_id ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">-- Select Beneficiary --</option>
              {beneficiaries.map((beneficiary) => (
                <option key={beneficiary.beneficiary_id} value={beneficiary.beneficiary_id}>
                  {beneficiary.personal_info?.name} - {beneficiary.beneficiary_id.slice(0, 8)}...
                  {beneficiary.ai_eligibility_score && ` (AI Score: ${beneficiary.ai_eligibility_score})`}
                </option>
              ))}
            </select>
            {errors.beneficiary_id && (
              <p className="mt-1 text-sm text-red-600">{errors.beneficiary_id}</p>
            )}

            {/* Beneficiary Preview */}
            {selectedBeneficiary && (
              <div className="mt-3 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Selected Beneficiary:</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Name:</span>
                    <span className="ml-2 font-medium">{selectedBeneficiary.personal_info?.name}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">District:</span>
                    <span className="ml-2 font-medium">{selectedBeneficiary.district}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">AI Score:</span>
                    <span className="ml-2 font-medium">{selectedBeneficiary.ai_eligibility_score || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Status:</span>
                    <span className="ml-2 font-medium capitalize">{selectedBeneficiary.status}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Select Project */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Project <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.project_id}
              onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                errors.project_id ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">-- Select Project --</option>
              {projects.map((project) => (
                <option key={project.project_id} value={project.project_id}>
                  {project.project_name} ({project.category.replace('_', ' ')}) - {project.state}
                </option>
              ))}
            </select>
            {errors.project_id && (
              <p className="mt-1 text-sm text-red-600">{errors.project_id}</p>
            )}

            {/* Project Preview */}
            {selectedProject && (
              <div className="mt-3 p-4 bg-green-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Selected Project:</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Name:</span>
                    <span className="ml-2 font-medium">{selectedProject.project_name}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Category:</span>
                    <span className="ml-2 font-medium capitalize">
                      {selectedProject.category.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Location:</span>
                    <span className="ml-2 font-medium">{selectedProject.district}, {selectedProject.state}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Status:</span>
                    <span className="ml-2 font-medium capitalize">{selectedProject.status}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Additional Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Notes (Optional)
            </label>
            <textarea
              value={formData.additional_notes}
              onChange={(e) => setFormData({ ...formData, additional_notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Add any relevant notes or comments about this application..."
            />
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4">
            <h4 className="font-semibold text-blue-900 mb-2">What happens next?</h4>
            <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
              <li>Application will be automatically screened by AI</li>
              <li>If eligible, it will move to field verification</li>
              <li>Field worker will conduct on-ground verification</li>
              <li>District officer will review the application</li>
              <li>State officer will provide final approval</li>
              <li>Beneficiary will be enrolled in the project</li>
            </ol>
          </div>

          {/* Submit Button */}
          <div className="flex space-x-4">
            <button
              type="button"
              onClick={() => navigate('/applications')}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default ApplicationSubmit;
