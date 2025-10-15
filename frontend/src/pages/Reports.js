/**
 * Reports Page - Phase 8 Implementation
 * Generate, view, and download various reports in PDF and Excel formats
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Trash2, 
  File, 
  FileSpreadsheet, 
  Filter, 
  Calendar,
  Plus,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import { reportsAPI } from '../services/api';

const Reports = () => {
  const [templates, setTemplates] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generatingReports, setGeneratingReports] = useState({});
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [reportForm, setReportForm] = useState({
    report_name: '',
    format: 'pdf',
    filters: {}
  });

  // Demo reports data for showcase
  const demoReports = [
    {
      report_id: 'demo-1',
      report_name: 'Beneficiaries Report - Maharashtra - June 2025',
      report_type: 'beneficiaries',
      format: 'pdf',
      status: 'completed',
      file_size: 2457600, // 2.4 MB
      total_records: 1247,
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      completed_at: new Date(Date.now() - 2 * 60 * 60 * 1000 + 23000).toISOString(),
      generated_by_name: 'Rajesh Kumar',
      generated_by_role: 'state_officer'
    },
    {
      report_id: 'demo-2',
      report_name: 'Project Performance Report - Q2 2025',
      report_type: 'projects',
      format: 'excel',
      status: 'completed',
      file_size: 1835008, // 1.8 MB
      total_records: 89,
      created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 hours ago
      completed_at: new Date(Date.now() - 5 * 60 * 60 * 1000 + 18000).toISOString(),
      generated_by_name: 'Priya Singh',
      generated_by_role: 'district_officer'
    },
    {
      report_id: 'demo-3',
      report_name: 'Budget Utilization Certificate - May 2025',
      report_type: 'financial',
      format: 'pdf',
      status: 'completed',
      file_size: 1048576, // 1.0 MB
      total_records: 156,
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      completed_at: new Date(Date.now() - 24 * 60 * 60 * 1000 + 15000).toISOString(),
      generated_by_name: 'Amit Patel',
      generated_by_role: 'central_admin'
    },
    {
      report_id: 'demo-4',
      report_name: 'Application Statistics - All Districts',
      report_type: 'applications',
      format: 'excel',
      status: 'completed',
      file_size: 3145728, // 3.0 MB
      total_records: 2845,
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
      completed_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 45000).toISOString(),
      generated_by_name: 'Sunita Sharma',
      generated_by_role: 'state_officer'
    },
    {
      report_id: 'demo-5',
      report_name: 'Outcome Analysis Report - Skill Development Projects',
      report_type: 'outcomes',
      format: 'pdf',
      status: 'completed',
      file_size: 2621440, // 2.5 MB
      total_records: 567,
      created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
      completed_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000 + 30000).toISOString(),
      generated_by_name: 'Vikram Mehta',
      generated_by_role: 'district_officer'
    },
    {
      report_id: 'demo-6',
      report_name: 'Beneficiaries Report - Gujarat - Weekly',
      report_type: 'beneficiaries',
      format: 'excel',
      status: 'generating',
      file_size: null,
      total_records: null,
      created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutes ago
      completed_at: null,
      generated_by_name: 'Anjali Desai',
      generated_by_role: 'state_officer'
    },
    {
      report_id: 'demo-7',
      report_name: 'Project Budget Analysis - Infrastructure',
      report_type: 'financial',
      format: 'pdf',
      status: 'failed',
      file_size: null,
      total_records: null,
      created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
      completed_at: new Date(Date.now() - 29 * 60 * 1000).toISOString(),
      generated_by_name: 'Ramesh Gupta',
      generated_by_role: 'central_admin',
      error_message: 'Database connection timeout'
    },
    {
      report_id: 'demo-8',
      report_name: 'Beneficiaries List - Pune District',
      report_type: 'beneficiaries',
      format: 'pdf',
      status: 'completed',
      file_size: 524288, // 512 KB
      total_records: 234,
      created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
      completed_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000 + 12000).toISOString(),
      generated_by_name: 'Sneha Joshi',
      generated_by_role: 'field_worker'
    }
  ];

  useEffect(() => {
    fetchData();
  }, [demoMode]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (demoMode) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));
        setTemplates([
          {
            id: 'beneficiaries_list',
            name: 'Beneficiaries List Report',
            type: 'beneficiaries',
            description: 'Complete list of beneficiaries with filters',
            available_formats: ['pdf', 'excel']
          },
          {
            id: 'project_performance',
            name: 'Project Performance Report',
            type: 'projects',
            description: 'Detailed project performance metrics',
            available_formats: ['pdf', 'excel']
          },
          {
            id: 'budget_utilization',
            name: 'Budget Utilization Certificate',
            type: 'financial',
            description: 'Budget allocation and utilization report',
            available_formats: ['pdf', 'excel']
          },
          {
            id: 'application_statistics',
            name: 'Application Statistics Report',
            type: 'applications',
            description: 'Application approval/rejection statistics',
            available_formats: ['pdf', 'excel']
          },
          {
            id: 'outcome_analysis',
            name: 'Outcome Analysis Report',
            type: 'outcomes',
            description: 'Beneficiary outcomes and success stories',
            available_formats: ['pdf', 'excel']
          }
        ]);
        setReports(demoReports);
      } else {
        const [templatesData, reportsData] = await Promise.all([
          reportsAPI.getTemplates(),
          reportsAPI.list({ limit: 50 })
        ]);
        setTemplates(templatesData.templates || []);
        setReports(reportsData.reports || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      // Show empty state on error when not in demo mode
      if (!demoMode) {
        setTemplates([]);
        setReports([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = (template) => {
    setSelectedTemplate(template);
    setReportForm({
      report_name: template.name,
      format: 'pdf',
      filters: {}
    });
    setShowGenerateModal(true);
  };

  const handleSubmitGenerate = async () => {
    if (!selectedTemplate) return;

    const reportId = `temp-${Date.now()}`;
    setGeneratingReports(prev => ({ ...prev, [reportId]: true }));
    setShowGenerateModal(false);

    try {
      await reportsAPI.generate(
        selectedTemplate.type,
        reportForm.format,
        reportForm.report_name,
        reportForm.filters
      );
      
      // Refresh reports list after generation
      setTimeout(() => {
        fetchData();
        setGeneratingReports(prev => {
          const newState = { ...prev };
          delete newState[reportId];
          return newState;
        });
      }, 2000);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report: ' + (error.response?.data?.detail || error.message));
      setGeneratingReports(prev => {
        const newState = { ...prev };
        delete newState[reportId];
        return newState;
      });
    }
  };

  const handleDownloadReport = async (report) => {
    // In demo mode, show a message instead of actual download
    if (demoMode) {
      alert(`Demo Mode: In production, "${report.report_name}.${report.format}" would be downloaded.\n\nFile Size: ${formatFileSize(report.file_size)}\nRecords: ${report.total_records}\nGenerated: ${formatDate(report.created_at)}`);
      return;
    }

    try {
      const blob = await reportsAPI.download(report.report_id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${report.report_name}.${report.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading report:', error);
      alert('Failed to download report');
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;

    // In demo mode, just remove from the list
    if (demoMode) {
      setReports(reports.filter(r => r.report_id !== reportId));
      return;
    }

    try {
      await reportsAPI.delete(reportId);
      setReports(reports.filter(r => r.report_id !== reportId));
    } catch (error) {
      console.error('Error deleting report:', error);
      alert('Failed to delete report');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'generating':
        return <Clock className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      completed: 'bg-green-100 text-green-800',
      generating: 'bg-blue-100 text-blue-800',
      failed: 'bg-red-100 text-red-800',
      pending: 'bg-gray-100 text-gray-800'
    };
    return styles[status] || styles.pending;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    return mb >= 1 ? `${mb.toFixed(2)} MB` : `${(bytes / 1024).toFixed(2)} KB`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-64">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div>
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Reports</h1>
            <p className="text-gray-600">Generate and download various reports in PDF and Excel formats</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setDemoMode(!demoMode)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                demoMode 
                  ? 'bg-purple-500 text-white hover:bg-purple-600' 
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              📊 Demo Data
            </button>
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Demo Mode Indicator */}
        {demoMode && (
          <div className="mb-6 bg-purple-50 border border-purple-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                <span className="font-semibold text-purple-900">Demo Mode</span>
              </div>
              <span className="text-purple-700">- Showing {demoReports.length} sample reports for showcase purposes</span>
            </div>
          </div>
        )}

        {/* Report Templates Grid */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Report Templates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <div
                key={template.id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <FileText className="w-10 h-10 text-blue-500" />
                  <button
                    onClick={() => handleGenerateReport(template)}
                    className="flex items-center gap-2 px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Generate
                  </button>
                </div>
                <h3 className="text-lg font-semibold mb-2">{template.name}</h3>
                <p className="text-gray-600 text-sm mb-4">{template.description}</p>
                <div className="flex flex-wrap gap-2">
                  {template.available_formats.map((format) => (
                    <span
                      key={format}
                      className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                    >
                      {format.toUpperCase()}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Generated Reports List */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-xl font-semibold">Generated Reports ({reports.length})</h2>
            {demoMode && (
              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full font-medium">
                Demo Mode
              </span>
            )}
          </div>
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {reports.length === 0 ? (
              <div className="text-center py-12">
                <FileSpreadsheet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No reports generated yet. Generate your first report above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Report Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Format</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Generated</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Records</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {reports.map((report) => (
                      <tr key={report.report_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {report.format === 'pdf' ? (
                              <File className="w-5 h-5 text-red-500 mr-2" />
                            ) : (
                              <FileSpreadsheet className="w-5 h-5 text-green-500 mr-2" />
                            )}
                            <span className="text-sm font-medium text-gray-900">{report.report_name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-500 capitalize">{report.report_type}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-500 uppercase">{report.format}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(report.status)}
                            <span className={`px-2 py-1 text-xs rounded ${getStatusBadge(report.status)}`}>
                              {report.status}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(report.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatFileSize(report.file_size)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {report.total_records || 0}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end gap-2">
                            {report.status === 'completed' && (
                              <button
                                onClick={() => handleDownloadReport(report)}
                                className="text-blue-600 hover:text-blue-900"
                                title="Download"
                              >
                                <Download className="w-5 h-5" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteReport(report.report_id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Generate Report Modal */}
        {showGenerateModal && selectedTemplate && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-semibold mb-4">Generate Report</h3>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Report Name
                </label>
                <input
                  type="text"
                  value={reportForm.report_name}
                  onChange={(e) => setReportForm({ ...reportForm, report_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter report name"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Format
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="pdf"
                      checked={reportForm.format === 'pdf'}
                      onChange={(e) => setReportForm({ ...reportForm, format: e.target.value })}
                      className="mr-2"
                    />
                    <File className="w-4 h-4 mr-1 text-red-500" />
                    PDF
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="excel"
                      checked={reportForm.format === 'excel'}
                      onChange={(e) => setReportForm({ ...reportForm, format: e.target.value })}
                      className="mr-2"
                    />
                    <FileSpreadsheet className="w-4 h-4 mr-1 text-green-500" />
                    Excel
                  </label>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-sm text-gray-600">
                  <strong>Note:</strong> Report will be generated based on your role and geographic access.
                </p>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitGenerate}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Generate Report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Reports;
