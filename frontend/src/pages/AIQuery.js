import React, { useState } from 'react';
import { Search, Sparkles, TrendingUp, AlertCircle, BarChart3, Table, PieChart, Map, History } from 'lucide-react';
import { aiAPI } from '../services/api';
import Layout from '../components/layout/Layout';

const AIQuery = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [queryHistory, setQueryHistory] = useState([]);

  // Example queries for inspiration
  const exampleQueries = [
    "How many beneficiaries are registered in total?",
    "Show me pending applications in Maharashtra",
    "List skill development projects with low enrollment",
    "How many female beneficiaries are there?",
    "Which projects have budget utilization above 80%?",
    "Show me beneficiaries with eligibility score above 80",
    "How many applications were approved this month?",
    "List beneficiaries with pending verification status"
  ];

  const handleSubmitQuery = async (e) => {
    e.preventDefault();
    
    if (!query.trim()) {
      setError('Please enter a query');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await aiAPI.processQuery(query);
      setResult(response);
      
      // Add to history
      setQueryHistory(prev => [{
        query,
        timestamp: new Date(),
        answer: response.answer
      }, ...prev.slice(0, 9)]); // Keep last 10 queries
      
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to process query. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (exampleQuery) => {
    setQuery(exampleQuery);
  };

  const renderVisualization = () => {
    if (!result || !result.data) return null;

    const vizSuggestion = result.visualization_suggestion || {};
    const vizType = vizSuggestion.type;

    // Render based on visualization type
    if (vizType === 'card' || vizType === 'stat') {
      return (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-8 text-center border border-blue-200">
          <div className="text-5xl font-bold text-blue-600 mb-2">
            {typeof result.data === 'number' ? result.data.toLocaleString() : result.data_count?.toLocaleString()}
          </div>
          <div className="text-gray-600 text-lg">
            {vizSuggestion.title || 'Result'}
          </div>
        </div>
      );
    }

    if (vizType === 'table' && Array.isArray(result.data)) {
      return (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200 rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                {Object.keys(result.data[0] || {}).filter(key => key !== '_id').map(key => (
                  <th key={key} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    {key.replace(/_/g, ' ')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {result.data.slice(0, 20).map((row, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  {Object.entries(row).filter(([key]) => key !== '_id').map(([key, value]) => (
                    <td key={key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {result.data.length > 20 && (
            <div className="text-center py-4 text-sm text-gray-500">
              Showing first 20 of {result.data.length} results
            </div>
          )}
        </div>
      );
    }

    // Default: show raw data
    return (
      <pre className="bg-gray-50 p-4 rounded-lg overflow-auto max-h-96 text-sm">
        {JSON.stringify(result.data, null, 2)}
      </pre>
    );
  };

  const getVisualizationIcon = (type) => {
    switch(type) {
      case 'bar': return <BarChart3 className="w-5 h-5" />;
      case 'pie': return <PieChart className="w-5 h-5" />;
      case 'table': return <Table className="w-5 h-5" />;
      case 'map': return <Map className="w-5 h-5" />;
      default: return <TrendingUp className="w-5 h-5" />;
    }
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Sparkles className="w-8 h-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-900">AI Query Assistant</h1>
          </div>
          <p className="text-gray-600">
            Ask questions about beneficiaries, projects, applications, and system data in plain English
          </p>
        </div>

        {/* Query Input */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <form onSubmit={handleSubmitQuery}>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask anything... e.g., How many beneficiaries in Maharashtra?"
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  disabled={loading}
                />
              </div>
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium transition-colors flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Ask AI
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Example Queries */}
          <div className="mt-4">
            <p className="text-sm text-gray-500 mb-2">Try these example queries:</p>
            <div className="flex flex-wrap gap-2">
              {exampleQueries.slice(0, 4).map((example, idx) => (
                <button
                  key={idx}
                  onClick={() => handleExampleClick(example)}
                  className="px-3 py-1 bg-purple-50 text-purple-700 text-sm rounded-full hover:bg-purple-100 transition-colors"
                  disabled={loading}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900 mb-1">Error</h3>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Results Display */}
        {result && (
          <div className="space-y-6">
            {/* Answer Card */}
            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-6 border border-purple-200">
              <div className="flex items-start gap-3">
                <Sparkles className="w-6 h-6 text-purple-600 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-2">Answer</h3>
                  <p className="text-lg text-gray-800">{result.answer}</p>
                  {result.query_intent && (
                    <p className="text-sm text-gray-600 mt-2">
                      <span className="font-medium">Query Intent:</span> {result.query_intent}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Visualization */}
            {result.visualization_suggestion && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {getVisualizationIcon(result.visualization_suggestion.type)}
                    <h3 className="font-semibold text-gray-900">
                      {result.visualization_suggestion.title || 'Results'}
                    </h3>
                  </div>
                  <span className="text-sm text-gray-500">
                    {result.data_count || 0} results
                  </span>
                </div>
                
                {renderVisualization()}
                
                {result.visualization_suggestion.reasoning && (
                  <p className="text-sm text-gray-500 mt-4">
                    💡 {result.visualization_suggestion.reasoning}
                  </p>
                )}
              </div>
            )}

            {/* Query Details (Collapsible) */}
            <details className="bg-gray-50 rounded-lg p-4">
              <summary className="font-medium text-gray-700 cursor-pointer">
                Technical Details (For Debugging)
              </summary>
              <div className="mt-3 space-y-2 text-sm">
                <div><span className="font-medium">Collection:</span> {result.collection}</div>
                <div><span className="font-medium">Query Type:</span> {result.query_type}</div>
                <div><span className="font-medium">MongoDB Query:</span></div>
                <pre className="bg-white p-3 rounded border overflow-auto">
                  {JSON.stringify(result.mongodb_query, null, 2)}
                </pre>
              </div>
            </details>
          </div>
        )}

        {/* Query History Sidebar */}
        {queryHistory.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-gray-600" />
              <h3 className="font-semibold text-gray-900">Recent Queries</h3>
            </div>
            <div className="space-y-2">
              {queryHistory.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => setQuery(item.query)}
                  className="w-full text-left p-3 bg-white rounded-lg border border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-colors"
                >
                  <p className="text-sm text-gray-900 font-medium">{item.query}</p>
                  <p className="text-xs text-gray-500 mt-1">{item.answer}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default AIQuery;
