import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Eye, BarChart3, TrendingUp, DollarSign, Users } from 'lucide-react';
import { projectsAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Layout from '../components/layout/Layout';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    state: '',
    district: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ skip: 0, limit: 20 });
  const [demoMode, setDemoMode] = useState(false);
  
  const navigate = useNavigate();
  const { user } = useAuth();

  // Demo data for showcase
  const demoProjects = [
    {
      project_id: 'demo-proj-001',
      project_name: 'Digital Skills Training Program',
      category: 'skill_development',
      status: 'active',
      description: 'Comprehensive digital literacy and computer skills training for SC beneficiaries, including basic computing, internet usage, and digital payment systems.',
      state: 'Maharashtra',
      district: 'Mumbai',
      budget_allocated: 12000000,
      budget_utilized: 9600000,
      budget_utilization_percentage: 80,
      target_beneficiaries: 500,
      enrolled_beneficiaries: 478,
      enrollment_percentage: 95.6
    },
    {
      project_id: 'demo-proj-002',
      project_name: 'Women Entrepreneurship Initiative',
      category: 'income_generation',
      status: 'active',
      description: 'Supporting women entrepreneurs from SC communities with seed funding, business training, and mentorship for starting small businesses.',
      state: 'Gujarat',
      district: 'Ahmedabad',
      budget_allocated: 8500000,
      budget_utilized: 6800000,
      budget_utilization_percentage: 80,
      target_beneficiaries: 300,
      enrolled_beneficiaries: 267,
      enrollment_percentage: 89.0
    },
    {
      project_id: 'demo-proj-003',
      project_name: 'Rural Infrastructure Development',
      category: 'infrastructure',
      status: 'active',
      description: 'Building community centers and skill development facilities in rural areas to provide better access to training and resources for SC communities.',
      state: 'Rajasthan',
      district: 'Jaipur',
      budget_allocated: 25000000,
      budget_utilized: 18750000,
      budget_utilization_percentage: 75,
      target_beneficiaries: 450,
      enrolled_beneficiaries: 389,
      enrollment_percentage: 86.4
    },
    {
      project_id: 'demo-proj-004',
      project_name: 'Dairy Farming Support Scheme',
      category: 'income_generation',
      status: 'active',
      description: 'Providing dairy animals, training, and market linkages to SC families for sustainable income generation through dairy farming.',
      state: 'Punjab',
      district: 'Ludhiana',
      budget_allocated: 15000000,
      budget_utilized: 13500000,
      budget_utilization_percentage: 90,
      target_beneficiaries: 250,
      enrolled_beneficiaries: 234,
      enrollment_percentage: 93.6
    },
    {
      project_id: 'demo-proj-005',
      project_name: 'Tailoring & Fashion Design Training',
      category: 'skill_development',
      status: 'active',
      description: 'Advanced tailoring, fashion design, and garment manufacturing training with placement assistance in textile industry.',
      state: 'Tamil Nadu',
      district: 'Chennai',
      budget_allocated: 9000000,
      budget_utilized: 7200000,
      budget_utilization_percentage: 80,
      target_beneficiaries: 200,
      enrolled_beneficiaries: 187,
      enrollment_percentage: 93.5
    },
    {
      project_id: 'demo-proj-006',
      project_name: 'Solar Panel Installation Training',
      category: 'skill_development',
      status: 'planned',
      description: 'Training program for solar panel installation, maintenance, and repair skills to support green energy initiatives.',
      state: 'Karnataka',
      district: 'Bangalore',
      budget_allocated: 11000000,
      budget_utilized: 0,
      budget_utilization_percentage: 0,
      target_beneficiaries: 180,
      enrolled_beneficiaries: 0,
      enrollment_percentage: 0
    },
    {
      project_id: 'demo-proj-007',
      project_name: 'Handicraft Promotion & Marketing',
      category: 'income_generation',
      status: 'active',
      description: 'Supporting traditional handicraft artisans with modern marketing techniques, e-commerce platforms, and market access.',
      state: 'West Bengal',
      district: 'Kolkata',
      budget_allocated: 7500000,
      budget_utilized: 6000000,
      budget_utilization_percentage: 80,
      target_beneficiaries: 150,
      enrolled_beneficiaries: 138,
      enrollment_percentage: 92.0
    },
    {
      project_id: 'demo-proj-008',
      project_name: 'Mobile Repair Training Center',
      category: 'skill_development',
      status: 'active',
      description: 'Comprehensive mobile phone and electronics repair training program with certification and entrepreneurship support.',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      budget_allocated: 6500000,
      budget_utilized: 5200000,
      budget_utilization_percentage: 80,
      target_beneficiaries: 120,
      enrolled_beneficiaries: 108,
      enrollment_percentage: 90.0
    },
    {
      project_id: 'demo-proj-009',
      project_name: 'Community Health Worker Training',
      category: 'skill_development',
      status: 'completed',
      description: 'Training SC beneficiaries as community health workers to improve healthcare access in underserved areas.',
      state: 'Bihar',
      district: 'Patna',
      budget_allocated: 8000000,
      budget_utilized: 7600000,
      budget_utilization_percentage: 95,
      target_beneficiaries: 100,
      enrolled_beneficiaries: 100,
      enrollment_percentage: 100
    },
    {
      project_id: 'demo-proj-010',
      project_name: 'Agricultural Equipment Subsidy',
      category: 'income_generation',
      status: 'active',
      description: 'Providing subsidized agricultural equipment and training to SC farmers for improved farming productivity and income.',
      state: 'Haryana',
      district: 'Karnal',
      budget_allocated: 18000000,
      budget_utilized: 14400000,
      budget_utilization_percentage: 80,
      target_beneficiaries: 350,
      enrolled_beneficiaries: 312,
      enrollment_percentage: 89.1
    },
    {
      project_id: 'demo-proj-011',
      project_name: 'Water Supply Infrastructure',
      category: 'infrastructure',
      status: 'on_hold',
      description: 'Construction of water supply systems and sanitation facilities in SC-dominated villages for improved living conditions.',
      state: 'Madhya Pradesh',
      district: 'Bhopal',
      budget_allocated: 30000000,
      budget_utilized: 12000000,
      budget_utilization_percentage: 40,
      target_beneficiaries: 600,
      enrolled_beneficiaries: 240,
      enrollment_percentage: 40.0
    },
    {
      project_id: 'demo-proj-012',
      project_name: 'Beauty Parlor Training & Setup',
      category: 'income_generation',
      status: 'active',
      description: 'Professional beauty and cosmetology training with support for setting up own beauty parlors and salons.',
      state: 'Delhi',
      district: 'New Delhi',
      budget_allocated: 5500000,
      budget_utilized: 4400000,
      budget_utilization_percentage: 80,
      target_beneficiaries: 80,
      enrolled_beneficiaries: 72,
      enrollment_percentage: 90.0
    }
  ];

  const demoStats = {
    total_projects: 12,
    total_budget_allocated: 156000000,
    total_budget_utilized: 105640000,
    budget_utilization_percentage: 67.7,
    total_target_beneficiaries: 3380,
    total_enrolled_beneficiaries: 2825,
    by_category: {
      income_generation: 5,
      skill_development: 5,
      infrastructure: 2
    },
    by_status: {
      planned: 1,
      active: 9,
      completed: 1,
      on_hold: 1
    }
  };
  
  useEffect(() => {
    fetchProjects();
    fetchStatistics();
  }, [filters, pagination, searchTerm, demoMode]);
  
  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    
    try {
      if (demoMode) {
        // Use demo data with filtering
        setTimeout(() => {
          let filteredProjects = [...demoProjects];
          
          // Apply filters
          if (filters.category) {
            filteredProjects = filteredProjects.filter(p => p.category === filters.category);
          }
          if (filters.status) {
            filteredProjects = filteredProjects.filter(p => p.status === filters.status);
          }
          if (searchTerm) {
            const search = searchTerm.toLowerCase();
            filteredProjects = filteredProjects.filter(p => 
              p.project_name.toLowerCase().includes(search) ||
              p.description.toLowerCase().includes(search)
            );
          }
          
          setProjects(filteredProjects);
          setLoading(false);
        }, 300);
      } else {
        const params = {
          ...filters,
          search: searchTerm || undefined,
          skip: pagination.skip,
          limit: pagination.limit
        };
        
        const result = await projectsAPI.list(params);
        setProjects(result.projects || []);
        setLoading(false);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load projects');
      setLoading(false);
    }
  };
  
  const fetchStatistics = async () => {
    try {
      if (demoMode) {
        setStats(demoStats);
      } else {
        const result = await projectsAPI.getStatistics(filters.state, filters.district);
        setStats(result.statistics);
      }
    } catch (err) {
      console.error('Failed to load statistics:', err);
    }
  };

  const toggleDemoMode = () => {
    setDemoMode(!demoMode);
  };
  
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, skip: 0 }));
  };
  
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPagination(prev => ({ ...prev, skip: 0 }));
  };
  
  const getCategoryColor = (category) => {
    switch(category) {
      case 'income_generation': return 'bg-green-100 text-green-800';
      case 'skill_development': return 'bg-blue-100 text-blue-800';
      case 'infrastructure': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };
  
  const getStatusColor = (status) => {
    switch(status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'planned': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'on_hold': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };
  
  const canCreateProject = () => {
    return ['central_admin', 'state_officer', 'district_officer'].includes(user?.role);
  };
  
  const formatCategory = (category) => {
    if (!category) return '';
    return category.replace(/_/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };
  
  const formatStatus = (status) => {
    if (!status) return '';
    return status.replace(/_/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };
  
  return (
    <Layout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
            <p className="text-gray-600">Manage GIA projects across India</p>
            {demoMode && (
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                <span className="w-2 h-2 bg-purple-600 rounded-full animate-pulse"></span>
                Demo Mode - Showing 12 sample projects
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Demo Data Toggle */}
            <button
              onClick={toggleDemoMode}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                demoMode
                  ? 'bg-purple-600 text-white hover:bg-purple-700'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              📊 Demo Data
            </button>

            {canCreateProject() && (
              <button
                onClick={() => navigate('/projects/create')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Create Project
              </button>
            )}
          </div>
        </div>
        
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-md p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Projects</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total_projects}</p>
                </div>
                <BarChart3 className="w-10 h-10 text-blue-600" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Budget Allocated</p>
                  <p className="text-2xl font-bold text-gray-900">₹{(stats.total_budget_allocated / 10000000).toFixed(2)}Cr</p>
                </div>
                <DollarSign className="w-10 h-10 text-green-600" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Budget Utilized</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.budget_utilization_percentage}%</p>
                </div>
                <TrendingUp className="w-10 h-10 text-orange-600" />
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Beneficiaries</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total_enrolled_beneficiaries}/{stats.total_target_beneficiaries}</p>
                </div>
                <Users className="w-10 h-10 text-purple-600" />
              </div>
            </div>
          </div>
        )}
        
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={handleSearch}
                placeholder="Search projects by name, code, or description..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <Filter className="w-5 h-5" />
              Filters
            </button>
          </div>
          
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 pt-4 border-t">
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Categories</option>
                <option value="income_generation">Income Generation</option>
                <option value="skill_development">Skill Development</option>
                <option value="infrastructure">Infrastructure</option>
              </select>
              
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Statuses</option>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}
        </div>
        
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading projects...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No projects found</p>
            {canCreateProject() && (
              <button
                onClick={() => navigate('/projects/create')}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create First Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div key={project.project_id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="font-semibold text-lg text-gray-900 flex-1">{project.project_name}</h3>
                    <div className="flex gap-2">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(project.category)}`}>
                        {formatCategory(project.category)}
                      </span>
                    </div>
                  </div>
                  
                  <div className={`inline-block px-3 py-1 text-xs font-medium rounded-full mb-4 ${getStatusColor(project.status)}`}>
                    {formatStatus(project.status)}
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{project.description}</p>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Location:</span>
                      <span className="font-medium">{project.district}, {project.state}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-600">Budget:</span>
                      <span className="font-medium">₹{(project.budget_allocated / 100000).toFixed(2)}L</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-600">Utilization:</span>
                      <span className="font-medium">{project.budget_utilization_percentage || 0}%</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-600">Enrolled:</span>
                      <span className="font-medium">{project.enrolled_beneficiaries}/{project.target_beneficiaries}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${project.enrollment_percentage || 0}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{project.enrollment_percentage || 0}% enrolled</p>
                  </div>
                </div>
                
                <div className="border-t px-6 py-3 bg-gray-50 flex justify-end gap-2">
                  <button
                    onClick={() => navigate(`/projects/${project.project_id}`)}
                    className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-1"
                  >
                    <Eye className="w-4 h-4" />
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Projects;
