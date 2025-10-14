/**
 * Beneficiaries List Page
 * View and manage all beneficiaries
 */

import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, Eye, Edit, CheckCircle, X, ChevronLeft, ChevronRight, User } from 'lucide-react';
import Layout from '../components/layout/Layout';
import { AuthContext } from '../contexts/AuthContext';
import { beneficiariesAPI } from '../services/api';

const Beneficiaries = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState({
    skip: 0,
    limit: 20,
    total: 0
  });

  const [filters, setFilters] = useState({
    state: '',
    district: '',
    status: '',
    verification_status: ''
  });

  useEffect(() => {
    fetchBeneficiaries();
  }, [pagination.skip, filters]);

  useEffect(() => {
    // Debounce search
    const timer = setTimeout(() => {
      if (searchQuery || searchQuery === '') {
        fetchBeneficiaries();
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchBeneficiaries = async () => {
    setLoading(true);
    try {
      const params = {
        skip: pagination.skip,
        limit: pagination.limit,
        ...filters
      };

      if (searchQuery) {
        params.search = searchQuery;
      }

      const response = await beneficiariesAPI.list(params);
      setBeneficiaries(response.beneficiaries || []);
      setPagination(prev => ({ ...prev, total: response.total || 0 }));
    } catch (error) {
      console.error('Error fetching beneficiaries:', error);
      alert('Failed to load beneficiaries');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, skip: 0 })); // Reset to first page
  };

  const clearFilters = () => {
    setFilters({
      state: '',
      district: '',
      status: '',
      verification_status: ''
    });
    setSearchQuery('');
  };

  const handleNextPage = () => {
    if (pagination.skip + pagination.limit < pagination.total) {
      setPagination(prev => ({ ...prev, skip: prev.skip + prev.limit }));
    }
  };

  const handlePreviousPage = () => {
    if (pagination.skip > 0) {
      setPagination(prev => ({ ...prev, skip: Math.max(0, prev.skip - prev.limit) }));
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-gray-100 text-gray-800',
      completed: 'bg-blue-100 text-blue-800'
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getVerificationBadge = (verification_status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    };
    const icons = {
      pending: '⏳',
      verified: '✅',
      rejected: '❌'
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[verification_status] || 'bg-gray-100 text-gray-800'}`}>
        {icons[verification_status]} {verification_status.charAt(0).toUpperCase() + verification_status.slice(1)}
      </span>
    );
  };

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

  const canEdit = () => {
    return ['central_admin', 'state_officer', 'district_officer', 'field_worker'].includes(user?.role);
  };

  const canVerify = () => {
    return ['central_admin', 'state_officer', 'district_officer'].includes(user?.role);
  };

  return (
    <Layout>
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Beneficiaries</h1>
            <p className="text-gray-600">Manage and track all registered beneficiaries</p>
          </div>
          {canEdit() && (
            <Link
              to="/beneficiaries/register"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Plus className="w-5 h-5 mr-2" />
              Register New
            </Link>
          )}
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, phone, or email..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
            >
              <Filter className="w-5 h-5 mr-2" />
              Filters
            </button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="border-t pt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                <input
                  type="text"
                  value={filters.state}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                  placeholder="Filter by state"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">District</label>
                <input
                  type="text"
                  value={filters.district}
                  onChange={(e) => handleFilterChange('district', e.target.value)}
                  placeholder="Filter by district"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Verification</label>
                <select
                  value={filters.verification_status}
                  onChange={(e) => handleFilterChange('verification_status', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Verification</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="md:col-span-4">
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Clear all filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Results Summary */}
        <div className="mb-4 flex justify-between items-center">
          <p className="text-sm text-gray-600">
            Showing {pagination.skip + 1} to {Math.min(pagination.skip + pagination.limit, pagination.total)} of {pagination.total} beneficiaries
          </p>
        </div>

        {/* Beneficiaries List */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading beneficiaries...</p>
            </div>
          ) : beneficiaries.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-600 mb-4">No beneficiaries found.</p>
              {canEdit() && (
                <Link
                  to="/beneficiaries/register"
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Register New Beneficiary
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Beneficiary
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Age/Gender
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Phone
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Verification
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {beneficiaries.map((beneficiary) => (
                      <tr 
                        key={beneficiary.beneficiary_id} 
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() => navigate(`/beneficiaries/${beneficiary.beneficiary_id}`)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="h-6 w-6 text-blue-600" />
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {beneficiary.personal_info?.name || 'N/A'}
                              </div>
                              <div className="text-xs text-gray-500">
                                ID: {beneficiary.beneficiary_id.slice(0, 8)}...
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {calculateAge(beneficiary.personal_info?.dob)} yrs
                          </div>
                          <div className="text-xs text-gray-500 capitalize">
                            {beneficiary.personal_info?.gender || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {beneficiary.personal_info?.phone || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{beneficiary.state || 'N/A'}</div>
                          <div className="text-xs text-gray-500">{beneficiary.district || 'N/A'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getVerificationBadge(beneficiary.verification_status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(beneficiary.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-3" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => navigate(`/beneficiaries/${beneficiary.beneficiary_id}`)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View Details"
                            >
                              <Eye className="h-5 w-5" />
                            </button>
                            {canEdit() && (
                              <button
                                onClick={() => navigate(`/beneficiaries/${beneficiary.beneficiary_id}`)}
                                className="text-green-600 hover:text-green-900"
                                title="Edit"
                              >
                                <Edit className="h-5 w-5" />
                              </button>
                            )}
                            {canVerify() && beneficiary.verification_status === 'pending' && (
                              <button
                                onClick={() => navigate(`/beneficiaries/${beneficiary.beneficiary_id}`)}
                                className="text-orange-600 hover:text-orange-900"
                                title="Verify"
                              >
                                <CheckCircle className="h-5 w-5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t">
                <button
                  onClick={handlePreviousPage}
                  disabled={pagination.skip === 0}
                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg ${
                    pagination.skip === 0
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                  }`}
                >
                  <ChevronLeft className="h-5 w-5 mr-1" />
                  Previous
                </button>
                <span className="text-sm text-gray-700">
                  Page {Math.floor(pagination.skip / pagination.limit) + 1} of {Math.ceil(pagination.total / pagination.limit)}
                </span>
                <button
                  onClick={handleNextPage}
                  disabled={pagination.skip + pagination.limit >= pagination.total}
                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg ${
                    pagination.skip + pagination.limit >= pagination.total
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                  }`}
                >
                  Next
                  <ChevronRight className="h-5 w-5 ml-1" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Beneficiaries;
