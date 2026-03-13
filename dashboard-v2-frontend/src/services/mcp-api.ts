/**
 * MCP API Service Layer for Dashboard V2
 * High-level service methods for MCP integration
 */
import { MCPClient, createMCPClient } from '../lib/mcp-client';
import type {
  MCPServiceConfig,
  DashboardData,
  DashboardDataRequest,
  DealPrediction,
  PredictDealOutcomeRequest,
  PipelineHealth,
  AnalyzePipelineHealthRequest,
  Recommendation,
  GenerateRecommendationsRequest,
  Deal,
  Pipeline,
  KPI,
  MCPResourceURI,
  MCPToolName,
  MCPPromptName,
  MCPRealtimeUpdate
} from '../types/mcp-types';

export class MCPApiService {
  private client: MCPClient;
  private config: MCPServiceConfig;
  private heartbeatInterval?: NodeJS.Timeout;
  private eventListeners: Map<string, Function[]> = new Map();

  constructor(config: MCPServiceConfig) {
    this.config = {
      autoConnect: true,
      enableHeartbeat: true,
      heartbeatInterval: 30000, // 30 seconds
      maxConcurrentRequests: 5,
      ...config
    };

    this.client = createMCPClient(this.config);
    this.setupEventHandlers();

    if (this.config.autoConnect) {
      this.connect();
    }
  }

  /**
   * Setup MCP client event handlers
   */
  private setupEventHandlers(): void {
    this.client.on('status-change', (event) => {
      console.log('[MCP API] Connection status changed:', event.data.status);
      this.emitEvent('connection-status', event.data);

      if (event.data.status === 'connected' && this.config.enableHeartbeat) {
        this.startHeartbeat();
      } else if (event.data.status !== 'connected') {
        this.stopHeartbeat();
      }
    });

    this.client.on('error', (event) => {
      console.error('[MCP API] Client error:', event.data);
      this.emitEvent('error', event.data);
    });
  }

  /**
   * Connect to MCP server
   */
  async connect(): Promise<boolean> {
    console.log('[MCP API] Connecting to MCP server...');
    const success = await this.client.connect();

    if (success) {
      console.log('[MCP API] Successfully connected');
      this.emitEvent('connected', { timestamp: new Date() });
    } else {
      console.error('[MCP API] Failed to connect');
      this.emitEvent('connection-failed', { timestamp: new Date() });
    }

    return success;
  }

  /**
   * Disconnect from MCP server
   */
  disconnect(): void {
    console.log('[MCP API] Disconnecting from MCP server...');
    this.stopHeartbeat();
    this.client.disconnect();
    this.emitEvent('disconnected', { timestamp: new Date() });
  }

  /**
   * Check if service is connected
   */
  isConnected(): boolean {
    return this.client.isConnected();
  }

  // Dashboard Data Methods

  /**
   * Get comprehensive dashboard data
   */
  async getDashboardData(request: DashboardDataRequest = { timeRange: '30d' }): Promise<DashboardData> {
    console.log('[MCP API] Fetching dashboard data...', request);
    return await this.client.callTool<DashboardData>('get_dashboard_data', request);
  }

  /**
   * Get KPI summary
   */
  async getKPISummary(timeRange: '7d' | '30d' | '90d' | '1y' = '30d', includeComparison = true): Promise<KPI[]> {
    console.log('[MCP API] Fetching KPI summary...', { timeRange, includeComparison });
    return await this.client.callTool<KPI[]>('get_kpi_summary', {
      timeRange,
      includeComparison
    });
  }

  /**
   * Get recent activity feed
   */
  async getRecentActivity(limit = 20, includeAIInsights = false): Promise<any[]> {
    console.log('[MCP API] Fetching recent activity...', { limit, includeAIInsights });
    return await this.client.callTool<any[]>('get_recent_activity', {
      limit,
      includeAIInsights
    });
  }

  /**
   * Get detailed deal insights
   */
  async getDealInsights(
    dealId: number,
    includeHistorical = true,
    includePrediction = true
  ): Promise<any> {
    console.log('[MCP API] Fetching deal insights...', { dealId, includeHistorical, includePrediction });
    return await this.client.callTool('get_deal_insights', {
      dealId,
      includeHistorical,
      includePrediction
    });
  }

  // Prediction Methods

  /**
   * Predict deal outcome
   */
  async predictDealOutcome(request: PredictDealOutcomeRequest): Promise<DealPrediction> {
    console.log('[MCP API] Predicting deal outcome...', request);
    return await this.client.callTool<DealPrediction>('predict_deal_outcome', request);
  }

  /**
   * Predict pipeline performance
   */
  async predictPipelinePerformance(pipelineId?: number): Promise<any> {
    console.log('[MCP API] Predicting pipeline performance...', { pipelineId });
    return await this.client.callTool('predict_pipeline_performance', { pipelineId });
  }

  /**
   * Get revenue forecast
   */
  async getRevenueForecast(timeRange: '30d' | '90d' | '1y' = '90d'): Promise<any> {
    console.log('[MCP API] Fetching revenue forecast...', { timeRange });
    return await this.client.callTool('predict_revenue_forecast', { timeRange });
  }

  /**
   * Identify at-risk deals
   */
  async getAtRiskDeals(): Promise<Deal[]> {
    console.log('[MCP API] Identifying at-risk deals...');
    return await this.client.callTool<Deal[]>('identify_at_risk_deals', {});
  }

  // Recommendation Methods

  /**
   * Generate recommendations
   */
  async generateRecommendations(request: GenerateRecommendationsRequest = {}): Promise<Recommendation[]> {
    console.log('[MCP API] Generating recommendations...', request);
    return await this.client.callTool<Recommendation[]>('generate_recommendations', request);
  }

  /**
   * Get quick wins
   */
  async getQuickWins(limit = 5): Promise<Recommendation[]> {
    console.log('[MCP API] Fetching quick wins...', { limit });
    return await this.client.callTool<Recommendation[]>('get_quick_wins', { limit });
  }

  /**
   * Analyze performance gaps
   */
  async analyzePerformanceGaps(): Promise<any> {
    console.log('[MCP API] Analyzing performance gaps...');
    return await this.client.callTool('analyze_performance_gaps', {});
  }

  /**
   * Get process improvements
   */
  async getProcessImprovements(): Promise<Recommendation[]> {
    console.log('[MCP API] Fetching process improvements...');
    return await this.client.callTool<Recommendation[]>('get_process_improvements', {});
  }

  // Pipeline Health Methods

  /**
   * Analyze pipeline health
   */
  async analyzePipelineHealth(request: AnalyzePipelineHealthRequest = {}): Promise<PipelineHealth> {
    console.log('[MCP API] Analyzing pipeline health...', request);

    // This might be a combination of tools and resources
    const healthData = await this.client.callTool<PipelineHealth>('analyze_pipeline_health', request);
    return healthData;
  }

  // Resource Methods

  /**
   * Get active deals
   */
  async getActiveDeals(): Promise<Deal[]> {
    console.log('[MCP API] Fetching active deals...');
    const response = await this.client.getResource<{ deals: Deal[] }>('pipedrive://deals/active');
    return response.deals || [];
  }

  /**
   * Get all pipelines
   */
  async getPipelines(): Promise<Pipeline[]> {
    console.log('[MCP API] Fetching pipelines...');
    const response = await this.client.getResource<{ pipelines: Pipeline[] }>('pipedrive://pipelines/all');
    return response.pipelines || [];
  }

  /**
   * Get current KPIs from analytics
   */
  async getAnalyticsKPIs(): Promise<KPI[]> {
    console.log('[MCP API] Fetching analytics KPIs...');
    const response = await this.client.getResource<{ kpis: KPI[] }>('analytics://kpis/current');
    return response.kpis || [];
  }

  /**
   * Get performance insights
   */
  async getPerformanceInsights(): Promise<any> {
    console.log('[MCP API] Fetching performance insights...');
    return await this.client.getResource('analytics://insights/trends');
  }

  // Prompt Methods

  /**
   * Invoke deal analysis prompt
   */
  async analyzeDealWithAI(dealId: number, analysisType = 'comprehensive'): Promise<string> {
    console.log('[MCP API] Invoking deal analysis prompt...', { dealId, analysisType });
    return await this.client.invokePrompt<string>('deal-analysis', {
      dealId,
      analysisType
    });
  }

  /**
   * Invoke pipeline forecast prompt
   */
  async getPipelineForecast(timeframe = '30d', includeConfidence = true): Promise<string> {
    console.log('[MCP API] Invoking pipeline forecast prompt...', { timeframe, includeConfidence });
    return await this.client.invokePrompt<string>('pipeline-forecast', {
      timeframe,
      includeConfidence
    });
  }

  // Utility Methods

  /**
   * Generic tool call method
   */
  async callTool<T = any>(name: MCPToolName, args: any = {}): Promise<T> {
    console.log('[MCP API] Generic tool call:', name, args);
    return await this.client.callTool<T>(name, args);
  }

  /**
   * Generic resource fetch method
   */
  async getResource<T = any>(uri: MCPResourceURI): Promise<T> {
    console.log('[MCP API] Generic resource fetch:', uri);
    return await this.client.getResource<T>(uri);
  }

  /**
   * Generic prompt invocation method
   */
  async invokePrompt<T = string>(name: MCPPromptName, args: any = {}): Promise<T> {
    console.log('[MCP API] Generic prompt invocation:', name, args);
    return await this.client.invokePrompt<T>(name, args);
  }

  /**
   * Clear client cache
   */
  clearCache(): void {
    console.log('[MCP API] Clearing cache...');
    this.client.clearCache();
    this.emitEvent('cache-cleared', { timestamp: new Date() });
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; entries: string[] } {
    return this.client.getCacheStats();
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): 'disconnected' | 'connecting' | 'connected' | 'error' {
    return this.client.getStatus();
  }

  // Event handling

  /**
   * Add event listener
   */
  on(event: string, listener: Function): void {
    const listeners = this.eventListeners.get(event) || [];
    listeners.push(listener);
    this.eventListeners.set(event, listeners);
  }

  /**
   * Remove event listener
   */
  off(event: string, listener: Function): void {
    const listeners = this.eventListeners.get(event) || [];
    const index = listeners.indexOf(listener);
    if (index > -1) {
      listeners.splice(index, 1);
    }
  }

  /**
   * Emit event to listeners
   */
  private emitEvent(event: string, data: any): void {
    const listeners = this.eventListeners.get(event) || [];
    listeners.forEach(listener => {
      try {
        listener(data);
      } catch (error) {
        console.error('[MCP API] Event listener error:', error);
      }
    });
  }

  // Heartbeat functionality

  /**
   * Start heartbeat to maintain connection
   */
  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(async () => {
      try {
        // Use a simple tool call as heartbeat
        await this.client.callTool('get_kpi_summary', { timeRange: '7d', includeComparison: false });
        console.log('[MCP API] Heartbeat successful');
      } catch (error) {
        console.warn('[MCP API] Heartbeat failed:', error);
        this.emitEvent('heartbeat-failed', { error });
      }
    }, this.config.heartbeatInterval);

    console.log('[MCP API] Heartbeat started');
  }

  /**
   * Stop heartbeat
   */
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = undefined;
      console.log('[MCP API] Heartbeat stopped');
    }
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    console.log('[MCP API] Destroying service...');
    this.stopHeartbeat();
    this.disconnect();
    this.eventListeners.clear();
  }
}

// Default service instance
let defaultService: MCPApiService | null = null;

/**
 * Get or create default MCP API service instance
 */
export const getMCPApiService = (config?: MCPServiceConfig): MCPApiService => {
  if (!defaultService) {
    const defaultConfig: MCPServiceConfig = {
      serverUrl: process.env.NODE_ENV === 'development'
        ? 'http://localhost:8001'
        : 'http://187.77.237.110:8001',
      enableMockMode: process.env.NODE_ENV === 'development',
      autoConnect: true,
      enableHeartbeat: true,
      enableCache: true,
      timeout: 10000,
      ...config
    };

    defaultService = new MCPApiService(defaultConfig);
  }

  return defaultService;
};

/**
 * Create a new MCP API service instance
 */
export const createMCPApiService = (config: MCPServiceConfig): MCPApiService => {
  return new MCPApiService(config);
};