import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, Lightbulb } from 'lucide-react';

const AIAssessmentCard = ({ assessment }) => {
  if (!assessment) return null;

  const { score, eligible, priority_level, reasoning, flags, recommendations, criteria_check } = assessment;

  // Determine color based on score
  const getScoreColor = (score) => {
    if (score >= 81) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 61) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 41) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getScoreLabel = (score) => {
    if (score >= 81) return 'Highly Eligible';
    if (score >= 61) return 'Eligible';
    if (score >= 41) return 'Marginally Eligible';
    return 'Not Eligible';
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-gray-900">AI Eligibility Assessment</h3>
        {eligible ? (
          <CheckCircle className="w-8 h-8 text-green-600" />
        ) : (
          <XCircle className="w-8 h-8 text-red-600" />
        )}
      </div>

      {/* Score Display */}
      <div className={`p-6 rounded-lg border-2 ${getScoreColor(score)}`}>
        <div className="text-center">
          <div className="text-5xl font-bold mb-2">{score}/100</div>
          <div className="text-lg font-semibold">{getScoreLabel(score)}</div>
          {priority_level && priority_level !== 'N/A' && (
            <div className="mt-2 text-sm">Priority: {priority_level}</div>
          )}
        </div>
      </div>

      {/* Reasoning */}
      <div>
        <h4 className="font-semibold text-gray-900 mb-2">Assessment Reasoning</h4>
        <p className="text-gray-700 leading-relaxed">{reasoning}</p>
      </div>

      {/* Criteria Check */}
      {criteria_check && Object.keys(criteria_check).length > 0 && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-3">Criteria Checklist</h4>
          <div className="space-y-2">
            {Object.entries(criteria_check).map(([key, value]) => (
              <div key={key} className="flex items-start">
                {value.met ? (
                  <CheckCircle className="w-5 h-5 text-green-600 mr-2 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-medium text-gray-900 capitalize">
                    {key.replace(/_/g, ' ')}
                  </div>
                  <div className="text-sm text-gray-600">{value.details}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Flags */}
      {flags && flags.length > 0 && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
            <AlertTriangle className="w-5 h-5 text-orange-600 mr-2" />
            Red Flags
          </h4>
          <ul className="space-y-2">
            {flags.map((flag, index) => (
              <li key={index} className="flex items-start">
                <span className="text-orange-600 mr-2">•</span>
                <span className="text-gray-700">{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommendations */}
      {recommendations && recommendations.length > 0 && (
        <div>
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
            <Lightbulb className="w-5 h-5 text-blue-600 mr-2" />
            Recommendations
          </h4>
          <ul className="space-y-2">
            {recommendations.map((rec, index) => (
              <li key={index} className="flex items-start">
                <span className="text-blue-600 mr-2">•</span>
                <span className="text-gray-700">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* AI Badge */}
      <div className="text-xs text-gray-500 text-center pt-4 border-t border-gray-200">
        Powered by Google Gemini AI • {assessment.assessed_at ? new Date(assessment.assessed_at).toLocaleString() : 'Recently assessed'}
      </div>
    </div>
  );
};

export default AIAssessmentCard;
