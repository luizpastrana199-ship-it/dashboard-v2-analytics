/**
 * MCP Client for Dashboard V2 Frontend
 * Connects React frontend to MCP backend via structured protocols
 */
import axios, { type AxiosInstance, AxiosError } from 'axios';
import type { MCPResponse, MCPError, MCPToolCall, MCPResource, MCPPrompt } from '../types/mcp-types';

// MCP Client Configuration
export interface MCPClientConfig {
  serverUrl: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  enableMockMode?: boolean;
  enableCache?: boolean;
  cacheTTL?: number;
}

// Connection status type
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

// Event types for connection status
export type MCPClientEventType = 'status-change' | 'tool-call' | 'resource-fetch' | 'error';

export interface MCPClientEvent {
  type: MCPClientEventType;
  data: any;
  timestamp: Date;
}

export class MCPClient {
  private config: MCPClientConfig;
  private httpClient: AxiosInstance;
  private status: ConnectionStatus = 'disconnected';
  private eventListeners: Map<MCPClientEventType, Function[]> = new Map();
  private cache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;

  constructor(config: MCPClientConfig) {
    this.config = {
      timeout: 10000,
      retryAttempts: 3,
      retryDelay: 1000,
      enableMockMode: false,
      enableCache: true,
      cacheTTL: 300000, // 5 minutes
      ...config
    };

    this.httpClient = axios.create({
      baseURL: this.config.serverUrl,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    this.setupAxiosInterceptors();
    this.initializeEventListeners();
  }

  /**
   * Setup axios interceptors for request/response handling
   */
  private setupAxiosInterceptors(): void {
    // Request interceptor
    this.httpClient.interceptors.request.use(
      (config) => {
        console.log(`[MCP Client] Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('[MCP Client] Request error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.httpClient.interceptors.response.use(
      (response) => {
        console.log(`[MCP Client] Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error: AxiosError) => {
        console.error('[MCP Client] Response error:', error.message);
        this.handleConnectionError(error);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Initialize default event listeners
   */
  private initializeEventListeners(): void {
    // Initialize event listener arrays
    this.eventListeners.set('status-change', []);
    this.eventListeners.set('tool-call', []);
    this.eventListeners.set('resource-fetch', []);
    this.eventListeners.set('error', []);
  }

  /**
   * Connect to MCP server
   */
  async connect(): Promise<boolean> {
    if (this.config.enableMockMode) {
      console.log('[MCP Client] Running in mock mode');
      this.setStatus('connected');
      return true;
    }

    this.setStatus('connecting');

    try {
      // Test connection with health check
      const response = await this.httpClient.get('/health');
      if (response.status === 200) {
        this.setStatus('connected');
        this.reconnectAttempts = 0;
        console.log('[MCP Client] Successfully connected to MCP server');
        return true;
      }
    } catch (error) {
      console.error('[MCP Client] Connection failed:', error);
      this.setStatus('error');
      this.handleConnectionError(error as AxiosError);
    }

    return false;
  }

  /**
   * Disconnect from MCP server
   */
  disconnect(): void {
    this.setStatus('disconnected');
    this.clearCache();
    console.log('[MCP Client] Disconnected from MCP server');
  }

  /**
   * Call an MCP tool
   */
  async callTool<T = any>(name: string, args: any = {}): Promise<T> {
    const cacheKey = `tool:${name}:${JSON.stringify(args)}`;

    // Check cache first
    if (this.config.enableCache && this.hasValidCache(cacheKey)) {
      console.log(`[MCP Client] Returning cached result for tool: ${name}`);
      return this.getCache(cacheKey) as T;
    }

    this.emitEvent('tool-call', { name, args });

    if (this.config.enableMockMode) {
      return this.getMockToolResponse(name, args) as T;
    }

    try {
      const toolCall: MCPToolCall = {
        name,
        arguments: args
      };

      const response = await this.httpClient.post<MCPResponse<T>>('/tools/call', toolCall);

      if (response.data.success) {
        // Cache successful responses
        if (this.config.enableCache) {
          this.setCache(cacheKey, response.data.data, this.config.cacheTTL!);
        }

        console.log(`[MCP Client] Tool '${name}' executed successfully`);
        return response.data.data;
      } else {
        throw new Error(response.data.error?.message || 'Tool execution failed');
      }
    } catch (error) {
      console.error(`[MCP Client] Tool '${name}' failed:`, error);
      this.emitEvent('error', { tool: name, error });
      throw this.createMCPError(error as AxiosError, `Tool '${name}' execution failed`);
    }
  }

  /**
   * Get an MCP resource
   */
  async getResource<T = any>(uri: string): Promise<T> {
    const cacheKey = `resource:${uri}`;

    // Check cache first
    if (this.config.enableCache && this.hasValidCache(cacheKey)) {
      console.log(`[MCP Client] Returning cached resource: ${uri}`);
      return this.getCache(cacheKey) as T;
    }

    this.emitEvent('resource-fetch', { uri });

    if (this.config.enableMockMode) {
      return this.getMockResourceResponse(uri) as T;
    }

    try {
      const resource: MCPResource = { uri };
      const response = await this.httpClient.post<MCPResponse<T>>('/resources/read', resource);

      if (response.data.success) {
        // Cache successful responses
        if (this.config.enableCache) {
          this.setCache(cacheKey, response.data.data, this.config.cacheTTL!);
        }

        console.log(`[MCP Client] Resource '${uri}' fetched successfully`);
        return response.data.data;
      } else {
        throw new Error(response.data.error?.message || 'Resource fetch failed');
      }
    } catch (error) {
      console.error(`[MCP Client] Resource '${uri}' failed:`, error);
      this.emitEvent('error', { resource: uri, error });
      throw this.createMCPError(error as AxiosError, `Resource '${uri}' fetch failed`);
    }
  }

  /**
   * Invoke an MCP prompt
   */
  async invokePrompt<T = string>(name: string, args: any = {}): Promise<T> {
    const cacheKey = `prompt:${name}:${JSON.stringify(args)}`;

    // Check cache first
    if (this.config.enableCache && this.hasValidCache(cacheKey)) {
      console.log(`[MCP Client] Returning cached prompt: ${name}`);
      return this.getCache(cacheKey) as T;
    }

    if (this.config.enableMockMode) {
      return this.getMockPromptResponse(name, args) as T;
    }

    try {
      const prompt: MCPPrompt = {
        name,
        arguments: args
      };

      const response = await this.httpClient.post<MCPResponse<T>>('/prompts/invoke', prompt);

      if (response.data.success) {
        // Cache successful responses (shorter TTL for prompts)
        if (this.config.enableCache) {
          this.setCache(cacheKey, response.data.data, this.config.cacheTTL! / 2);
        }

        console.log(`[MCP Client] Prompt '${name}' invoked successfully`);
        return response.data.data;
      } else {
        throw new Error(response.data.error?.message || 'Prompt invocation failed');
      }
    } catch (error) {
      console.error(`[MCP Client] Prompt '${name}' failed:`, error);
      this.emitEvent('error', { prompt: name, error });
      throw this.createMCPError(error as AxiosError, `Prompt '${name}' invocation failed`);
    }
  }

  /**
   * Get current connection status
   */
  getStatus(): ConnectionStatus {
    return this.status;
  }

  /**
   * Check if client is connected
   */
  isConnected(): boolean {
    return this.status === 'connected';
  }

  /**
   * Add event listener
   */
  on(event: MCPClientEventType, listener: Function): void {
    const listeners = this.eventListeners.get(event) || [];
    listeners.push(listener);
    this.eventListeners.set(event, listeners);
  }

  /**
   * Remove event listener
   */
  off(event: MCPClientEventType, listener: Function): void {
    const listeners = this.eventListeners.get(event) || [];
    const index = listeners.indexOf(listener);
    if (index > -1) {
      listeners.splice(index, 1);
    }
  }

  /**
   * Clear all cache entries
   */
  clearCache(): void {
    this.cache.clear();
    console.log('[MCP Client] Cache cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys())
    };
  }

  // Private helper methods

  private setStatus(status: ConnectionStatus): void {
    if (this.status !== status) {
      this.status = status;
      this.emitEvent('status-change', { status, timestamp: new Date() });
    }
  }

  private emitEvent(type: MCPClientEventType, data: any): void {
    const listeners = this.eventListeners.get(type) || [];
    const event: MCPClientEvent = {
      type,
      data,
      timestamp: new Date()
    };

    listeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('[MCP Client] Event listener error:', error);
      }
    });
  }

  private handleConnectionError(error: AxiosError): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`[MCP Client] Attempting reconnect ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);

      setTimeout(async () => {
        await this.connect();
      }, this.config.retryDelay! * this.reconnectAttempts);
    } else {
      this.setStatus('error');
      console.error('[MCP Client] Max reconnection attempts exceeded');
    }
  }

  private createMCPError(error: AxiosError, message: string): MCPError {
    return {
      message,
      code: error.response?.status || 500,
      details: error.response?.data || error.message
    };
  }

  // Cache methods

  private hasValidCache(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    const now = Date.now();
    if (now > entry.timestamp + entry.ttl) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  private getCache(key: string): any {
    const entry = this.cache.get(key);
    return entry?.data;
  }

  private setCache(key: string, data: any, ttl: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  // Mock responses for development

  private getMockToolResponse(name: string, args: any): any {
    console.log(`[MCP Client] Mock tool response for: ${name}`);

    switch (name) {
      case 'get_dashboard_data':
        return {
          kpis: [
            { name: 'Total Deals', value: 42, format: 'number', trend: 'up' },
            { name: 'Total Revenue', value: 125000, format: 'currency', trend: 'up' },
            { name: 'Win Rate', value: 67, format: 'percentage', trend: 'stable' }
          ],
          dealsOverview: {
            total: 42,
            won: 15,
            lost: 8,
            open: 19,
            totalValue: 125000,
            averageDealValue: 2976,
            winRate: 0.67
          },
          recentActivity: [
            {
              id: 'deal_123',
              type: 'deal_update',
              description: 'Deal "ACME Corp" moved to negotiation',
              timestamp: new Date().toISOString(),
              entityId: 123,
              entityType: 'deal'
            }
          ]
        };

      case 'predict_deal_outcome':
        return {
          dealId: args.dealId,
          probability: 0.75,
          confidence: 0.82,
          factors: [
            { factor: 'Deal Size', impact: 0.3, description: 'Large deal size increases close probability' },
            { factor: 'Stage Duration', impact: -0.1, description: 'Deal has been in stage longer than average' }
          ],
          recommendation: 'Schedule follow-up meeting within next 3 days',
          riskLevel: 'medium'
        };

      default:
        return { message: `Mock response for ${name}`, args, timestamp: new Date().toISOString() };
    }
  }

  private getMockResourceResponse(uri: string): any {
    console.log(`[MCP Client] Mock resource response for: ${uri}`);

    if (uri.startsWith('pipedrive://deals')) {
      return {
        deals: [
          { id: 1, title: 'ACME Corp Deal', value: 5000, status: 'open' },
          { id: 2, title: 'Beta Inc Deal', value: 3000, status: 'won' }
        ],
        cached: false,
        timestamp: new Date().toISOString()
      };
    }

    if (uri.startsWith('analytics://kpis')) {
      return {
        kpis: [
          { name: 'Monthly Revenue', value: 45000, change: 12.5, trend: 'up' },
          { name: 'Active Deals', value: 28, change: -2, trend: 'down' }
        ],
        cached: false,
        timestamp: new Date().toISOString()
      };
    }

    return {
      message: `Mock resource data for ${uri}`,
      timestamp: new Date().toISOString()
    };
  }

  private getMockPromptResponse(name: string, args: any): string {
    console.log(`[MCP Client] Mock prompt response for: ${name}`);

    return `Mock AI analysis for prompt "${name}" with args: ${JSON.stringify(args)}. This would be a detailed AI-generated response with insights and recommendations.`;
  }
}

// Default MCP client configuration
export const createMCPClient = (config: Partial<MCPClientConfig> = {}): MCPClient => {
  const defaultConfig: MCPClientConfig = {
    serverUrl: process.env.NODE_ENV === 'development'
      ? 'http://localhost:8001'
      : 'http://187.77.237.110:8001',
    timeout: 10000,
    retryAttempts: 3,
    retryDelay: 1000,
    enableMockMode: process.env.NODE_ENV === 'development',
    enableCache: true,
    cacheTTL: 300000 // 5 minutes
  };

  return new MCPClient({ ...defaultConfig, ...config });
};