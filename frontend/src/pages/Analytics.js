/**
 * Analytics Page
 * Comprehensive analytics dashboard with real-time metrics, charts, and AI insights
 */

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Users,
  Briefcase,
  FileCheck,
  AlertTriangle,
  CheckCircle,
  XCircle,
  BarChart3,
  PieChart as PieChartIcon,
  MapPin,
  Calendar,
  Lightbulb,
  RefreshCw,
  Download,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import Layout from '../components/layout/Layout';
import { analyticsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

const Analytics = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('30d');
  const [demoMode, setDemoMode] = useState(false);
  
  // State for different analytics data
  const [overview, setOverview] = useState(null);
  const [beneficiariesAnalytics, setBeneficiariesAnalytics] = useState(null);
  const [projectsAnalytics, setProjectsAnalytics] = useState(null);
  const [trends, setTrends] = useState(null);
  const [aiInsights, setAIInsights] = useState(null);

  // Demo data for showcase
  const demoData = {
    overview: {
      user_role: 'central_admin',
      user_name: user?.name || 'Demo User',
      generated_at: new Date().toISOString(),
      beneficiaries: {
        total: 12547,
        verified: 10234,
        by_status: {
          active: 9856,
          inactive: 1245,
          completed: 1446
        },
        by_verification: {
          verified: 10234,
          pending: 1890,
          rejected: 423
        },
        avg_ai_score: 78.5
      },
      projects: {
        total: 156,
        active: 89,
        by_category: {
          income_generation: 67,
          skill_development: 52,
          infrastructure: 37
        },
        by_status: {
          planned: 23,
          active: 89,
          completed: 38,
          on_hold: 6
        },
        budget: {
          allocated: 450000000,
          utilized: 342000000,
          utilization_rate: 76.0
        }
      },
      applications: {
        total: 15678,
        pending_actions: 234,
        approved: 12456,
        by_status: {
          submitted: 145,
          ai_eligible: 89,
          field_verification: 67,
          district_review: 45,
          state_approval: 23,
          approved: 12456,
          rejected: 2853
        },
        success_rate: 81.4
      },
      documents: {
        total: 48567,
        by_verification: {
          verified: 38234,
          pending: 7823,
          flagged: 1234,
          rejected: 1276
        }
      },
      role_metrics: {
        states_covered: 28,
        districts_covered: 456,
        total_budget_crores: 450
      }
    },
    beneficiariesAnalytics: {
      period: period,
      summary: {
        total: 12547,
        active: 9856,
        verified: 10234,
        verification_rate: 81.6
      },
      registration_trend: Array.from({ length: 30 }, (_, i) => ({
        date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        count: Math.floor(Math.random() * 50) + 150
      })),
      gender_distribution: [
        { gender: 'Male', count: 6234 },
        { gender: 'Female', count: 5890 },
        { gender: 'Other', count: 423 }
      ],
      age_distribution: [
        { age_range: '18-25', count: 2345 },
        { age_range: '26-35', count: 4567 },
        { age_range: '36-45', count: 3456 },
        { age_range: '46-55', count: 1678 },
        { age_range: '56-60', count: 501 }
      ],
      education_distribution: [
        { education: 'Primary', count: 2345 },
        { education: 'Secondary', count: 3456 },
        { education: 'Higher Secondary', count: 2890 },
        { education: 'Graduate', count: 2456 },
        { education: 'Post Graduate', count: 1400 }
      ],
      income_distribution: [
        { income_range: '₹0-50k', count: 4567 },
        { income_range: '₹50-100k', count: 3890 },
        { income_range: '₹100-150k', count: 2456 },
        { income_range: '₹150-200k', count: 1234 },
        { income_range: '₹200k+', count: 400 }
      ],
      ai_score_distribution: [
        { score_range: '0-20', count: 234 },
        { score_range: '21-40', count: 678 },
        { score_range: '41-60', count: 2345 },
        { score_range: '61-80', count: 5678 },
        { score_range: '81-100', count: 3612 }
      ],
      status_distribution: [
        { status: 'Active', count: 9856 },
        { status: 'Inactive', count: 1245 },
        { status: 'Completed', count: 1446 }
      ],
      verification_distribution: [
        { status: 'Verified', count: 10234 },
        { status: 'Pending', count: 1890 },
        { status: 'Rejected', count: 423 }
      ]
    },
    projectsAnalytics: {
      period: period,
      by_category: [
        {
          category: 'income_generation',
          count: 67,
          total_budget_allocated: 18000000000,
          total_budget_utilized: 13500000000,
          utilization_rate: 75.0
        },
        {
          category: 'skill_development',
          count: 52,
          total_budget_allocated: 15600000000,
          total_budget_utilized: 12480000000,
          utilization_rate: 80.0
        },
        {
          category: 'infrastructure',
          count: 37,
          total_budget_allocated: 11400000000,
          total_budget_utilized: 8208000000,
          utilization_rate: 72.0
        }
      ],
      by_status: [
        { status: 'planned', count: 23 },
        { status: 'active', count: 89 },
        { status: 'completed', count: 38 },
        { status: 'on_hold', count: 6 }
      ],
      budget: {
        total_allocated: 450000000,
        total_utilized: 342000000,
        remaining: 108000000,
        utilization_rate: 76.0,
        avg_project_budget: 2884615,
        avg_project_utilization: 2192308
      },
      top_projects: [
        {
          project_id: 'proj-1',
          project_name: 'Digital Skills Training Program',
          category: 'skill_development',
          target_beneficiaries: 500,
          enrolled_beneficiaries: 478,
          enrollment_rate: 95.6
        },
        {
          project_id: 'proj-2',
          project_name: 'Women Entrepreneurship Initiative',
          category: 'income_generation',
          target_beneficiaries: 300,
          enrolled_beneficiaries: 267,
          enrollment_rate: 89.0
        },
        {
          project_id: 'proj-3',
          project_name: 'Rural Infrastructure Development',
          category: 'infrastructure',
          target_beneficiaries: 450,
          enrolled_beneficiaries: 389,
          enrollment_rate: 86.4
        }
      ],
      summary: {
        total: 156,
        active: 89,
        completed: 38,
        completion_rate: 24.4
      }
    },
    trends: {
      metric: 'registrations',
      period: period,
      group_by: 'day',
      data: Array.from({ length: 30 }, (_, i) => ({
        period: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        count: Math.floor(Math.random() * 50) + 150 + (i * 2)
      }))
    },
    aiInsights: {
      generated_at: new Date().toISOString(),
      role: user?.role || 'central_admin',
      insights: [
        {
          type: 'positive',
          category: 'AI Eligibility Assessment',
          message: 'AI accuracy is excellent at 87.3%. The system is effectively identifying eligible beneficiaries.'
        },
        {
          type: 'positive',
          category: 'Budget Utilization',
          message: 'Budget utilization rate of 76% is good. Projects are making efficient use of allocated funds.'
        },
        {
          type: 'warning',
          category: 'Application Processing',
          message: '234 applications are pending action. Consider expediting the review process to reduce backlog.'
        },
        {
          type: 'alert',
          category: 'Document Verification',
          message: '7,823 documents are pending AI verification. Batch processing recommended.'
        },
        {
          type: 'positive',
          category: 'Project Performance',
          message: 'Skill Development projects show highest enrollment rate at 95.6%. Excellent community engagement.'
        }
      ],
      recommendations: [
        'Focus on clearing the 234 pending applications to improve processing time',
        'Run batch document verification for the 7,823 pending documents',
        'Replicate success factors from top-performing projects to other initiatives',
        'Monitor the 6 on-hold projects and provide necessary support',
        'Continue current AI assessment strategy - 87.3% accuracy is excellent'
      ],
      ai_accuracy: {
        total_assessed: 12547,
        ai_eligible: 10890,
        human_verified: 10234,
        ai_eligibility_rate: 86.8,
        human_verification_rate: 81.6
      }
    }
  };

  // Fetch all analytics data
  const fetchAnalyticsData = async (showRefreshing = false) => {
    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      if (demoMode) {
        // Use demo data
        setTimeout(() => {
          setOverview(demoData.overview);
          setBeneficiariesAnalytics(demoData.beneficiariesAnalytics);
          setProjectsAnalytics(demoData.projectsAnalytics);
          setTrends(demoData.trends);
          setAIInsights(demoData.aiInsights);
          setLoading(false);
          setRefreshing(false);
        }, 500);
      } else {
        // Fetch real data from API
        const [
          overviewData,
          beneficiariesData,
          projectsData,
          trendsData,
          insightsData,
        ] = await Promise.all([
          analyticsAPI.getOverview(),
          analyticsAPI.getBeneficiariesAnalytics(period),
          analyticsAPI.getProjectsAnalytics(period),
          analyticsAPI.getTrends('registrations', period, 'day'),
          analyticsAPI.getAIInsights(),
        ]);

        setOverview(overviewData);
        setBeneficiariesAnalytics(beneficiariesData);
        setProjectsAnalytics(projectsData);
        setTrends(trendsData);
        setAIInsights(insightsData);
        setLoading(false);
        setRefreshing(false);
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError(err.response?.data?.detail || 'Failed to load analytics data');
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, [period, demoMode]);

  const toggleDemoMode = () => {
    setDemoMode(!demoMode);
  };

  const handleRefresh = () => {
    fetchAnalyticsData(true);
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
  };

  // Helper function to format numbers
  const formatNumber = (num) => {
    if (num >= 10000000) return `${(num / 10000000).toFixed(2)}Cr`;
    if (num >= 100000) return `${(num / 100000).toFixed(2)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num?.toString() || '0';
  };

  // Helper function to get insight badge color
  const getInsightColor = (type) => {
    switch (type) {
      case 'positive':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'alert':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-300';
    }
  };

  const getInsightIcon = (type) => {
    switch (type) {
      case 'positive':
        return <CheckCircle className="w-5 h-5" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5" />;
      case 'alert':
        return <XCircle className="w-5 h-5" />;
      default:
        return <Lightbulb className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
          <button
            onClick={() => fetchAnalyticsData()}
            className="mt-2 text-red-600 hover:text-red-800 underline"
          >
            Retry
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics Dashboard</h1>
            <p className="text-gray-600">
              Real-time insights and performance metrics for {user?.role?.replace('_', ' ')}
            </p>
            {demoMode && (
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                <span className="w-2 h-2 bg-purple-600 rounded-full animate-pulse"></span>
                Demo Mode - Showing sample data for showcase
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

            {/* Period Filter */}
            <div className="flex bg-white rounded-lg shadow-sm border border-gray-200">
              {['7d', '30d', '90d', '1y'].map((p) => (
                <button
                  key={p}
                  onClick={() => handlePeriodChange(p)}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    period === p
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  } ${p === '7d' ? 'rounded-l-lg' : ''} ${p === '1y' ? 'rounded-r-lg' : ''}`}
                >
                  {p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : p === '90d' ? '90 Days' : '1 Year'}
                </button>
              ))}
            </div>
            
            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Overview Statistics Cards */}
        {overview && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Beneficiaries Card */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Beneficiaries</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {formatNumber(overview.beneficiaries?.total || 0)}
                  </p>
                  <p className="text-sm text-green-600 mt-1">
                    ✓ {overview.beneficiaries?.verified || 0} verified
                  </p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Users className="w-8 h-8 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Projects Card */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Active Projects</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {overview.projects?.active || 0}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    of {overview.projects?.total || 0} total
                  </p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <Briefcase className="w-8 h-8 text-green-600" />
                </div>
              </div>
            </div>

            {/* Applications Card */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-yellow-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Pending Actions</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {overview.applications?.pending_actions || 0}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {overview.applications?.success_rate?.toFixed(1) || 0}% success rate
                  </p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-lg">
                  <FileCheck className="w-8 h-8 text-yellow-600" />
                </div>
              </div>
            </div>

            {/* AI Score Card */}
            <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Avg AI Score</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {overview.beneficiaries?.avg_ai_score?.toFixed(0) || 0}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    Eligibility Assessment
                  </p>
                </div>
                <div className="bg-purple-100 p-3 rounded-lg">
                  <TrendingUp className="w-8 h-8 text-purple-600" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Charts Row 1: Beneficiaries & Projects */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Beneficiary Status Distribution */}
          {beneficiariesAnalytics?.status_distribution && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Beneficiary Status</h2>
                <PieChartIcon className="w-5 h-5 text-gray-400" />
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={beneficiariesAnalytics.status_distribution.map((item) => ({
                      name: item.status,
                      value: item.count,
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {beneficiariesAnalytics.status_distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Project Categories */}
          {projectsAnalytics?.by_category && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Projects by Category</h2>
                <BarChart3 className="w-5 h-5 text-gray-400" />
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={projectsAnalytics.by_category.map((item) => ({
                    category: item.category.replace('_', ' '),
                    count: item.count,
                    budget: item.total_budget_allocated / 100000,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#3B82F6" name="Project Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Charts Row 2: Trends & Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Registration Trends */}
          {trends?.data && trends.data.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Registration Trends</h2>
                <Calendar className="w-5 h-5 text-gray-400" />
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={trends.data}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#3B82F6"
                    fillOpacity={1}
                    fill="url(#colorCount)"
                    name="Registrations"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Age Distribution */}
          {beneficiariesAnalytics?.age_distribution && beneficiariesAnalytics.age_distribution.length > 0 && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Age Distribution</h2>
                <Users className="w-5 h-5 text-gray-400" />
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={beneficiariesAnalytics.age_distribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="age_range" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#10B981" name="Beneficiaries" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Budget Analysis */}
        {projectsAnalytics?.budget && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Budget Analysis</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Total Allocated</p>
                <p className="text-2xl font-bold text-blue-600">
                  ₹{formatNumber(projectsAnalytics.budget.total_allocated)}
                </p>
              </div>
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Total Utilized</p>
                <p className="text-2xl font-bold text-green-600">
                  ₹{formatNumber(projectsAnalytics.budget.total_utilized)}
                </p>
              </div>
              <div className="bg-yellow-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Utilization Rate</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {projectsAnalytics.budget.utilization_rate?.toFixed(1) || 0}%
                </p>
              </div>
              <div className="bg-purple-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Remaining</p>
                <p className="text-2xl font-bold text-purple-600">
                  ₹{formatNumber(projectsAnalytics.budget.remaining)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* AI Insights */}
        {aiInsights?.insights && aiInsights.insights.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">AI-Generated Insights</h2>
              <Lightbulb className="w-5 h-5 text-yellow-500" />
            </div>
            <div className="space-y-3">
              {aiInsights.insights.map((insight, index) => (
                <div
                  key={index}
                  className={`flex items-start gap-3 p-4 rounded-lg border ${getInsightColor(insight.type)}`}
                >
                  {getInsightIcon(insight.type)}
                  <div className="flex-1">
                    <p className="font-medium mb-1">{insight.category}</p>
                    <p className="text-sm">{insight.message}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* AI Recommendations */}
            {aiInsights.recommendations && aiInsights.recommendations.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 mb-3">Recommendations for You</h3>
                <div className="space-y-2">
                  {aiInsights.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm text-gray-700">
                      <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Role-Specific Metrics */}
        {overview?.role_metrics && (
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow-md p-6 border border-blue-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Your Dashboard</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.entries(overview.role_metrics).map(([key, value]) => (
                <div key={key} className="bg-white rounded-lg p-4 shadow-sm">
                  <p className="text-sm text-gray-600 mb-1">
                    {key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {typeof value === 'number' ? formatNumber(value) : value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Analytics;
