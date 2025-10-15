import React, { useState } from 'react';
import { Shield, AlertTriangle, AlertOctagon, Info, CheckCircle, XCircle, Users, FileWarning, TrendingUp } from 'lucide-react';
import { aiAPI } from '../../services/api';

const FraudDetectionCard = ({ beneficiaryId }) => {
  const [fraudResult, setFraudResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runFraudCheck = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await aiAPI.detectFraud(beneficiaryId);
      setFraudResult(result);
    } catch (err) {
      setError(err.response?.data?.detail || 'Fraud detection failed');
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

  const getAlertIcon = (level) => {
    switch(level) {
      case 'CRITICAL': return <AlertOctagon className="w-6 h-6" />;
      case 'HIGH': return <AlertTriangle className="w-6 h-6" />;
      case 'MEDIUM': return <Info className="w-6 h-6" />;
      case 'LOW': return <CheckCircle className="w-6 h-6" />;
      default: return <Shield className="w-6 h-6" />;
    }
  };

  const getSeverityColor = (severity) => {
    switch(severity) {
      case 'CRITICAL': return 'bg-red-100 text-red-800 border-red-300';
      case 'HIGH': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'LOW': return 'bg-blue-100 text-blue-800 border-blue-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  if (!fraudResult) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-purple-600" />
            <h3 className="text-lg font-semibold text-gray-900">Fraud Detection</h3>
          </div>
        </div>
        
        <p className="text-gray-600 mb-4">
          Run AI-powered fraud detection to identify duplicate registrations, fake documents, and suspicious patterns.
        </p>
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex items-start gap-2">
            <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        
        <button
          onClick={runFraudCheck}
          disabled={loading}
          className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Running Fraud Check...
            </>
          ) : (
            <>
              <Shield className="w-5 h-5" />
              Run Fraud Detection
            </>
          )}
        </button>
      </div>
    );
  }

  const alertColor = getAlertColor(fraudResult.alert_level);
  const riskScore = fraudResult.fraud_risk_score;

  return (
    <div className="space-y-6">
      {/* Risk Score Card */}
      <div className={`bg-${alertColor}-50 border-2 border-${alertColor}-300 rounded-lg p-6`}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`text-${alertColor}-600`}>
              {getAlertIcon(fraudResult.alert_level)}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {fraudResult.alert_level} Risk Alert
              </h3>
              <p className="text-sm text-gray-600">Fraud Risk Score: {riskScore}/100</p>
            </div>
          </div>
          <button
            onClick={runFraudCheck}
            disabled={loading}
            className="px-3 py-1 text-sm bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Re-check
          </button>
        </div>

        {/* Risk Score Bar */}
        <div className="mb-4">
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className={`h-full bg-${alertColor}-600 transition-all duration-500`}
              style={{ width: `${riskScore}%` }}
            ></div>
          </div>
        </div>

        {/* AI Assessment */}
        {fraudResult.ai_analysis && (
          <div className="bg-white rounded-lg p-4 mb-4">
            <p className="text-sm font-medium text-gray-700 mb-2">AI Assessment:</p>
            <p className="text-sm text-gray-600">{fraudResult.ai_analysis.assessment}</p>
          </div>
        )}

        {/* Recommendation */}
        {fraudResult.recommendation?.should_suspend && (
          <div className="bg-red-100 border border-red-300 rounded-lg p-4">
            <p className="text-sm font-bold text-red-900 mb-1">⚠️ SUSPENSION RECOMMENDED</p>
            <p className="text-sm text-red-700">This beneficiary should be suspended pending investigation.</p>
          </div>
        )}
      </div>

      {/* Flags */}
      {fraudResult.flags && fraudResult.flags.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FileWarning className="w-5 h-5 text-red-600" />
            Fraud Flags ({fraudResult.flags.length})
          </h4>
          <div className="space-y-3">
            {fraudResult.flags.map((flag, idx) => (
              <div key={idx} className={`p-3 border rounded-lg ${getSeverityColor(flag.severity)}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-sm mb-1">{flag.message}</p>
                    <p className="text-xs opacity-80">{flag.details}</p>
                  </div>
                  <span className="text-xs font-bold px-2 py-1 rounded bg-white bg-opacity-50">
                    {flag.severity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Similar Records */}
      {fraudResult.similar_records && fraudResult.similar_records.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-orange-600" />
            Similar/Duplicate Records ({fraudResult.similar_records.length})
          </h4>
          <div className="space-y-2">
            {fraudResult.similar_records.slice(0, 5).map((record, idx) => (
              <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-gray-900">{record.name}</p>
                    <p className="text-xs text-gray-600">{record.details}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-orange-600">{record.match_score}% match</span>
                    <p className="text-xs text-gray-500">{record.match_type}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pattern Summary */}
      {fraudResult.pattern_summary && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Pattern Summary
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(fraudResult.pattern_summary).map(([key, value]) => (
              <div key={key} className="bg-gray-50 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                <p className="text-xs text-gray-600 mt-1">{key.replace(/_/g, ' ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Actions */}
      {fraudResult.recommendation?.actions && fraudResult.recommendation.actions.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 mb-3">Recommended Actions:</h4>
          <ul className="space-y-2">
            {fraudResult.recommendation.actions.map((action, idx) => (
              <li key={idx} className="text-sm text-blue-800 flex items-start gap-2">
                <span className="font-bold">•</span>
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default FraudDetectionCard;
