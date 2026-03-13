import React, { useState } from 'react';
import { useRecommendations, useQuickWins, useRecommendationDashboard, useContextualRecommendations, useRecommendationAnalytics } from '../hooks/useRecommendations';
import { MCPErrorBoundary } from '../components/MCP/MCPErrorBoundary';
import { MCPStatus } from '../components/MCP/MCPStatus';

const Recommendations = () => {
  const [selectedContext, setSelectedContext] = useState<'deals' | 'pipeline' | 'overall'>('overall');
  const [selectedPriority, setSelectedPriority] = useState<'high' | 'medium' | 'low'>('high');
  const [showAnalytics, setShowAnalytics] = useState(false);

  // Main recommendations
  const recommendations = useRecommendations({
    context: selectedContext,
    priority: selectedPriority,
    limit: 10
  }, { autoRefresh: true });

  // Quick wins
  const quickWins = useQuickWins(5, { autoRefresh: true });

  // Recommendation dashboard
  const dashboard = useRecommendationDashboard({
    includeQuickWins: true,
    includeProcessImprovements: true,
    includePerformanceGaps: false,
    priorityFilter: selectedPriority
  });

  // Contextual recommendations
  const contextualRecs = useContextualRecommendations({
    page: 'dashboard',
    currentData: recommendations.data
  }, { autoRefresh: false });

  // Analytics
  const analytics = useRecommendationAnalytics({
    trackViews: true,
    trackActions: true
  });

  const isLoading = recommendations.loading || quickWins.loading || dashboard.loading;
  const hasError = recommendations.error || quickWins.error || dashboard.error;

  const handleRecommendationAction = (recommendationId: string, action: 'accepted' | 'dismissed' | 'implemented') => {
    analytics.trackAction(recommendationId, action);
    // In a real app, you might also update the recommendation status via API
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getImpactColor = (impact: number) => {
    if (impact >= 8) return 'text-green-600';
    if (impact >= 5) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <MCPErrorBoundary enableRecovery={true} showDetails={process.env.NODE_ENV === 'development'}>
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">AI Recommendations</h1>
            <p className="text-gray-600 mt-1">
              Intelligent insights and actionable recommendations powered by AI
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <MCPStatus showDetails={false} />
            <button
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              {showAnalytics ? 'Hide' : 'Show'} Analytics
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Context</label>
              <select
                value={selectedContext}
                onChange={(e) => setSelectedContext(e.target.value as 'deals' | 'pipeline' | 'overall')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="overall">Overall</option>
                <option value="deals">Deals</option>
                <option value="pipeline">Pipeline</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && !recommendations.data && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading AI recommendations...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {hasError && !recommendations.data && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-red-800">Recommendation Error</h3>
            <p className="text-sm text-red-600 mt-1">{hasError}</p>
          </div>
        )}

        {/* Analytics Panel */}
        {showAnalytics && analytics.stats && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              📊 Recommendation Analytics
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded">
                <div className="text-2xl font-bold text-blue-600">{analytics.stats.total}</div>
                <div className="text-xs text-blue-600">Total</div>
              </div>
              <div className="text-center p-3 bg-red-50 rounded">
                <div className="text-2xl font-bold text-red-600">{analytics.stats.byPriority.high}</div>
                <div className="text-xs text-red-600">High Priority</div>
              </div>
              <div className="text-center p-3 bg-yellow-50 rounded">
                <div className="text-2xl font-bold text-yellow-600">{analytics.stats.byPriority.medium}</div>
                <div className="text-xs text-yellow-600">Medium Priority</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded">
                <div className="text-2xl font-bold text-green-600">{analytics.stats.actionable}</div>
                <div className="text-xs text-green-600">Actionable</div>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded">
                <div className="text-2xl font-bold text-purple-600">{analytics.stats.highImpact}</div>
                <div className="text-xs text-purple-600">High Impact</div>
              </div>
              <div className="text-center p-3 bg-indigo-50 rounded">
                <div className="text-2xl font-bold text-indigo-600">{analytics.stats.lowEffort}</div>
                <div className="text-xs text-indigo-600">Low Effort</div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Wins Section */}
        {quickWins.data && quickWins.data.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              ⚡ Quick Wins
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quickWins.data.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 bg-green-50 border border-green-200 rounded-lg"
                  onClick={() => analytics.trackView(rec.id)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-gray-900">{rec.title}</h3>
                    <div className={`px-2 py-1 rounded text-xs font-medium border ${getPriorityColor(rec.priority)}`}>
                      {rec.priority.toUpperCase()}
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">{rec.description}</p>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex space-x-4">
                      <span className={`font-medium ${getImpactColor(rec.estimatedImpact)}`}>
                        Impact: {rec.estimatedImpact}/10
                      </span>
                      <span className="text-gray-600">
                        Effort: {rec.estimatedEffort}/10
                      </span>
                      <span className="text-blue-600 font-medium">
                        Ratio: {(rec.estimatedImpact / rec.estimatedEffort).toFixed(1)}
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRecommendationAction(rec.id, 'accepted');
                        }}
                        className="px-2 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                      >
                        Accept
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRecommendationAction(rec.id, 'dismissed');
                        }}
                        className="px-2 py-1 bg-gray-400 text-white rounded text-xs hover:bg-gray-500"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Recommendations */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">
              💡 {selectedContext.charAt(0).toUpperCase() + selectedContext.slice(1)} Recommendations
            </h2>
            <div className="text-sm text-gray-500">
              {recommendations.data?.length || 0} recommendations
            </div>
          </div>

          {recommendations.data && recommendations.data.length > 0 ? (
            <div className="space-y-4">
              {recommendations.data.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => analytics.trackView(rec.id)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 mb-1">{rec.title}</h3>
                      <p className="text-sm text-gray-600">{rec.description}</p>
                    </div>
                    <div className="flex flex-col items-end space-y-2 ml-4">
                      <div className={`px-2 py-1 rounded text-xs font-medium border ${getPriorityColor(rec.priority)}`}>
                        {rec.priority.toUpperCase()}
                      </div>
                      {rec.actionable && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                          Actionable
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex space-x-6 text-sm">
                      <div className="flex items-center space-x-1">
                        <span className="text-gray-500">Impact:</span>
                        <span className={`font-medium ${getImpactColor(rec.estimatedImpact)}`}>
                          {rec.estimatedImpact}/10
                        </span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span className="text-gray-500">Effort:</span>
                        <span className="font-medium text-gray-700">{rec.estimatedEffort}/10</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span className="text-gray-500">Category:</span>
                        <span className="font-medium text-gray-700">{rec.category}</span>
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRecommendationAction(rec.id, 'accepted');
                        }}
                        className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                      >
                        Accept
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRecommendationAction(rec.id, 'implemented');
                        }}
                        className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                      >
                        Implemented
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRecommendationAction(rec.id, 'dismissed');
                        }}
                        className="px-3 py-1 bg-gray-400 text-white rounded text-sm hover:bg-gray-500"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : recommendations.loading ? (
            <div className="text-center text-gray-500 py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-400 mx-auto mb-2"></div>
              <p>Generating AI recommendations...</p>
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <span className="text-4xl mb-2 block">🤖</span>
              <p>No recommendations available for the current filters.</p>
              <p className="text-sm mt-2">Try changing the context or priority level.</p>
            </div>
          )}
        </div>

        {/* Contextual Recommendations */}
        {contextualRecs.data && contextualRecs.data.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              🎯 Contextual Recommendations
            </h2>
            <div className="space-y-3">
              {contextualRecs.data.map((rec) => (
                <div key={rec.id} className="p-3 bg-blue-50 border border-blue-200 rounded">
                  <h3 className="font-medium text-blue-900">{rec.title}</h3>
                  <p className="text-sm text-blue-800 mt-1">{rec.description}</p>
                  <div className="flex items-center justify-between mt-2">
                    <div className="text-xs text-blue-600">
                      Impact: {rec.estimatedImpact}/10 | Effort: {rec.estimatedEffort}/10
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleRecommendationAction(rec.id, 'accepted')}
                        className="px-2 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                      >
                        Accept
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm">
          <p>
            AI recommendations powered by Ollama (qwen2.5:3b) via MCP + Claude Agent SDK
          </p>
          {recommendations.lastFetch && (
            <p className="mt-1">
              Last updated: {recommendations.lastFetch.toLocaleString()}
              {recommendations.cached && <span className="text-yellow-600"> (cached)</span>}
            </p>
          )}
        </div>
      </div>
    </MCPErrorBoundary>
  );
};

export default Recommendations;