import React, { useState, useEffect } from 'react';
import { Shield, AlertTriangle, Filter, Eye } from 'lucide-react';
import { aiAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/layout/Layout';

const FraudAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterLevel, setFilterLevel] = useState('');
  const [showDemoData, setShowDemoData] = useState(false);
  const navigate = useNavigate();

  // Demo data for showcase
  const demoAlerts = [
    {
      beneficiary_id: 'demo-001',
      name: 'Ramesh Kumar Sharma',
      district: 'Mumbai',
      state: 'Maharashtra',
      risk_score: 95,
      alert_level: 'CRITICAL',
      flags_count: 5,
      last_checked: new Date().toISOString(),
      verification_status: 'pending_verification',
      demo_reason: 'Duplicate SC Certificate + Same Phone (3 registrations) + Income ₹299,999'
    },
    {
      beneficiary_id: 'demo-002',
      name: 'Priya Singh',
      district: 'Pune',
      state: 'Maharashtra',
      risk_score: 88,
      alert_level: 'CRITICAL',
      flags_count: 4,
      last_checked: new Date().toISOString(),
      verification_status: 'pending_verification',
      demo_reason: 'Duplicate SC Certificate + Similar Name (92% match with "Priyaa Singh")'
    },
    {
      beneficiary_id: 'demo-003',
      name: 'Suresh Patel',
      district: 'Ahmedabad',
      state: 'Gujarat',
      risk_score: 75,
      alert_level: 'HIGH',
      flags_count: 3,
      last_checked: new Date().toISOString(),
      verification_status: 'pending_verification',
      demo_reason: 'Same Phone (4 beneficiaries) + Document Fraud Indicators'
    },
    {
      beneficiary_id: 'demo-004',
      name: 'Anjali Verma',
      district: 'Jaipur',
      state: 'Rajasthan',
      risk_score: 68,
      alert_level: 'HIGH',
      flags_count: 3,
      last_checked: new Date().toISOString(),
      verification_status: 'pending_verification',
      demo_reason: 'Same Email (3 registrations) + Suspicious Income Pattern'
    },
    {
      beneficiary_id: 'demo-005',
      name: 'Vikram Singh Rathore',
      district: 'Bhopal',
      state: 'Madhya Pradesh',
      risk_score: 62,
      alert_level: 'HIGH',
      flags_count: 2,
      last_checked: new Date().toISOString(),
      verification_status: 'verified',
      demo_reason: 'Duplicate Phone Number + Same Address (6 beneficiaries)'
    },
    {
      beneficiary_id: 'demo-006',
      name: 'Kavita Deshmukh',
      district: 'Nagpur',
      state: 'Maharashtra',
      risk_score: 55,
      alert_level: 'MEDIUM',
      flags_count: 2,
      last_checked: new Date().toISOString(),
      verification_status: 'pending_verification',
      demo_reason: 'Similar Name (88% match) + Applications Before Verification'
    },
    {
      beneficiary_id: 'demo-007',
      name: 'Rahul Mishra',
      district: 'Lucknow',
      state: 'Uttar Pradesh',
      risk_score: 48,
      alert_level: 'MEDIUM',
      flags_count: 2,
      last_checked: new Date().toISOString(),
      verification_status: 'pending_verification',
      demo_reason: 'Same Address (8 beneficiaries) + Income ₹295,000'
    },
    {
      beneficiary_id: 'demo-008',
      name: 'Deepika Rao',
      district: 'Bangalore',
      state: 'Karnataka',
      risk_score: 42,
      alert_level: 'MEDIUM',
      flags_count: 2,
      last_checked: new Date().toISOString(),
      verification_status: 'verified',
      demo_reason: 'Document Quality Issues + Suspicious Income (₹298,500)'
    },
    {
      beneficiary_id: 'demo-009',
      name: 'Arjun Nair',
      district: 'Kochi',
      state: 'Kerala',
      risk_score: 35,
      alert_level: 'LOW',
      flags_count: 1,
      last_checked: new Date().toISOString(),
      verification_status: 'verified',
      demo_reason: 'Similar Name Pattern (85% match - within acceptable range)'
    },
    {
      beneficiary_id: 'demo-010',
      name: 'Meena Kumari',
      district: 'Patna',
      state: 'Bihar',
      risk_score: 28,
      alert_level: 'LOW',
      flags_count: 1,
      last_checked: new Date().toISOString(),
      verification_status: 'verified',
      demo_reason: 'Shared Phone (likely family members - AI confirmed legitimate)'
    }
  ];

  useEffect(() => {
    fetchAlerts();
  }, [filterLevel]);

  const fetchAlerts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await aiAPI.getFraudAlerts(filterLevel || null, 100);
      setAlerts(result.alerts || []);
      
      // If no real alerts, show demo data by default for showcase
      if (!result.alerts || result.alerts.length === 0) {
        setShowDemoData(true);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load fraud alerts');
      // Show demo data on error for showcase
      setShowDemoData(true);
    } finally {
      setLoading(false);
    }
  };

  const toggleDemoData = () => {
    setShowDemoData(!showDemoData);
  };

  const getAlertColor = (level) => {
    switch(level) {
      case 'CRITICAL': return 'red';
      case 'HIGH': return 'orange';
      case 'MEDIUM': return 'yellow';
      case 'LOW': return 'green';
      default: return 'gray';
    }
  };

  const getAlertBgColor = (level) => {
    switch(level) {
      case 'CRITICAL': return 'bg-red-100 text-red-800';
      case 'HIGH': return 'bg-orange-100 text-orange-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getBorderColor = (level) => {
    switch(level) {
      case 'CRITICAL': return 'border-red-500';
      case 'HIGH': return 'border-orange-500';
      case 'MEDIUM': return 'border-yellow-500';
      case 'LOW': return 'border-green-500';
      default: return 'border-gray-500';
    }
  };

  return (
    <Layout>
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-red-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Fraud Alerts</h1>
                <p className="text-gray-600">Monitor beneficiaries with fraud risk indicators</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={toggleDemoData}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  showDemoData 
                    ? 'bg-amber-600 text-white hover:bg-amber-700' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {showDemoData ? '📊 Demo Data (ON)' : '📊 Demo Data (OFF)'}
              </button>
              <button
                onClick={fetchAlerts}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Demo Data Banner */}
        {showDemoData && (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-amber-900">Demonstration Mode Active</h3>
                <p className="text-sm text-amber-800 mt-1">
                  Showing sample fraud detection cases for showcase purposes. These are realistic examples of fraud patterns 
                  the AI system would detect during live beneficiary registration. Toggle off to view actual system data.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center gap-4">
            <Filter className="w-5 h-5 text-gray-600" />
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              disabled={showDemoData}
            >
              <option value="">All Alert Levels</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
            <span className="text-sm text-gray-600">
              {showDemoData ? demoAlerts.length : alerts.length} alerts found
            </span>
            {showDemoData && (
              <span className="text-xs text-amber-600 font-medium">
                (Demo Data)
              </span>
            )}
          </div>
        </div>

        {/* Alerts List */}
        {loading && !showDemoData ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading fraud alerts...</p>
          </div>
        ) : error && !showDemoData ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        ) : (showDemoData ? demoAlerts : alerts).length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No fraud alerts found</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {(showDemoData ? demoAlerts : alerts).map((alert) => {
              return (
                <div key={alert.beneficiary_id} className={`bg-white rounded-lg shadow-md p-6 border-l-4 ${getBorderColor(alert.alert_level)} ${alert.demo_reason ? 'relative' : ''}`}>
                  {alert.demo_reason && (
                    <div className="absolute top-2 right-2">
                      <span className="px-2 py-1 text-xs font-bold bg-amber-100 text-amber-800 rounded">
                        DEMO
                      </span>
                    </div>
                  )}
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg text-gray-900">{alert.name}</h3>
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${getAlertBgColor(alert.alert_level)}`}>
                          {alert.alert_level}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                        <div>
                          <p className="text-gray-500">Location</p>
                          <p className="font-medium text-gray-900">{alert.district}, {alert.state}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Risk Score</p>
                          <p className="font-bold text-red-600">{alert.risk_score}/100</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Flags</p>
                          <p className="font-medium text-gray-900">{alert.flags_count} issues</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Status</p>
                          <p className="font-medium text-gray-900">{alert.verification_status}</p>
                        </div>
                      </div>
                      {alert.demo_reason && (
                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                          <p className="text-xs font-semibold text-gray-700 mb-1">🚨 Fraud Indicators Detected:</p>
                          <p className="text-sm text-gray-600">{alert.demo_reason}</p>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        if (alert.demo_reason) {
                          alert(`📊 Demo Data Alert\n\nThis is a demonstration case showing:\n\n${alert.demo_reason}\n\nIn production, clicking "View" would navigate to the full beneficiary details page with complete fraud analysis.`);
                        } else {
                          navigate(`/beneficiaries/${alert.beneficiary_id}`);
                        }
                      }}
                      className="ml-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default FraudAlerts;
