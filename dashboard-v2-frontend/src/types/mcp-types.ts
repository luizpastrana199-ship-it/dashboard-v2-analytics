/**
 * MCP Types for Dashboard V2 Frontend
 * TypeScript definitions for MCP protocol integration
 */

// Core MCP Protocol Types
export interface MCPResponse<T = any> {
  success: boolean;
  data: T;
  error?: MCPError;
  timestamp: string;
}

export interface MCPError {
  message: string;
  code: number;
  details?: any;
}

export interface MCPToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface MCPResource {
  uri: string;
}

export interface MCPPrompt {
  name: string;
  arguments: Record<string, any>;
}

// Dashboard Data Types (matching backend)
export interface KPI {
  name: string;
  value: number | string;
  previousValue?: number | string;
  change?: number;
  changeType?: 'percentage' | 'absolute';
  trend?: 'up' | 'down' | 'stable';
  format: 'currency' | 'number' | 'percentage';
}

export interface DashboardData {
  kpis: KPI[];
  dealsOverview: {
    total: number;
    won: number;
    lost: number;
    open: number;
    totalValue: number;
    averageDealValue: number;
    winRate: number;
  };
  pipelineMetrics: Array<{
    pipelineId: number;
    pipelineName: string;
    totalDeals: number;
    totalValue: number;
    averageAge: number;
    conversionRate: number;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
    entityId?: number;
    entityType?: string;
  }>;
  aiInsights?: {
    summary: string;
    alerts: string[];
    opportunities: string[];
    predictions?: DealPrediction[];
  };
}

export interface Deal {
  id: number;
  title: string;
  value: number;
  currency: string;
  status: string;
  stage_id: number;
  pipeline_id: number;
  owner_id: number;
  org_id?: number;
  person_id?: number;
  add_time: string;
  update_time: string;
  close_time?: string;
  won_time?: string;
  lost_time?: string;
  probability?: number;
  expected_close_date?: string;
}

export interface Pipeline {
  id: number;
  name: string;
  order_nr: number;
  active: boolean;
  deal_probability: boolean;
  add_time: string;
  update_time: string;
}

export interface Stage {
  id: number;
  name: string;
  pipeline_id: number;
  order_nr: number;
  active_flag: boolean;
  deal_probability?: number;
  rotten_days?: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  active_flag: boolean;
  role_id: number;
}

// AI Analysis Types
export interface DealPrediction {
  dealId: number;
  probability: number; // 0-1
  confidence: number; // 0-1
  factors: Array<{
    factor: string;
    impact: number; // -1 to 1
    description: string;
  }>;
  recommendation: string;
  estimatedCloseDate?: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface PipelineHealth {
  pipelineId: number;
  overallHealth: number; // 0-10
  healthScore: number; // 0-10 (for compatibility)
  stages: Array<{
    stageId: number;
    stageName: string;
    healthScore: number; // 0-10
    avgTimeInStage: number;
    conversionRate: number;
    bottleneckRisk: number; // 0-1
  }>;
  bottlenecks: Array<{
    stageId: number;
    stageName: string;
    severity: 'low' | 'medium' | 'high';
    description: string;
    suggestedAction: string;
  }>;
  recommendations: string[];
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  context: 'deals' | 'pipeline' | 'overall';
  priority: 'high' | 'medium' | 'low';
  actionable: boolean;
  estimatedImpact: number; // 0-10
  estimatedEffort: number; // 1-10
  category: string;
  relatedEntityIds: number[];
  createdAt: string;
}

// Request Types for MCP Tools
export interface DashboardDataRequest {
  timeRange: '7d' | '30d' | '90d' | '1y';
  includeAnalytics?: boolean;
  includeRecommendations?: boolean;
}

export interface PredictDealOutcomeRequest {
  dealId: number;
  includeFactors?: boolean;
  confidenceThreshold?: number;
}

export interface AnalyzePipelineHealthRequest {
  pipelineId?: number;
  includeStageAnalysis?: boolean;
  includeBottlenecks?: boolean;
}

export interface GenerateRecommendationsRequest {
  context?: 'deals' | 'pipeline' | 'overall';
  priority?: 'high' | 'medium' | 'low';
  limit?: number;
}

// Resource URI types for structured access
export type PipedriveResourceURI =
  | 'pipedrive://deals/active'
  | 'pipedrive://deals/recent'
  | 'pipedrive://deals/won'
  | 'pipedrive://deals/lost'
  | 'pipedrive://pipelines/all'
  | 'pipedrive://stages/all'
  | 'pipedrive://users/active';

export type AnalyticsResourceURI =
  | 'analytics://kpis/current'
  | 'analytics://insights/trends'
  | 'analytics://metrics/performance'
  | 'analytics://forecasts/revenue';

export type MCPResourceURI = PipedriveResourceURI | AnalyticsResourceURI;

// MCP Tool names for type safety
export type DashboardToolName =
  | 'get_dashboard_data'
  | 'get_kpi_summary'
  | 'get_recent_activity'
  | 'get_deal_insights';

export type PredictionToolName =
  | 'predict_deal_outcome'
  | 'predict_pipeline_performance'
  | 'predict_revenue_forecast'
  | 'identify_at_risk_deals';

export type RecommendationToolName =
  | 'generate_recommendations'
  | 'get_quick_wins'
  | 'analyze_performance_gaps'
  | 'get_process_improvements';

export type MCPToolName = DashboardToolName | PredictionToolName | RecommendationToolName;

// MCP Prompt names
export type AnalysisPromptName =
  | 'deal-analysis'
  | 'pipeline-analysis'
  | 'opportunity-analysis'
  | 'risk-analysis';

export type ForecastPromptName =
  | 'pipeline-forecast'
  | 'revenue-forecast'
  | 'deal-timeline'
  | 'market-trends';

export type MCPPromptName = AnalysisPromptName | ForecastPromptName;

// React Hook State Types
export interface MCPDataState<T = any> {
  data: T | null;
  loading: boolean;
  error: string | null;
  lastFetch: Date | null;
  cached: boolean;
}

export interface MCPConnectionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  isConnected: boolean;
  lastConnected: Date | null;
  error: string | null;
  retryCount: number;
}

// Configuration Types
export interface MCPClientConfig {
  serverUrl: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  enableMockMode?: boolean;
  enableCache?: boolean;
  cacheTTL?: number;
}

export interface MCPServiceConfig extends MCPClientConfig {
  autoConnect?: boolean;
  enableHeartbeat?: boolean;
  heartbeatInterval?: number;
  maxConcurrentRequests?: number;
}

// Utility Types
export type MCPRequestStatus = 'idle' | 'loading' | 'success' | 'error';

export interface MCPRequestState<T = any> {
  status: MCPRequestStatus;
  data: T | null;
  error: MCPError | null;
  timestamp: Date | null;
}

// Event Types for Real-time Updates
export interface MCPRealtimeUpdate {
  type: 'deal_updated' | 'pipeline_changed' | 'kpi_refresh' | 'recommendation_new';
  entityId?: number;
  data: any;
  timestamp: string;
}

// Analytics and Metrics Types
export interface MCPPerformanceMetrics {
  toolCalls: {
    total: number;
    successful: number;
    failed: number;
    averageResponseTime: number;
  };
  resources: {
    total: number;
    cached: number;
    fresh: number;
    averageResponseTime: number;
  };
  prompts: {
    total: number;
    successful: number;
    failed: number;
    averageResponseTime: number;
  };
  cacheStats: {
    size: number;
    hitRate: number;
    entries: string[];
  };
}

// Type guards for runtime type checking
export const isDashboardData = (data: any): data is DashboardData => {
  return data &&
    typeof data === 'object' &&
    Array.isArray(data.kpis) &&
    typeof data.dealsOverview === 'object' &&
    Array.isArray(data.pipelineMetrics) &&
    Array.isArray(data.recentActivity);
};

export const isDealPrediction = (data: any): data is DealPrediction => {
  return data &&
    typeof data === 'object' &&
    typeof data.dealId === 'number' &&
    typeof data.probability === 'number' &&
    typeof data.confidence === 'number' &&
    Array.isArray(data.factors);
};

export const isRecommendation = (data: any): data is Recommendation => {
  return data &&
    typeof data === 'object' &&
    typeof data.id === 'string' &&
    typeof data.title === 'string' &&
    typeof data.description === 'string' &&
    ['deals', 'pipeline', 'overall'].includes(data.context) &&
    ['high', 'medium', 'low'].includes(data.priority);
};

// Helper types for component props
export interface MCPComponentProps {
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

export interface MCPDataComponentProps<T> extends MCPComponentProps {
  data: T | null;
  renderData: (data: T) => React.ReactNode;
  renderLoading?: () => React.ReactNode;
  renderError?: (error: string) => React.ReactNode;
}

// Export commonly used type combinations
export type MCPDashboardResponse = MCPResponse<DashboardData>;
export type MCPPredictionResponse = MCPResponse<DealPrediction>;
export type MCPRecommendationResponse = MCPResponse<Recommendation[]>;
export type MCPHealthResponse = MCPResponse<PipelineHealth>;