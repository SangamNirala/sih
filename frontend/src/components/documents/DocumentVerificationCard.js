import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, Shield } from 'lucide-react';

const DocumentVerificationCard = ({ verification, documentType }) => {
  if (!verification) return null;

  const {
    verified,
    confidence_score,
    extracted_data,
    document_quality,
    authenticity_indicators,
    issues,
    fraud_indicators,
    suggestions,
    consistency_check,
  } = verification;

  // Color coding based on verification status
  const getStatusColor = () => {
    if (verified && confidence_score >= 80) return 'bg-green-50 border-green-200 text-green-800';
    if (verified && confidence_score >= 60) return 'bg-blue-50 border-blue-200 text-blue-800';
    if (!verified && fraud_indicators && fraud_indicators.length > 0) return 'bg-red-50 border-red-200 text-red-800';
    return 'bg-orange-50 border-orange-200 text-orange-800';
  };

  const getStatusLabel = () => {
    if (verified && confidence_score >= 80) return 'Verified - High Confidence';
    if (verified && confidence_score >= 60) return 'Verified - Medium Confidence';
    if (!verified && fraud_indicators && fraud_indicators.length > 0) return 'Rejected - Fraud Detected';
    return 'Flagged - Review Required';
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Shield className="w-8 h-8 text-blue-600" />
          <div>
            <h3 className="text-lg font-bold text-gray-900">AI Document Verification</h3>
            <p className="text-sm text-gray-600">{documentType?.replace(/_/g, ' ').toUpperCase()}</p>
          </div>
        </div>
        {verified ? (
          <CheckCircle className="w-8 h-8 text-green-600" />
        ) : (
          <XCircle className="w-8 h-8 text-red-600" />
        )}
      </div>

      {/* Status Badge */}
      <div className={`p-4 rounded-lg border-2 ${getStatusColor()}`}>
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">{getStatusLabel()}</span>
          <span className="text-2xl font-bold">{confidence_score}%</span>
        </div>
      </div>

      {/* Document Quality */}
      {document_quality && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-2">Document Quality</h4>
          <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
            document_quality === 'excellent' ? 'bg-green-100 text-green-800' :
            document_quality === 'good' ? 'bg-blue-100 text-blue-800' :
            document_quality === 'fair' ? 'bg-orange-100 text-orange-800' :
            'bg-red-100 text-red-800'
          }`}>
            {document_quality.toUpperCase()}
          </span>
        </div>
      )}

      {/* Extracted Data */}
      {extracted_data && Object.keys(extracted_data).length > 0 && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Extracted Information</h4>
          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            {Object.entries(extracted_data).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="text-sm text-gray-600 capitalize">{key.replace(/_/g, ' ')}:</span>
                <span className="text-sm font-medium text-gray-900">{value || 'N/A'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Authenticity Indicators */}
      {authenticity_indicators && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Authenticity Indicators</h4>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(authenticity_indicators).map(([key, value]) => (
              <div key={key} className="flex items-center">
                {value ? (
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 mr-2" />
                )}
                <span className="text-sm text-gray-700 capitalize">{key.replace(/_/g, ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Consistency Check */}
      {consistency_check && consistency_check.matches && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Data Consistency Check</h4>
          <div className="space-y-2">
            {consistency_check.matches.map((match, index) => (
              <div key={index} className="flex items-start">
                <CheckCircle className="w-4 h-4 text-green-600 mr-2 mt-0.5" />
                <span className="text-sm text-gray-700">{match}</span>
              </div>
            ))}
            {consistency_check.inconsistencies && consistency_check.inconsistencies.map((inconsistency, index) => (
              <div key={index} className="flex items-start">
                <XCircle className="w-4 h-4 text-red-600 mr-2 mt-0.5" />
                <span className="text-sm text-gray-700">{inconsistency}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Issues */}
      {issues && issues.length > 0 && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
            <AlertTriangle className="w-5 h-5 text-orange-600 mr-2" />
            Issues Found
          </h4>
          <ul className="space-y-2">
            {issues.map((issue, index) => (
              <li key={index} className="flex items-start">
                <span className="text-orange-600 mr-2">•</span>
                <span className="text-sm text-gray-700">{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Fraud Indicators */}
      {fraud_indicators && fraud_indicators.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h4 className="font-semibold text-red-900 mb-3 flex items-center">
            <XCircle className="w-5 h-5 text-red-600 mr-2" />
            Fraud Indicators Detected
          </h4>
          <ul className="space-y-2">
            {fraud_indicators.map((indicator, index) => (
              <li key={index} className="flex items-start">
                <span className="text-red-600 mr-2">⚠</span>
                <span className="text-sm text-red-800">{indicator}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Suggestions */}
      {suggestions && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-2">Recommendation</h4>
          <p className="text-sm text-gray-700 bg-blue-50 p-3 rounded-lg">{suggestions}</p>
        </div>
      )}

      {/* AI Badge */}
      <div className="text-xs text-gray-500 text-center pt-4 border-t border-gray-200">
        Powered by Google Gemini Vision • {verification.verified_at ? new Date(verification.verified_at).toLocaleString() : 'Recently verified'}
      </div>
    </div>
  );
};

export default DocumentVerificationCard;
