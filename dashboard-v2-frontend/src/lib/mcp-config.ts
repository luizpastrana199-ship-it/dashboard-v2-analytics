/**
 * MCP Client Configuration for Dashboard V2
 * Central configuration management for MCP integration
 */
import type { MCPServiceConfig } from '../types/mcp-types';

// Environment-based configuration
const isDevelopment = process.env.NODE_ENV === 'development';
const isProduction = process.env.NODE_ENV === 'production';

// Server URLs based on environment
const DEVELOPMENT_SERVER_URL = 'http://localhost:8001';
const VPS_SERVER_URL = 'http://187.77.237.110:8001';

/**
 * Default MCP client configuration
 */
export const defaultMCPConfig: MCPServiceConfig = {
  // Server connection
  serverUrl: isDevelopment ? DEVELOPMENT_SERVER_URL : VPS_SERVER_URL,
  timeout: 15000, // 15 seconds
  retryAttempts: 3,
  retryDelay: 2000, // 2 seconds

  // Development settings
  enableMockMode: isDevelopment, // Enable mock responses in development

  // Connection management
  autoConnect: true,
  enableHeartbeat: true,
  heartbeatInterval: 45000, // 45 seconds
  maxConcurrentRequests: 10,

  // Caching strategy
  enableCache: true,
  cacheTTL: 5 * 60 * 1000, // 5 minutes default
};

/**
 * Performance-optimized configuration for high-traffic scenarios
 */
export const performanceMCPConfig: MCPServiceConfig = {
  ...defaultMCPConfig,
  timeout: 10000, // Shorter timeout
  retryAttempts: 2, // Fewer retries
  retryDelay: 1000, // Faster retry
  heartbeatInterval: 60000, // Less frequent heartbeat
  maxConcurrentRequests: 15, // Higher concurrency
  cacheTTL: 10 * 60 * 1000, // Longer cache (10 minutes)
};

/**
 * Development-friendly configuration with extensive logging
 */
export const developmentMCPConfig: MCPServiceConfig = {
  ...defaultMCPConfig,
  enableMockMode: true,
  timeout: 30000, // Longer timeout for debugging
  retryAttempts: 1, // Single attempt for faster feedback
  heartbeatInterval: 30000, // More frequent heartbeat
  cacheTTL: 2 * 60 * 1000, // Shorter cache (2 minutes)
};

/**
 * Production configuration with reliability focus
 */
export const productionMCPConfig: MCPServiceConfig = {
  ...defaultMCPConfig,
  enableMockMode: false,
  timeout: 20000, // Longer timeout for stability
  retryAttempts: 5, // More retries for reliability
  retryDelay: 3000, // Longer delay between retries
  heartbeatInterval: 60000, // Standard heartbeat
  maxConcurrentRequests: 8, // Conservative concurrency
  cacheTTL: 15 * 60 * 1000, // Longer cache (15 minutes)
};

/**
 * Real-time configuration for high-frequency updates
 */
export const realtimeMCPConfig: MCPServiceConfig = {
  ...defaultMCPConfig,
  timeout: 8000, // Very short timeout
  retryAttempts: 2, // Quick retry
  retryDelay: 500, // Very fast retry
  heartbeatInterval: 15000, // Frequent heartbeat
  maxConcurrentRequests: 20, // High concurrency
  cacheTTL: 30000, // Very short cache (30 seconds)
};

/**
 * Configuration presets for different use cases
 */
export const MCPConfigPresets = {
  default: defaultMCPConfig,
  performance: performanceMCPConfig,
  development: developmentMCPConfig,
  production: productionMCPConfig,
  realtime: realtimeMCPConfig,
} as const;

/**
 * Get MCP configuration based on environment and use case
 */
export function getMCPConfig(
  preset: keyof typeof MCPConfigPresets = 'default',
  overrides: Partial<MCPServiceConfig> = {}
): MCPServiceConfig {
  const baseConfig = MCPConfigPresets[preset];

  return {
    ...baseConfig,
    ...overrides,
  };
}

/**
 * Validate MCP configuration
 */
export function validateMCPConfig(config: MCPServiceConfig): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required fields
  if (!config.serverUrl) {
    errors.push('serverUrl is required');
  } else {
    try {
      new URL(config.serverUrl);
    } catch {
      errors.push('serverUrl must be a valid URL');
    }
  }

  // Timeout validation
  if (config.timeout && config.timeout < 1000) {
    warnings.push('timeout less than 1000ms may cause frequent failures');
  }
  if (config.timeout && config.timeout > 60000) {
    warnings.push('timeout greater than 60s may cause poor user experience');
  }

  // Retry validation
  if (config.retryAttempts && config.retryAttempts > 10) {
    warnings.push('retryAttempts greater than 10 may cause excessive delays');
  }
  if (config.retryDelay && config.retryDelay < 100) {
    warnings.push('retryDelay less than 100ms may overwhelm the server');
  }

  // Heartbeat validation
  if (config.heartbeatInterval && config.heartbeatInterval < 10000) {
    warnings.push('heartbeatInterval less than 10s may cause excessive traffic');
  }

  // Cache validation
  if (config.cacheTTL && config.cacheTTL < 10000) {
    warnings.push('cacheTTL less than 10s may reduce caching effectiveness');
  }

  // Concurrency validation
  if (config.maxConcurrentRequests && config.maxConcurrentRequests > 50) {
    warnings.push('maxConcurrentRequests greater than 50 may overwhelm the server');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Feature flags for MCP functionality
 */
export const MCPFeatureFlags = {
  // Core features
  enableToolCalls: true,
  enableResources: true,
  enablePrompts: true,

  // Advanced features
  enableBatchRequests: true,
  enableRealTimeUpdates: false, // WebSocket support not implemented yet
  enablePersistentCache: true,

  // Dashboard features
  enableDashboardData: true,
  enablePredictions: true,
  enableRecommendations: true,
  enableAnalytics: true,

  // Development features
  enableMockResponses: isDevelopment,
  enableDebugLogging: isDevelopment,
  enablePerformanceMetrics: true,

  // UI features
  enableConnectionStatus: true,
  enableCacheManagement: true,
  enableErrorBoundary: true,
} as const;

/**
 * MCP endpoint configuration
 */
export const MCPEndpoints = {
  // Health check
  health: '/health',

  // Core MCP endpoints
  tools: {
    list: '/tools/list',
    call: '/tools/call',
  },
  resources: {
    list: '/resources/list',
    read: '/resources/read',
  },
  prompts: {
    list: '/prompts/list',
    invoke: '/prompts/invoke',
  },

  // Custom endpoints (if needed)
  status: '/status',
  metrics: '/metrics',
  cache: '/cache',
} as const;

/**
 * Cache configuration for different data types
 */
export const MCPCacheConfig = {
  // Dashboard data - frequent updates
  dashboardData: {
    ttl: 2 * 60 * 1000, // 2 minutes
    maxSize: 50,
  },

  // KPIs - moderate updates
  kpis: {
    ttl: 5 * 60 * 1000, // 5 minutes
    maxSize: 100,
  },

  // Predictions - infrequent updates
  predictions: {
    ttl: 30 * 60 * 1000, // 30 minutes
    maxSize: 200,
  },

  // Recommendations - occasional updates
  recommendations: {
    ttl: 15 * 60 * 1000, // 15 minutes
    maxSize: 100,
  },

  // Static resources - rare updates
  staticResources: {
    ttl: 60 * 60 * 1000, // 1 hour
    maxSize: 50,
  },

  // AI prompts - caching analysis results
  prompts: {
    ttl: 10 * 60 * 1000, // 10 minutes
    maxSize: 100,
  },
} as const;

/**
 * Error handling configuration
 */
export const MCPErrorConfig = {
  // Retry configuration for different error types
  retryableErrors: [
    'NETWORK_ERROR',
    'TIMEOUT',
    'SERVER_ERROR',
    'RATE_LIMITED',
  ],

  // Non-retryable errors
  nonRetryableErrors: [
    'INVALID_REQUEST',
    'UNAUTHORIZED',
    'FORBIDDEN',
    'NOT_FOUND',
    'VALIDATION_ERROR',
  ],

  // Error severity levels
  errorSeverity: {
    connection: 'high',
    timeout: 'medium',
    validation: 'low',
    server: 'high',
    client: 'medium',
  },
} as const;

/**
 * Development utilities
 */
export const MCPDevUtils = {
  // Mock response delay (for realistic testing)
  mockDelay: {
    min: 100,
    max: 1000,
  },

  // Debug categories
  debugCategories: [
    'connection',
    'requests',
    'responses',
    'cache',
    'errors',
    'performance',
  ],

  // Performance thresholds
  performanceThresholds: {
    responseTime: {
      good: 500,
      acceptable: 2000,
      poor: 5000,
    },
    successRate: {
      good: 99,
      acceptable: 95,
      poor: 90,
    },
    cacheHitRate: {
      good: 80,
      acceptable: 60,
      poor: 40,
    },
  },
} as const;

/**
 * Export commonly used configurations
 */
export {
  defaultMCPConfig as DEFAULT_MCP_CONFIG,
  performanceMCPConfig as PERFORMANCE_MCP_CONFIG,
  developmentMCPConfig as DEVELOPMENT_MCP_CONFIG,
  productionMCPConfig as PRODUCTION_MCP_CONFIG,
  realtimeMCPConfig as REALTIME_MCP_CONFIG,
};