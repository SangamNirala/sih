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
};

// =====================================================
// PROJECTS APIs (To be implemented in Phase 5)
// =====================================================

export const projectsAPI = {
  // Placeholder for future implementation
  list: async (params = {}) => {
    const response = await api.get('/projects', { params });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },
  
  create: async (data) => {
    const response = await api.post('/projects', data);
    return response.data;
  },
};

// =====================================================
// APPLICATIONS APIs (To be implemented in Phase 6)
// =====================================================

export const applicationsAPI = {
  // Placeholder for future implementation
  list: async (params = {}) => {
    const response = await api.get('/applications', { params });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/applications/${id}`);
    return response.data;
  },
  
  submit: async (data) => {
    const response = await api.post('/applications/submit', data);
    return response.data;
  },
};

// =====================================================
// DOCUMENTS APIs (To be implemented in Phase 3)
// =====================================================

export const documentsAPI = {
  // Placeholder for future implementation
  upload: async (formData) => {
    const response = await api.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/documents/${id}`);
    return response.data;
  },
};

export default api;
