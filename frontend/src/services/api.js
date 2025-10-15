/**
 * API Service Layer
 * Centralized axios instance with authentication and error handling
 */

import axios from 'axios';

// Get backend URL from environment variables
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Create axios instance
const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds
});

// Request interceptor - Add auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Handle 401 Unauthorized - Token expired or invalid
      if (error.response.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
      
      // Handle 403 Forbidden - No permission
      if (error.response.status === 403) {
        console.error('Access denied:', error.response.data.detail);
      }
    }
    return Promise.reject(error);
  }
);

// =====================================================
// AUTHENTICATION APIs
// =====================================================

export const authAPI = {
  /**
   * Register a new user
   */
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  /**
   * Login user
   */
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  /**
   * Get current user profile
   */
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  /**
   * Refresh access token
   */
  refreshToken: async () => {
    const response = await api.post('/auth/refresh');
    return response.data;
  },

  /**
   * Change password
   */
  changePassword: async (passwords) => {
    const response = await api.post('/auth/change-password', passwords);
    return response.data;
  },

  /**
   * Logout user
   */
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  /**
   * List users (Admin only)
   */
  listUsers: async (params = {}) => {
    const response = await api.get('/auth/users', { params });
    return response.data;
  },

  /**
   * Get user by ID (Admin only)
   */
  getUserById: async (userId) => {
    const response = await api.get(`/auth/users/${userId}`);
    return response.data;
  },
};

// =====================================================
// SYSTEM APIs
// =====================================================

export const systemAPI = {
  /**
   * Health check
   */
  healthCheck: async () => {
    const response = await api.get('/health');
    return response.data;
  },

  /**
   * Get all enums
   */
  getEnums: async () => {
    const response = await api.get('/enums');
    return response.data;
  },

  /**
   * Get all roles
   */
  getRoles: async () => {
    const response = await api.get('/roles');
    return response.data;
  },

  /**
   * Get role permissions
   */
  getRolePermissions: async (role) => {
    const response = await api.get(`/roles/${role}/permissions`);
    return response.data;
  },
};

// =====================================================
// BENEFICIARIES APIs
// =====================================================

export const beneficiariesAPI = {
  /**
   * Register new beneficiary
   */
  register: async (data) => {
    const response = await api.post('/beneficiaries/register', data);
    return response.data;
  },
  
  /**
   * List beneficiaries with filters and pagination
   */
  list: async (params = {}) => {
    const response = await api.get('/beneficiaries', { params });
    return response.data;
  },
  
  /**
   * Get beneficiary by ID
   */
  getById: async (id) => {
    const response = await api.get(`/beneficiaries/${id}`);
    return response.data;
  },
  
  /**
   * Update beneficiary information
   */
  update: async (id, data) => {
    const response = await api.put(`/beneficiaries/${id}`, data);
    return response.data;
  },
  
  /**
   * Delete beneficiary (soft delete - sets status to inactive)
   */
  delete: async (id) => {
    const response = await api.delete(`/beneficiaries/${id}`);
    return response.data;
  },
  
  /**
   * Advanced search for beneficiaries
   */
  search: async (params) => {
    const response = await api.get('/beneficiaries/search/advanced', { params });
    return response.data;
  },
  
  /**
   * Verify or reject beneficiary
   */
  verify: async (id, data) => {
    const response = await api.post(`/beneficiaries/${id}/verify`, data);
    return response.data;
  },

  /**
   * Export beneficiaries to Excel or CSV
   */
  export: async (params = {}) => {
    const response = await api.get('/beneficiaries/export/file', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },

  /**
   * Perform bulk action on beneficiaries
   */
  bulkAction: async (data) => {
    const response = await api.post('/beneficiaries/bulk-action', data);
    return response.data;
  },

  /**
   * Get beneficiaries statistics
   */
  getStats: async (params = {}) => {
    const response = await api.get('/beneficiaries/stats/summary', { params });
    return response.data;
  },
};

// =====================================================
// PROJECTS APIs (To be implemented in Phase 5)
// =====================================================

export const projectsAPI = {
  // Create project
  create: async (projectData) => {
    const response = await api.post('/projects', projectData);
    return response.data;
  },
  
  // List projects with filters
  list: async (params = {}) => {
    const response = await api.get('/projects', { params });
    return response.data;
  },
  
  // Get project by ID
  getById: async (projectId) => {
    const response = await api.get(`/projects/${projectId}`);
    return response.data;
  },
  
  // Update project
  update: async (projectId, updateData) => {
    const response = await api.put(`/projects/${projectId}`, updateData);
    return response.data;
  },
  
  // Delete project
  delete: async (projectId) => {
    const response = await api.delete(`/projects/${projectId}`);
    return response.data;
  },
  
  // Add milestone
  addMilestone: async (projectId, milestoneData) => {
    const response = await api.post(`/projects/${projectId}/milestones`, milestoneData);
    return response.data;
  },
  
  // Update milestone
  updateMilestone: async (projectId, milestoneId, updateData) => {
    const response = await api.put(`/projects/${projectId}/milestones/${milestoneId}`, updateData);
    return response.data;
  },
  
  // Get statistics
  getStatistics: async (state = null, district = null) => {
    const params = {};
    if (state) params.state = state;
    if (district) params.district = district;
    
    const response = await api.get('/projects/stats/summary', { params });
    return response.data;
  }
};

// =====================================================
// APPLICATIONS APIs (To be implemented in Phase 6)
// =====================================================

export const applicationsAPI = {
  /**
   * Submit new application
   */
  submit: async (data) => {
    const response = await api.post('/applications/submit', data);
    return response.data;
  },

  /**
   * List applications with filters
   */
  list: async (params = {}) => {
    const response = await api.get('/applications', { params });
    return response.data;
  },

  /**
   * Get application by ID
   */
  getById: async (id) => {
    const response = await api.get(`/applications/${id}`);
    return response.data;
  },

  /**
   * Update application status
   */
  updateStatus: async (id, data) => {
    const response = await api.put(`/applications/${id}/status`, data);
    return response.data;
  },

  /**
   * Add comment to application
   */
  addComment: async (id, comment) => {
    const response = await api.post(`/applications/${id}/comment`, { comment });
    return response.data;
  },

  /**
   * Approve application
   */
  approve: async (id, notes = null) => {
    const response = await api.post(`/applications/${id}/approve`, { notes });
    return response.data;
  },

  /**
   * Reject application
   */
  reject: async (id, reason) => {
    const response = await api.post(`/applications/${id}/reject`, { reason });
    return response.data;
  },

  /**
   * Get application statistics
   */
  getStats: async () => {
    const response = await api.get('/applications/stats/summary');
    return response.data;
  },
};

// =====================================================
// DOCUMENTS APIs (To be implemented in Phase 3)
// =====================================================

export const documentsAPI = {
  /**
   * Upload document
   */
  upload: async (formData, onUploadProgress) => {
    const response = await api.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: onUploadProgress || ((progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        console.log('Upload progress:', percentCompleted + '%');
      }),
    });
    return response.data;
  },

  /**
   * Get document metadata
   */
  getById: async (id) => {
    const response = await api.get(`/documents/${id}`);
    return response.data;
  },

  /**
   * Download document
   */
  download: async (id) => {
    const response = await api.get(`/documents/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },

  /**
   * Get preview URL for document
   */
  getPreviewUrl: (id) => {
    const token = localStorage.getItem('access_token');
    return `${BACKEND_URL}/api/documents/${id}/preview${token ? `?token=${token}` : ''}`;
  },

  /**
   * Delete document
   */
  delete: async (id) => {
    const response = await api.delete(`/documents/${id}`);
    return response.data;
  },

  /**
   * Get documents for beneficiary
   */
  getByBeneficiary: async (beneficiaryId, params = {}) => {
    const response = await api.get(`/documents/beneficiary/${beneficiaryId}/list`, {
      params,
    });
    return response.data;
  },

  /**
   * Verify document
   */
  verify: async (id, data) => {
    const formData = new FormData();
    formData.append('verification_status', data.verification_status);
    if (data.verification_notes) {
      formData.append('verification_notes', data.verification_notes);
    }
    if (data.extracted_data) {
      formData.append('extracted_data', JSON.stringify(data.extracted_data));
    }

    const response = await api.post(`/documents/${id}/verify`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Get document types
   */
  getTypes: async () => {
    const response = await api.get('/documents/types/list');
    return response.data;
  },

  /**
   * List all documents with filters
   */
  list: async (params = {}) => {
    const response = await api.get('/documents', { params });
    return response.data;
  },
};

// =====================================================
// AI APIs
// =====================================================

export const aiAPI = {
  /**
   * Assess beneficiary eligibility
   */
  assessEligibility: async (data) => {
    const response = await api.post('/ai/assess-eligibility', data);
    return response.data;
  },

  /**
   * Reassess existing beneficiary
   */
  reassess: async (beneficiaryId) => {
    const response = await api.post(`/ai/reassess/${beneficiaryId}`);
    return response.data;
  },

  /**
   * Check AI service health
   */
  healthCheck: async () => {
    const response = await api.get('/ai/health');
    return response.data;
  },

  /**
   * Verify document with AI
   */
  verifyDocument: async (documentId, crossValidate = true) => {
    const response = await api.post('/ai/verify-document', {
      document_id: documentId,
      cross_validate: crossValidate,
    });
    return response.data;
  },

  /**
   * Batch verify all documents for beneficiary
   */
  batchVerifyDocuments: async (beneficiaryId, documentTypes = null) => {
    const response = await api.post('/ai/batch-verify-documents', {
      beneficiary_id: beneficiaryId,
      document_types: documentTypes,
    });
    return response.data;
  },

  /**
   * Get AI-powered project recommendations for beneficiary
   */
  recommendProjects: async (beneficiaryId, topN = 10) => {
    const response = await api.post('/ai/recommend-projects', {
      beneficiary_id: beneficiaryId,
      top_n: topN,
    });
    return response.data;
  },

  /**
   * Natural language query
   */
  processQuery: async (query) => {
    const response = await api.post('/ai/query', {
      query: query
    });
    return response.data;
  },

  /**
   * Detect fraud patterns for a beneficiary
   */
  detectFraud: async (beneficiaryId) => {
    const response = await api.post('/ai/detect-fraud', {
      beneficiary_id: beneficiaryId
    });
    return response.data;
  },

  /**
   * Get list of fraud alerts
   */
  getFraudAlerts: async (alertLevel = null, limit = 50) => {
    const params = { limit };
    if (alertLevel) params.alert_level = alertLevel;
    
    const response = await api.get('/ai/fraud-alerts', { params });
    return response.data;
  },
};

// =====================================================
// ANALYTICS APIs
// =====================================================

export const analyticsAPI = {
  /**
   * Get dashboard overview data
   */
  getOverview: async () => {
    const response = await api.get('/analytics/overview');
    return response.data;
  },

  /**
   * Get beneficiaries analytics
   * @param {string} period - "7d", "30d", "90d", "1y", "all"
   */
  getBeneficiariesAnalytics: async (period = '30d') => {
    const response = await api.get('/analytics/beneficiaries', {
      params: { period }
    });
    return response.data;
  },

  /**
   * Get projects analytics
   * @param {string} period - "7d", "30d", "90d", "1y", "all"
   */
  getProjectsAnalytics: async (period = '30d') => {
    const response = await api.get('/analytics/projects', {
      params: { period }
    });
    return response.data;
  },

  /**
   * Get geographic distribution
   * @param {string} level - "state" or "district"
   */
  getGeographicDistribution: async (level = 'state') => {
    const response = await api.get('/analytics/geographic', {
      params: { level }
    });
    return response.data;
  },

  /**
   * Get trends analysis
   * @param {string} metric - "registrations", "applications", "approvals"
   * @param {string} period - "7d", "30d", "90d", "1y"
   * @param {string} groupBy - "day", "week", "month"
   */
  getTrends: async (metric = 'registrations', period = '30d', groupBy = 'day') => {
    const response = await api.get('/analytics/trends', {
      params: { metric, period, group_by: groupBy }
    });
    return response.data;
  },

  /**
   * Get AI-generated insights
   */
  getAIInsights: async () => {
    const response = await api.get('/analytics/ai-insights');
    return response.data;
  },
};

// ====================================================
// REPORTS APIs
// ====================================================

export const reportsAPI = {
  /**
   * Generate a new report
   */
  generate: async (reportType, format, reportName = null, filters = null) => {
    const response = await api.post('/reports/generate', null, {
      params: {
        report_type: reportType,
        format: format,
        report_name: reportName,
        filters: filters
      }
    });
    return response.data;
  },

  /**
   * Get available report templates
   */
  getTemplates: async () => {
    const response = await api.get('/reports/templates');
    return response.data;
  },

  /**
   * List generated reports
   */
  list: async (params = {}) => {
    const response = await api.get('/reports/list', { params });
    return response.data;
  },

  /**
   * Get report details by ID
   */
  getById: async (reportId) => {
    const response = await api.get(`/reports/${reportId}`);
    return response.data;
  },

  /**
   * Download report file
   */
  download: async (reportId) => {
    const response = await api.get(`/reports/${reportId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  /**
   * Delete a report
   */
  delete: async (reportId) => {
    const response = await api.delete(`/reports/${reportId}`);
    return response.data;
  }
};

export default api;
