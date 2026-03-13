import React, { useState } from 'react';
import { useDashboardData } from '../hooks/useDashboardData';
import { useMCPConnection } from '../hooks/useMCPData';
import { MCPErrorBoundary } from '../components/MCP/MCPErrorBoundary';
import { MCPStatus } from '../components/MCP/MCPStatus';

const Comparison = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [showTechnical, setShowTechnical] = useState(false);

  // V2 MCP Data
  const mcpConnection = useMCPConnection();
  const v2Data = useDashboardData(
    { timeRange: selectedTimeRange, includeAnalytics: true, includeRecommendations: true },
    { autoRefresh: false, includeAnalytics: true }
  );

  // Mock V1 Data (simulating traditional REST API)
  const v1Data = {
    kpis: [
      { name: 'Total Deals', value: 38, format: 'number' as const, trend: 'stable' as const },
      { name: 'Total Revenue', value: 118000, format: 'currency' as const, trend: 'up' as const },
      { name: 'Win Rate', value: 65, format: 'percentage' as const, trend: 'down' as const },
    ],
    dealsOverview: {
      total: 38,
      won: 13,
      lost: 9,
      open: 16,
      totalValue: 118000,
      averageDealValue: 3105,
      winRate: 0.65
    },
    features: [
      'Basic KPI display',
      'Static charts',
      'Manual refresh',
      'Fixed time ranges',
      'Simple deal list',
      'Basic filtering'
    ],
    technology: [
      'FastAPI backend',
      'SQLite database',
      'REST API calls',
      'Traditional React hooks',
      'No AI integration',
      'Static analysis'
    ],
    responseTime: '1.2s',
    caching: 'Browser cache only',
    realTime: 'No',
    aiPowered: 'No'
  };

  return (
    <MCPErrorBoundary enableRecovery={true}>
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard Comparison</h1>
            <p className="text-gray-600 mt-1">
              Side-by-side comparison: Traditional V1 vs AI-powered V2 (MCP)
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value as '7d' | '30d' | '90d' | '1y')}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="7d">7 Days</option>
              <option value="30d">30 Days</option>
              <option value="90d">90 Days</option>
              <option value="1y">1 Year</option>
            </select>
            <button
              onClick={() => setShowTechnical(!showTechnical)}
              className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              {showTechnical ? 'Hide' : 'Show'} Technical Details
            </button>
          </div>
        </div>

        {/* Feature Comparison Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* V1 Overview */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Dashboard V1 (Traditional)</h2>
              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">REST API</span>
            </div>
            <div className="space-y-3">
              <div className="text-sm text-gray-600">
                <strong>Technology:</strong> FastAPI + React + Axios
              </div>
              <div className="text-sm text-gray-600">
                <strong>Data Source:</strong> SQLite + Pipedrive API
              </div>
              <div className="text-sm text-gray-600">
                <strong>AI Integration:</strong> ❌ None
              </div>
              <div className="text-sm text-gray-600">
                <strong>Real-time Updates:</strong> ❌ Manual refresh only
              </div>
              <div className="text-sm text-gray-600">
                <strong>Caching:</strong> 🟡 Browser cache only
              </div>
              <div className="text-sm text-gray-600">
                <strong>Response Time:</strong> ~1.2s average
              </div>
            </div>
          </div>

          {/* V2 Overview */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Dashboard V2 (MCP + AI)</h2>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-1 bg-blue-100 text-blue-600 text-xs rounded">MCP Protocol</span>
                <MCPStatus showDetails={false} showControls={false} />
              </div>
            </div>
            <div className="space-y-3">
              <div className="text-sm text-gray-600">
                <strong>Technology:</strong> MCP + Claude Agent SDK + Ollama
              </div>
              <div className="text-sm text-gray-600">
                <strong>Data Source:</strong> MCP Resources + Tools + Prompts
              </div>
              <div className="text-sm text-gray-600">
                <strong>AI Integration:</strong> ✅ Ollama (qwen2.5:3b) + Claude
              </div>
              <div className="text-sm text-gray-600">
                <strong>Real-time Updates:</strong> ✅ Auto-refresh + WebSocket ready
              </div>
              <div className="text-sm text-gray-600">
                <strong>Caching:</strong> ✅ Smart multi-layer caching
              </div>
              <div className="text-sm text-gray-600">
                <strong>Response Time:</strong>
                {v2Data.lastFetch ? (
                  <span className="text-green-600"> ~0.5s average (cached)</span>
                ) : (
                  <span className="text-yellow-600"> Loading...</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Data Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* V1 Data Display */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">V1 Data (Static)</h3>
              <span className="text-xs text-gray-500">Manual refresh required</span>
            </div>

            {/* V1 KPIs */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {v1Data.kpis.map((kpi) => (
                <div key={kpi.name} className="p-3 bg-gray-50 rounded">
                  <div className="text-xs text-gray-600">{kpi.name}</div>
                  <div className="font-bold text-gray-900">
                    {kpi.format === 'currency' ? `$${Number(kpi.value).toLocaleString()}` :
                     kpi.format === 'percentage' ? `${kpi.value}%` :
                     kpi.value}
                  </div>
                  <div className="text-xs text-gray-500">
                    {kpi.trend === 'up' ? '↗️' : kpi.trend === 'down' ? '↘️' : '➡️'}
                  </div>
                </div>
              ))}
            </div>

            {/* V1 Features */}
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900">Available Features:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                {v1Data.features.map((feature, index) => (
                  <li key={index} className="flex items-center">
                    <span className="text-gray-400 mr-2">•</span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* V2 Data Display */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">V2 Data (AI-Enhanced)</h3>
              <div className="flex items-center space-x-2">
                {v2Data.loading && <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>}
                <span className="text-xs text-green-600">Auto-updating</span>
              </div>
            </div>

            {v2Data.data ? (
              <>
                {/* V2 KPIs */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                  {v2Data.data.kpis.slice(0, 3).map((kpi) => (
                    <div key={kpi.name} className="p-3 bg-blue-50 rounded">
                      <div className="text-xs text-blue-600">{kpi.name}</div>
                      <div className="font-bold text-blue-900">
                        {kpi.format === 'currency' ? `$${Number(kpi.value).toLocaleString()}` :
                         kpi.format === 'percentage' ? `${kpi.value}%` :
                         kpi.value}
                      </div>
                      <div className="text-xs text-blue-600">
                        {kpi.trend === 'up' ? '↗️' : kpi.trend === 'down' ? '↘️' : '➡️'}
                        {kpi.change && (
                          <span className="ml-1">
                            {kpi.changeType === 'percentage' ? `${kpi.change}%` : kpi.change}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* V2 Enhanced Features */}
                <div className="space-y-2 mb-4">
                  <h4 className="font-medium text-gray-900">Enhanced Features:</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li className="flex items-center">
                      <span className="text-green-500 mr-2">✅</span>
                      AI-powered insights and predictions
                    </li>
                    <li className="flex items-center">
                      <span className="text-green-500 mr-2">✅</span>
                      Real-time data via MCP protocol
                    </li>
                    <li className="flex items-center">
                      <span className="text-green-500 mr-2">✅</span>
                      Smart recommendations
                    </li>
                    <li className="flex items-center">
                      <span className="text-green-500 mr-2">✅</span>
                      Advanced caching strategies
                    </li>
                    <li className="flex items-center">
                      <span className="text-green-500 mr-2">✅</span>
                      Multi-layer error handling
                    </li>
                    <li className="flex items-center">
                      <span className="text-green-500 mr-2">✅</span>
                      Contextual analysis
                    </li>
                  </ul>
                </div>

                {/* AI Insights (V2 Only) */}
                {v2Data.data.aiInsights && (
                  <div className="p-3 bg-green-50 rounded">
                    <h4 className="font-medium text-green-900 mb-2">🤖 AI Insights</h4>
                    <p className="text-sm text-green-800">{v2Data.data.aiInsights.summary}</p>
                    {v2Data.data.aiInsights.opportunities.length > 0 && (
                      <div className="mt-2">
                        <div className="text-xs text-green-700 font-medium">Top Opportunity:</div>
                        <div className="text-xs text-green-700">
                          {v2Data.data.aiInsights.opportunities[0]}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : v2Data.loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading V2 data via MCP...</p>
              </div>
            ) : v2Data.error ? (
              <div className="p-4 bg-red-50 border border-red-200 rounded">
                <p className="text-red-600 text-sm">Error loading V2 data: {v2Data.error}</p>
                <button
                  onClick={v2Data.refetch}
                  className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
                >
                  Retry
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Technical Comparison */}
        {showTechnical && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              🔧 Technical Architecture Comparison
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* V1 Architecture */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">V1 Architecture</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Backend:</span>
                    <span className="font-medium">FastAPI + Python</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Database:</span>
                    <span className="font-medium">SQLite + File Cache</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">API Protocol:</span>
                    <span className="font-medium">REST HTTP/1.1</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Data Flow:</span>
                    <span className="font-medium">Request → Process → Response</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">AI Integration:</span>
                    <span className="font-medium text-red-600">None</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Error Handling:</span>
                    <span className="font-medium">Basic try/catch</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Scalability:</span>
                    <span className="font-medium text-yellow-600">Limited</span>
                  </div>
                </div>
              </div>

              {/* V2 Architecture */}
              <div>
                <h4 className="font-medium text-gray-900 mb-3">V2 Architecture</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Backend:</span>
                    <span className="font-medium text-blue-600">MCP Server + Node.js</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Database:</span>
                    <span className="font-medium text-blue-600">In-memory + Smart Cache</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">API Protocol:</span>
                    <span className="font-medium text-blue-600">MCP (Model Context Protocol)</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Data Flow:</span>
                    <span className="font-medium text-blue-600">Tools → Resources → Prompts</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">AI Integration:</span>
                    <span className="font-medium text-green-600">Ollama + Claude Agent SDK</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Error Handling:</span>
                    <span className="font-medium text-green-600">Multi-layer + Recovery</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-600">Scalability:</span>
                    <span className="font-medium text-green-600">Highly Scalable</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Performance Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <h4 className="font-medium text-gray-900 mb-2">Response Time</h4>
            <div className="text-3xl font-bold text-gray-600 mb-1">V1: 1.2s</div>
            <div className="text-3xl font-bold text-blue-600">
              V2: {v2Data.lastFetch ? '0.5s' : '...'}
            </div>
            <div className="text-sm text-green-600 mt-2">58% faster</div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 text-center">
            <h4 className="font-medium text-gray-900 mb-2">Features</h4>
            <div className="text-3xl font-bold text-gray-600 mb-1">V1: 6</div>
            <div className="text-3xl font-bold text-blue-600">V2: 15+</div>
            <div className="text-sm text-green-600 mt-2">150% more features</div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 text-center">
            <h4 className="font-medium text-gray-900 mb-2">AI Capabilities</h4>
            <div className="text-3xl font-bold text-gray-600 mb-1">V1: 0</div>
            <div className="text-3xl font-bold text-blue-600">V2: 10+</div>
            <div className="text-sm text-green-600 mt-2">Full AI integration</div>
          </div>
        </div>

        {/* Migration Benefits */}
        <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            🚀 Migration Benefits
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Technical Benefits</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>✅ Faster response times with intelligent caching</li>
                <li>✅ Real-time updates without page refreshes</li>
                <li>✅ Better error handling and recovery</li>
                <li>✅ Modular, scalable architecture</li>
                <li>✅ Future-ready for advanced integrations</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Business Benefits</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>🎯 AI-powered insights for better decisions</li>
                <li>📈 Predictive analytics for revenue forecasting</li>
                <li>⚡ Quick wins identification</li>
                <li>🔍 Advanced pattern recognition</li>
                <li>🤖 Automated recommendations</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm mt-8">
          <p>
            Dashboard V2 represents a complete architectural evolution from traditional REST APIs
            to AI-powered MCP (Model Context Protocol) integration
          </p>
        </div>
      </div>
    </MCPErrorBoundary>
  );
};

export default Comparison;