import React, { useState, useEffect } from 'react';
import { Lightbulb, TrendingUp, MapPin, Users, Calendar, RefreshCw, AlertCircle, CheckCircle, Target, Zap } from 'lucide-react';
import { aiAPI } from '../../services/api';

const ProjectRecommendationsTab = ({ beneficiaryId }) => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [analysisSummary, setAnalysisSummary] = useState('');
  const [recommendationStrategy, setRecommendationStrategy] = useState('');
  const [riskFactors, setRiskFactors] = useState([]);
  const [supportNeeded, setSupportNeeded] = useState([]);
  const [generatedAt, setGeneratedAt] = useState(null);

  const fetchRecommendations = async () => {
    try {
      setError(null);
      const isRefresh = recommendations.length > 0;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await aiAPI.recommendProjects(beneficiaryId, 10);

      if (response.success) {
        setRecommendations(response.recommendations || []);
        setAnalysisSummary(response.analysis_summary || '');
        setRecommendationStrategy(response.recommendation_strategy || '');
        setRiskFactors(response.risk_factors || []);
        setSupportNeeded(response.support_needed || []);
        setGeneratedAt(response.generated_at);
      } else {
        setError(response.message || 'Failed to fetch recommendations');
      }
    } catch (err) {
      console.error('Error fetching project recommendations:', err);
      setError(err.response?.data?.detail || 'Failed to load project recommendations');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (beneficiaryId) {
      fetchRecommendations();
    }
  }, [beneficiaryId]);

  // Render match score bar with color coding
  const renderMatchScore = (score) => {
    let colorClass = 'bg-orange-500';
    let textColor = 'text-orange-600';
    let bgColor = 'bg-orange-100';

    if (score >= 80) {
      colorClass = 'bg-green-500';
      textColor = 'text-green-600';
      bgColor = 'bg-green-100';
    } else if (score >= 60) {
      colorClass = 'bg-blue-500';
      textColor = 'text-blue-600';
      bgColor = 'bg-blue-100';
    }

    return (
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700">Match Score</span>
          <span className={`text-lg font-bold ${textColor}`}>{score}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div
            className={`${colorClass} h-2.5 rounded-full transition-all duration-500`}
            style={{ width: `${score}%` }}
          ></div>
        </div>
        <p className="text-xs text-gray-500">
          {score >= 80 && 'Highly Recommended'}
          {score >= 60 && score < 80 && 'Good Match'}
          {score >= 50 && score < 60 && 'Suitable'}
        </p>
      </div>
    );
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="bg-gray-100 h-32 rounded-lg"></div>
        <div className="bg-gray-100 h-64 rounded-lg"></div>
        <div className="bg-gray-100 h-64 rounded-lg"></div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="w-6 h-6 text-red-500" />
          <h3 className="text-lg font-semibold text-red-900">Error Loading Recommendations</h3>
        </div>
        <p className="text-red-700 mb-4">{error}</p>
        <button
          onClick={fetchRecommendations}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Empty state - no recommendations
  if (recommendations.length === 0) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
        <Lightbulb className="w-16 h-16 text-blue-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Project Recommendations Available</h3>
        <p className="text-gray-600 mb-4">
          {analysisSummary || 'There are no active or planned projects available at this time.'}
        </p>
        <button
          onClick={fetchRecommendations}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with refresh button */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Lightbulb className="w-6 h-6 text-yellow-500" />
            AI-Powered Project Recommendations
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {generatedAt && `Generated on ${new Date(generatedAt).toLocaleString()}`}
          </p>
        </div>
        <button
          onClick={fetchRecommendations}
          disabled={refreshing}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Analysis Summary */}
      {analysisSummary && (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <Target className="w-6 h-6 text-indigo-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-lg font-semibold text-indigo-900 mb-2">Overall Analysis</h3>
              <p className="text-gray-700 leading-relaxed">{analysisSummary}</p>
            </div>
          </div>
        </div>
      )}

      {/* Recommendation Strategy */}
      {recommendationStrategy && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <Zap className="w-5 h-5 text-blue-600 flex-shrink-0 mt-1" />
            <div>
              <h4 className="font-semibold text-blue-900 mb-1">Matching Strategy</h4>
              <p className="text-sm text-gray-700">{recommendationStrategy}</p>
            </div>
          </div>
        </div>
      )}

      {/* Risk Factors */}
      {riskFactors && riskFactors.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h4 className="font-semibold text-amber-900 mb-2">Risk Factors to Consider</h4>
              <ul className="space-y-1">
                {riskFactors.map((risk, idx) => (
                  <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                    <span className="text-amber-500 mt-1">•</span>
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Support Needed */}
      {supportNeeded && supportNeeded.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h4 className="font-semibold text-green-900 mb-2">Support Needed for Success</h4>
              <ul className="space-y-1">
                {supportNeeded.map((support, idx) => (
                  <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                    <span className="text-green-500 mt-1">•</span>
                    <span>{support}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Recommendations Grid */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-indigo-600" />
          Recommended Projects ({recommendations.length})
        </h3>

        {recommendations.map((rec, index) => (
          <div
            key={rec.project_id || index}
            className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow"
          >
            {/* Project Header */}
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-2 py-1 rounded">
                    #{index + 1}
                  </span>
                  <h4 className="text-xl font-bold text-gray-900">{rec.project_name}</h4>
                </div>
                <p className="text-sm text-gray-500">Project ID: {rec.project_id}</p>
              </div>
            </div>

            {/* Match Score */}
            <div className="mb-4">
              {renderMatchScore(rec.match_score)}
            </div>

            {/* Reasoning */}
            <div className="mb-4">
              <h5 className="font-semibold text-gray-900 mb-2">Why This Project?</h5>
              <p className="text-gray-700 leading-relaxed">{rec.reasoning}</p>
            </div>

            {/* Expected Outcome */}
            <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3">
              <h5 className="font-semibold text-green-900 mb-1 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Expected Outcome
              </h5>
              <p className="text-sm text-green-800">{rec.expected_outcome}</p>
            </div>

            {/* Compatibility Factors */}
            {rec.compatibility_factors && (
              <div className="mb-4">
                <h5 className="font-semibold text-gray-900 mb-3">Compatibility Breakdown</h5>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="bg-gray-50 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-4 h-4 text-gray-600" />
                      <span className="text-xs text-gray-600">Geographic</span>
                    </div>
                    <p className="text-lg font-bold text-indigo-600">{rec.compatibility_factors.geographic}/20</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Users className="w-4 h-4 text-gray-600" />
                      <span className="text-xs text-gray-600">Skills Match</span>
                    </div>
                    <p className="text-lg font-bold text-indigo-600">{rec.compatibility_factors.skills_education}/25</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <TrendingUp className="w-4 h-4 text-gray-600" />
                      <span className="text-xs text-gray-600">Economic Impact</span>
                    </div>
                    <p className="text-lg font-bold text-indigo-600">{rec.compatibility_factors.economic_impact}/20</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className="w-4 h-4 text-gray-600" />
                      <span className="text-xs text-gray-600">Feasibility</span>
                    </div>
                    <p className="text-lg font-bold text-indigo-600">{rec.compatibility_factors.feasibility}/15</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Target className="w-4 h-4 text-gray-600" />
                      <span className="text-xs text-gray-600">Category Fit</span>
                    </div>
                    <p className="text-lg font-bold text-indigo-600">{rec.compatibility_factors.category_fit}/10</p>
                  </div>
                  <div className="bg-gray-50 rounded p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Calendar className="w-4 h-4 text-gray-600" />
                      <span className="text-xs text-gray-600">Availability</span>
                    </div>
                    <p className="text-lg font-bold text-indigo-600">{rec.compatibility_factors.availability}/10</p>
                  </div>
                </div>
              </div>
            )}

            {/* Implementation Considerations */}
            {rec.implementation_considerations && (
              <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
                <h5 className="font-semibold text-blue-900 mb-1">Implementation Notes</h5>
                <p className="text-sm text-blue-800">{rec.implementation_considerations}</p>
              </div>
            )}

            {/* Alternative Options */}
            {rec.alternative_options && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <h5 className="font-semibold text-gray-900 mb-1">Alternative Options</h5>
                <p className="text-sm text-gray-700">{rec.alternative_options}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* AI Badge */}
      <div className="text-center py-4 border-t border-gray-200">
        <p className="text-xs text-gray-500 flex items-center justify-center gap-2">
          <Lightbulb className="w-3 h-3" />
          Powered by Google Gemini 2.0 Flash AI
        </p>
      </div>
    </div>
  );
};

export default ProjectRecommendationsTab;
