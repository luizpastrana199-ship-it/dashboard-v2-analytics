import React, { useState } from 'react';
import { usePredictionDashboard, useAtRiskDeals, useRevenueForecast, usePipelineForecast } from '../hooks/usePredictions';
import { useDealPrediction } from '../hooks/usePredictions';
import { MCPErrorBoundary } from '../components/MCP/MCPErrorBoundary';
import { MCPStatus } from '../components/MCP/MCPStatus';

const Predictions = () => {
  const [selectedDealId, setSelectedDealId] = useState<number | null>(null);
  const [selectedTimeRange, setSelectedTimeRange] = useState<'30d' | '90d' | '1y'>('90d');

  // Main prediction dashboard
  const predictionDashboard = usePredictionDashboard({
    includeAtRiskDeals: true,
    includePipelineHealth: true,
    includeRevenueForecast: true,
    timeRange: selectedTimeRange
  });

  // At-risk deals
  const atRiskDeals = useAtRiskDeals({ autoRefresh: true });

  // Revenue forecast
  const revenueForecast = useRevenueForecast(selectedTimeRange, { autoRefresh: true });

  // Pipeline forecast
  const pipelineForecast = usePipelineForecast(selectedTimeRange, { autoRefresh: true });

  // Individual deal prediction (if selected)
  const dealPrediction = useDealPrediction(selectedDealId, {
    enabled: selectedDealId !== null,
    includeFactors: true,
    confidenceThreshold: 0.7
  });

  const isLoading = predictionDashboard.loading || atRiskDeals.loading || revenueForecast.loading || pipelineForecast.loading;
  const hasError = predictionDashboard.error || atRiskDeals.error || revenueForecast.error || pipelineForecast.error;

  return (
    <MCPErrorBoundary enableRecovery={true} showDetails={process.env.NODE_ENV === 'development'}>
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">AI Predictions</h1>
            <p className="text-gray-600 mt-1">
              AI-powered forecasting and risk analysis using Ollama + Claude
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <MCPStatus showDetails={false} />
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value as '30d' | '90d' | '1y')}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="30d">30 Days</option>
              <option value="90d">90 Days</option>
              <option value="1y">1 Year</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && !predictionDashboard.data && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading AI predictions...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {hasError && !predictionDashboard.data && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-red-800">Prediction Error</h3>
            <p className="text-sm text-red-600 mt-1">
              {hasError}
            </p>
          </div>
        )}

        {/* At-Risk Deals Alert */}
        {atRiskDeals.data && atRiskDeals.data.length > 0 && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-red-600 text-xl">⚠️</span>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  {atRiskDeals.data.length} Deal{atRiskDeals.data.length > 1 ? 's' : ''} at Risk
                </h3>
                <p className="text-sm text-red-700">
                  AI has identified deals that need immediate attention
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main Prediction Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Revenue Forecast */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              💰 Revenue Forecast
            </h2>
            {revenueForecast.data ? (
              <div className="space-y-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-3xl font-bold text-green-600">
                    ${revenueForecast.data.predicted || '0'}
                  </div>
                  <div className="text-sm text-green-600">
                    Predicted Revenue ({selectedTimeRange})
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Confidence:</span>
                    <span className="font-medium">
                      {revenueForecast.data.confidence ? `${(revenueForecast.data.confidence * 100).toFixed(1)}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Trend:</span>
                    <span className="font-medium">
                      {revenueForecast.data.trend || 'Stable'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-gray-500">Loading revenue forecast...</div>
            )}
          </div>

          {/* Pipeline Health Forecast */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              📊 Pipeline Forecast
            </h2>
            {pipelineForecast.data ? (
              <div className="prose text-sm text-gray-700 max-h-64 overflow-y-auto">
                {pipelineForecast.data.split('\n').map((line, index) => (
                  <p key={index} className="mb-2">{line}</p>
                ))}
              </div>
            ) : (
              <div className="text-gray-500">Loading pipeline forecast...</div>
            )}
          </div>
        </div>

        {/* At-Risk Deals */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            🚨 At-Risk Deals
          </h2>
          {atRiskDeals.data && atRiskDeals.data.length > 0 ? (
            <div className="space-y-3">
              {atRiskDeals.data.slice(0, 10).map((deal) => (
                <div
                  key={deal.id}
                  className="flex items-center justify-between p-4 bg-red-50 rounded-lg cursor-pointer hover:bg-red-100"
                  onClick={() => setSelectedDealId(deal.id)}
                >
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{deal.title}</h3>
                    <div className="text-sm text-gray-600">
                      Value: ${deal.value.toLocaleString()} |
                      Status: {deal.status} |
                      Updated: {new Date(deal.update_time).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-red-600 font-medium">
                    High Risk
                  </div>
                </div>
              ))}
              {atRiskDeals.data.length > 10 && (
                <div className="text-center text-gray-500 text-sm">
                  ... and {atRiskDeals.data.length - 10} more deals
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              {atRiskDeals.loading ? (
                <div>
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-400 mx-auto mb-2"></div>
                  <p>Analyzing deals for risk...</p>
                </div>
              ) : (
                <div>
                  <span className="text-4xl mb-2 block">✅</span>
                  <p>No deals at high risk detected!</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Individual Deal Prediction */}
        {selectedDealId && dealPrediction.data && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">
                🔮 Deal Prediction Analysis
              </h2>
              <button
                onClick={() => setSelectedDealId(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {(dealPrediction.data.probability * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-blue-600">Win Probability</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {(dealPrediction.data.confidence * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-green-600">Confidence</div>
              </div>
              <div className={`text-center p-4 rounded-lg ${
                dealPrediction.data.riskLevel === 'high' ? 'bg-red-50' :
                dealPrediction.data.riskLevel === 'medium' ? 'bg-yellow-50' : 'bg-green-50'
              }`}>
                <div className={`text-2xl font-bold ${
                  dealPrediction.data.riskLevel === 'high' ? 'text-red-600' :
                  dealPrediction.data.riskLevel === 'medium' ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  {dealPrediction.data.riskLevel.toUpperCase()}
                </div>
                <div className={`text-sm ${
                  dealPrediction.data.riskLevel === 'high' ? 'text-red-600' :
                  dealPrediction.data.riskLevel === 'medium' ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  Risk Level
                </div>
              </div>
            </div>

            {/* Factors */}
            {dealPrediction.data.factors && dealPrediction.data.factors.length > 0 && (
              <div className="mb-4">
                <h3 className="font-medium text-gray-900 mb-3">Key Factors</h3>
                <div className="space-y-2">
                  {dealPrediction.data.factors.map((factor, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{factor.factor}</div>
                        <div className="text-sm text-gray-600">{factor.description}</div>
                      </div>
                      <div className={`text-sm font-medium ${
                        factor.impact > 0 ? 'text-green-600' : factor.impact < 0 ? 'text-red-600' : 'text-gray-600'
                      }`}>
                        {factor.impact > 0 ? '+' : ''}{(factor.impact * 100).toFixed(1)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendation */}
            {dealPrediction.data.recommendation && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-medium text-blue-900 mb-2">💡 AI Recommendation</h3>
                <p className="text-blue-800">{dealPrediction.data.recommendation}</p>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm">
          <p>
            AI predictions powered by Ollama ({process.env.NODE_ENV === 'development' ? 'qwen2.5:3b' : 'qwen2.5:3b'})
            via MCP + Claude Agent SDK
          </p>
        </div>
      </div>
    </MCPErrorBoundary>
  );
};

export default Predictions;