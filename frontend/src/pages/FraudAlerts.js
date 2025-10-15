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
  const navigate = useNavigate();

  useEffect(() => {
    fetchAlerts();
  }, [filterLevel]);

  const fetchAlerts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await aiAPI.getFraudAlerts(filterLevel || null, 100);
      setAlerts(result.alerts || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load fraud alerts');
    } finally {
      setLoading(false);
    }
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
            <button
              onClick={fetchAlerts}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center gap-4">
            <Filter className="w-5 h-5 text-gray-600" />
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="">All Alert Levels</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
            <span className="text-sm text-gray-600">
              {alerts.length} alerts found
            </span>
          </div>
        </div>

        {/* Alerts List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading fraud alerts...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        ) : alerts.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No fraud alerts found</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {alerts.map((alert) => {
              return (
                <div key={alert.beneficiary_id} className={`bg-white rounded-lg shadow-md p-6 border-l-4 ${getBorderColor(alert.alert_level)}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg text-gray-900">{alert.name}</h3>
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${getAlertBgColor(alert.alert_level)}`}>
                          {alert.alert_level}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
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
                    </div>
                    <button
                      onClick={() => navigate(`/beneficiaries/${alert.beneficiary_id}`)}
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
