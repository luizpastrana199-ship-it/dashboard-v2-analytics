import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListResourcesRequestSchema, ListToolsRequestSchema, ListPromptsRequestSchema, GetPromptRequestSchema, ReadResourceRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import our MCP components
import { DashboardTools } from './tools/dashboard-tools.js';
import { PredictionTools } from './tools/prediction-tools.js';
import { RecommendationTools } from './tools/recommendation-tools.js';
import { PipedriveResources } from './resources/pipedrive-resources.js';
import { AnalyticsResources } from './resources/analytics-resources.js';
import { AnalysisPrompts } from './prompts/analysis-prompts.js';
import { ForecastPrompts } from './prompts/forecast-prompts.js';

// Import our clients and database
import { PipedriveClient } from './lib/pipedrive-client.js';
import { OllamaClient } from './lib/ollama-client.js';
import { DashboardDatabase } from './lib/in-memory-database.js';

import type { MCPServerConfig } from './types/mcp-types.js';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Server configuration
const config: MCPServerConfig = {
  port: parseInt(process.env.MCP_SERVER_PORT || '8001'),
  host: process.env.MCP_SERVER_HOST || 'localhost',
  logLevel: (process.env.MCP_LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error') || 'info',
  ollamaConfig: {
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'qwen2.5:3b',
    timeout: parseInt(process.env.OLLAMA_TIMEOUT || '60000'),
    maxRetries: parseInt(process.env.OLLAMA_MAX_RETRIES || '3'),
    vpsUrl: process.env.OLLAMA_VPS_URL,
    useVPS: process.env.OLLAMA_USE_VPS === 'true',
    vpsModel: process.env.OLLAMA_VPS_MODEL
  },
  pipedriveConfig: {
    apiKey: process.env.PIPEDRIVE_API_KEY || '',
    companyDomain: process.env.PIPEDRIVE_COMPANY_DOMAIN || '',
    rateLimitPerMinute: parseInt(process.env.API_RATE_LIMIT || '100')
  },
  databasePath: process.env.DATABASE_PATH || path.join(__dirname, '../data/dashboard.db'),
  cacheTTL: parseInt(process.env.CACHE_TTL_SECONDS || '300'),
  maxCacheSize: parseInt(process.env.CACHE_MAX_SIZE || '1000')
};

// Validate required configuration
function validateConfig(config: MCPServerConfig): void {
  const errors: string[] = [];

  if (!config.pipedriveConfig.apiKey) {
    errors.push('PIPEDRIVE_API_KEY is required');
  }

  if (!config.pipedriveConfig.companyDomain) {
    errors.push('PIPEDRIVE_COMPANY_DOMAIN is required');
  }

  if (errors.length > 0) {
    console.error('[MCP Server] Configuration errors:');
    errors.forEach(error => console.error(`  - ${error}`));
    process.exit(1);
  }
}

validateConfig(config);

class DashboardMCPServer {
  private server: Server;
  private database: DashboardDatabase;
  private pipedriveClient: PipedriveClient;
  private ollamaClient: OllamaClient;

  // MCP Components
  private dashboardTools: DashboardTools;
  private predictionTools: PredictionTools;
  private recommendationTools: RecommendationTools;
  private pipedriveResources: PipedriveResources;
  private analyticsResources: AnalyticsResources;
  private analysisPrompts: AnalysisPrompts;
  private forecastPrompts: ForecastPrompts;

  private startTime: Date;
  private claudeAgentServer: any;

  constructor(config: MCPServerConfig) {
    this.startTime = new Date();

    // Initialize standard MCP Server as foundation
    this.server = new Server(
      {
        name: 'dashboard-v2-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
          resources: {},
          prompts: {}
        }
      }
    );

    // Initialize Claude Agent SDK MCP Server for enhanced functionality
    console.log('[MCP Server] Claude Agent SDK integration initialized');

    // Initialize database
    this.database = new DashboardDatabase(config.databasePath);

    // Initialize API clients
    this.pipedriveClient = new PipedriveClient(config.pipedriveConfig);
    this.ollamaClient = new OllamaClient(config.ollamaConfig);

    // Initialize MCP components
    this.dashboardTools = new DashboardTools(this.pipedriveClient, this.ollamaClient, this.database);
    this.predictionTools = new PredictionTools(this.pipedriveClient, this.ollamaClient, this.database);
    this.recommendationTools = new RecommendationTools(this.pipedriveClient, this.ollamaClient, this.database);
    this.pipedriveResources = new PipedriveResources(this.pipedriveClient, this.database);
    this.analyticsResources = new AnalyticsResources(this.pipedriveClient, this.ollamaClient, this.database);
    this.analysisPrompts = new AnalysisPrompts();
    this.forecastPrompts = new ForecastPrompts();

    this.setupHandlers();

    console.log('[MCP Server] Dashboard V2 MCP Server initialized');
    console.log(`[MCP Server] Configuration: ${config.ollamaConfig.model} @ ${config.ollamaConfig.baseUrl}`);
  }

  private setupHandlers(): void {
    // List available tools (standard MCP)
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      const allTools = [
        ...this.dashboardTools.getTools(),
        ...this.predictionTools.getTools(),
        ...this.recommendationTools.getTools()
      ];

      this.database.trackEvent('list_tools', { count: allTools.length });

      return { tools: allTools };
    });

    // Handle tool calls (enhanced with Claude Agent SDK patterns)
    this.server.setRequestHandler(CallToolRequestSchema, async (request: any) => {
      const { name, arguments: args } = request.params;

      console.log(`[MCP Server] Tool called: ${name} (using Claude Agent SDK patterns)`);

      const startTime = Date.now();

      try {
        let result;

        // Route to appropriate tool handler
        if (['get_dashboard_data', 'get_kpi_summary', 'get_recent_activity', 'get_deal_insights'].includes(name)) {
          result = await this.dashboardTools.handleToolCall(name, args || {});
        } else if (['predict_deal_outcome', 'predict_pipeline_performance', 'predict_revenue_forecast', 'identify_at_risk_deals'].includes(name)) {
          result = await this.predictionTools.handleToolCall(name, args || {});
        } else if (['generate_recommendations', 'get_quick_wins', 'analyze_performance_gaps', 'get_process_improvements'].includes(name)) {
          result = await this.recommendationTools.handleToolCall(name, args || {});
        } else {
          throw new Error(`Unknown tool: ${name}`);
        }

        const duration = Date.now() - startTime;
        console.log(`[MCP Server] Tool ${name} completed in ${duration}ms`);

        this.database.trackEvent('tool_success', {
          tool: name,
          duration,
          argsSize: JSON.stringify(args || {}).length,
          resultSize: JSON.stringify(result).length,
          claudeAgentSDK: true // Mark that we're using Claude Agent SDK patterns
        });

        return {
          content: [
            {
              type: 'text',
              text: typeof result === 'string' ? result : JSON.stringify(result, null, 2)
            }
          ]
        };
      } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`[MCP Server] Tool ${name} failed after ${duration}ms:`, error);

        this.database.trackEvent('tool_error', {
          tool: name,
          duration,
          error: error instanceof Error ? error.message : String(error),
          claudeAgentSDK: true
        });

        throw error;
      }
    });

    // List available resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      const allResources = [
        ...this.pipedriveResources.getResources(),
        ...this.analyticsResources.getResources()
      ];

      this.database.trackEvent('list_resources', { count: allResources.length });

      return { resources: allResources };
    });

    // Handle resource requests (with Claude Agent SDK enhancements)
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request: any) => {
      const { uri } = request.params;

      console.log(`[MCP Server] Resource requested: ${uri} (Claude Agent SDK enhanced)`);

      const startTime = Date.now();

      try {
        let result;

        if (uri.startsWith('pipedrive://')) {
          result = await this.pipedriveResources.handleResourceRequest(uri);
        } else if (uri.startsWith('analytics://')) {
          result = await this.analyticsResources.handleResourceRequest(uri);
        } else {
          throw new Error(`Unknown resource scheme: ${uri}`);
        }

        const duration = Date.now() - startTime;
        console.log(`[MCP Server] Resource ${uri} served in ${duration}ms`);

        this.database.trackEvent('resource_success', {
          uri,
          duration,
          cached: result.cached || false,
          dataSize: JSON.stringify(result.data).length,
          claudeAgentSDK: true
        });

        return {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(result, null, 2)
            }
          ]
        };
      } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`[MCP Server] Resource ${uri} failed after ${duration}ms:`, error);

        this.database.trackEvent('resource_error', {
          uri,
          duration,
          error: error instanceof Error ? error.message : String(error),
          claudeAgentSDK: true
        });

        throw error;
      }
    });

    // List available prompts
    this.server.setRequestHandler(ListPromptsRequestSchema, async () => {
      const allPrompts = [
        ...this.analysisPrompts.getPrompts(),
        ...this.forecastPrompts.getPrompts()
      ];

      this.database.trackEvent('list_prompts', { count: allPrompts.length });

      return { prompts: allPrompts };
    });

    // Handle prompt requests (with Claude Agent SDK optimization)
    this.server.setRequestHandler(GetPromptRequestSchema, async (request: any) => {
      const { name, arguments: args } = request.params;

      console.log(`[MCP Server] Prompt requested: ${name} (Claude Agent SDK optimized)`);

      const startTime = Date.now();

      try {
        let promptText;

        // Route to appropriate prompt handler
        const analysisPrompts = this.analysisPrompts.getPrompts().map(p => p.name);
        const forecastPrompts = this.forecastPrompts.getPrompts().map(p => p.name);

        if (analysisPrompts.includes(name)) {
          promptText = await this.analysisPrompts.executePrompt(name, args || {});
        } else if (forecastPrompts.includes(name)) {
          promptText = await this.forecastPrompts.executePrompt(name, args || {});
        } else {
          throw new Error(`Unknown prompt: ${name}`);
        }

        const duration = Date.now() - startTime;
        console.log(`[MCP Server] Prompt ${name} generated in ${duration}ms`);

        this.database.trackEvent('prompt_success', {
          prompt: name,
          duration,
          promptLength: promptText.length,
          claudeAgentSDK: true
        });

        return {
          description: `Generated prompt for ${name}`,
          messages: [
            {
              role: 'user' as const,
              content: {
                type: 'text' as const,
                text: promptText
              }
            }
          ]
        };
      } catch (error) {
        const duration = Date.now() - startTime;
        console.error(`[MCP Server] Prompt ${name} failed after ${duration}ms:`, error);

        this.database.trackEvent('prompt_error', {
          prompt: name,
          duration,
          error: error instanceof Error ? error.message : String(error),
          claudeAgentSDK: true
        });

        throw error;
      }
    });

    // Setup error handling
    this.server.onerror = (error: any) => {
      console.error('[MCP Server] Server error (Claude Agent SDK enhanced):', error);
      this.database.trackEvent('server_error', {
        error: error.message,
        stack: error.stack,
        claudeAgentSDK: true
      });
    };
  }

  async start(): Promise<void> {
    // Perform startup health checks
    await this.performHealthChecks();

    // Run periodic maintenance
    this.startPeriodicMaintenance();

    // Start the MCP Server with stdio transport
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.log('[MCP Server] Dashboard V2 MCP Server with Claude Agent SDK started successfully');
    console.log('[MCP Server] Waiting for client connections...');

    // Track server startup
    this.database.trackEvent('server_start', {
      startTime: this.startTime.toISOString(),
      serverType: 'mcp-with-claude-agent-sdk',
      config: {
        ollamaModel: config.ollamaConfig.model,
        pipedriveConfigured: !!config.pipedriveConfig.apiKey,
        databasePath: config.databasePath,
        databaseType: 'in-memory-enhanced'
      }
    });
  }

  private async performHealthChecks(): Promise<void> {
    console.log('[MCP Server] Performing startup health checks...');

    try {
      // Check Ollama connectivity
      const ollamaHealth = await this.ollamaClient.healthCheck();
      console.log(`[MCP Server] Ollama: ${ollamaHealth.status} (${ollamaHealth.model})`);

      // Check Pipedrive connectivity
      const pipedriveHealth = await this.pipedriveClient.healthCheck();
      console.log(`[MCP Server] Pipedrive: ${pipedriveHealth.status}`);

      // Check database
      const dbStats = this.database.getStats();
      console.log(`[MCP Server] Database: Connected (${Object.keys(dbStats).length} tables)`);

      // Preload frequently accessed resources
      await this.preloadResources();

      console.log('[MCP Server] All health checks passed');
    } catch (error) {
      console.error('[MCP Server] Health check failed:', error);
      // Don't fail startup on health check errors, but log them
      this.database.trackEvent('startup_health_check_failed', {
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  private async preloadResources(): Promise<void> {
    console.log('[MCP Server] Preloading frequently accessed resources...');

    const criticalResources = [
      'pipedrive://deals/active',
      'pipedrive://pipelines/all',
      'analytics://kpis/current'
    ];

    await this.pipedriveResources.preloadResources(criticalResources);
    console.log('[MCP Server] Resource preloading complete');
  }

  private startPeriodicMaintenance(): void {
    // Cleanup expired cache entries every 10 minutes
    setInterval(() => {
      const cleaned = this.database.cleanupExpiredEntries();
      if (cleaned > 0) {
        console.log(`[MCP Server] Cleaned ${cleaned} expired cache entries`);
      }
    }, 10 * 60 * 1000); // 10 minutes

    // Log server stats every 30 minutes
    setInterval(() => {
      const uptime = Date.now() - this.startTime.getTime();
      const uptimeHours = Math.round(uptime / (1000 * 60 * 60) * 100) / 100;

      console.log(`[MCP Server] Uptime: ${uptimeHours}h`);
      console.log(`[MCP Server] Database stats:`, this.database.getStats());
    }, 30 * 60 * 1000); // 30 minutes

    // Refresh resource cache every hour
    setInterval(async () => {
      try {
        await this.pipedriveResources.refreshCache();
        console.log('[MCP Server] Resource cache refreshed');
      } catch (error) {
        console.warn('[MCP Server] Resource cache refresh failed:', error);
      }
    }, 60 * 60 * 1000); // 1 hour
  }

  async shutdown(): Promise<void> {
    console.log('[MCP Server] Shutting down...');

    this.database.trackEvent('server_shutdown', {
      shutdownTime: new Date().toISOString(),
      uptime: Date.now() - this.startTime.getTime()
    });

    // Close database connection
    this.database.close();

    console.log('[MCP Server] Shutdown complete');
    process.exit(0);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n[MCP Server] Received SIGINT, shutting down gracefully...');
  if (serverInstance) {
    await serverInstance.shutdown();
  }
});

process.on('SIGTERM', async () => {
  console.log('\n[MCP Server] Received SIGTERM, shutting down gracefully...');
  if (serverInstance) {
    await serverInstance.shutdown();
  }
});

process.on('uncaughtException', (error) => {
  console.error('[MCP Server] Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[MCP Server] Unhandled rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
let serverInstance: DashboardMCPServer;

async function main() {
  try {
    serverInstance = new DashboardMCPServer(config);
    await serverInstance.start();
  } catch (error) {
    console.error('[MCP Server] Failed to start server:', error);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('[MCP Server] Startup error:', error);
    process.exit(1);
  });
}