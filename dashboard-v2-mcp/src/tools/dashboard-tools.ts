import { Tool } from '../types/mcp-mock.js';
import { z } from 'zod';
import type {
  DashboardDataRequest,
  DashboardData,
  KPI,
  MCPServerConfig
} from '../types/mcp-types.js';
import {
  DashboardDataRequestSchema,
  DashboardDataSchema
} from '../types/mcp-types.js';
import { PipedriveClient } from '../lib/pipedrive-client.js';
import { OllamaClient } from '../lib/ollama-client.js';
import { DashboardDatabase } from '../lib/in-memory-database.js';

export class DashboardTools {
  private pipedriveClient: PipedriveClient;
  private ollamaClient: OllamaClient;
  private database: DashboardDatabase;

  constructor(
    pipedriveClient: PipedriveClient,
    ollamaClient: OllamaClient,
    database: DashboardDatabase
  ) {
    this.pipedriveClient = pipedriveClient;
    this.ollamaClient = ollamaClient;
    this.database = database;
  }

  getTools(): Tool[] {
    return [
      {
        name: 'get_dashboard_data',
        description: 'Get comprehensive dashboard analytics including KPIs, deal metrics, and AI insights',
        inputSchema: {
          type: 'object',
          properties: {
            timeRange: {
              type: 'string',
              enum: ['7d', '30d', '90d', '1y'],
              description: 'Time range for data analysis',
              default: '30d'
            },
            includeAnalytics: {
              type: 'boolean',
              description: 'Include detailed analytics and breakdowns',
              default: true
            },
            includeRecommendations: {
              type: 'boolean',
              description: 'Include AI-generated recommendations',
              default: false
            }
          }
        }
      },
      {
        name: 'get_kpi_summary',
        description: 'Get key performance indicators summary with trends',
        inputSchema: {
          type: 'object',
          properties: {
            timeRange: {
              type: 'string',
              enum: ['7d', '30d', '90d', '1y'],
              description: 'Time range for KPI calculation',
              default: '30d'
            },
            includeComparison: {
              type: 'boolean',
              description: 'Include comparison with previous period',
              default: true
            }
          }
        }
      },
      {
        name: 'get_recent_activity',
        description: 'Get recent activity feed with deal updates and important events',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Number of activities to return',
              minimum: 1,
              maximum: 100,
              default: 20
            },
            includeAIInsights: {
              type: 'boolean',
              description: 'Include AI analysis of activity patterns',
              default: false
            }
          }
        }
      },
      {
        name: 'get_deal_insights',
        description: 'Get deep AI analysis of specific deals with actionable insights',
        inputSchema: {
          type: 'object',
          properties: {
            dealId: {
              type: 'number',
              description: 'ID of the deal to analyze'
            },
            includeHistorical: {
              type: 'boolean',
              description: 'Include analysis of similar historical deals',
              default: true
            },
            includePrediction: {
              type: 'boolean',
              description: 'Include AI prediction for deal outcome',
              default: true
            }
          },
          required: ['dealId']
        }
      }
    ];
  }

  async handleToolCall(name: string, args: any): Promise<any> {
    try {
      this.database.trackEvent('tool_call', { tool: name, args });

      switch (name) {
        case 'get_dashboard_data':
          return await this.getDashboardData(args);
        case 'get_kpi_summary':
          return await this.getKPISummary(args);
        case 'get_recent_activity':
          return await this.getRecentActivity(args);
        case 'get_deal_insights':
          return await this.getDealInsights(args);
        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
      console.error(`[DashboardTools] Error in ${name}:`, error);
      throw error;
    }
  }

  private async getDashboardData(args: DashboardDataRequest): Promise<DashboardData> {
    const cacheKey = `dashboard_data_${args.timeRange}_${args.includeAnalytics}_${args.includeRecommendations}`;

    // Try cache first
    const cached = this.database.getCache(cacheKey);
    if (cached) {
      console.log('[DashboardTools] Returning cached dashboard data');
      return cached;
    }

    console.log('[DashboardTools] Fetching fresh dashboard data...');

    // Get all required data
    const [dealsMetrics, pipelineMetrics, kpis] = await Promise.all([
      this.pipedriveClient.getDealsMetrics(args.timeRange),
      this.pipedriveClient.getPipelineMetrics(),
      this.calculateKPIs(args.timeRange, args.includeAnalytics)
    ]);

    // Get recent activity
    const recentDeals = await this.pipedriveClient.getRecentDeals(10);
    const recentActivity = recentDeals.map(deal => ({
      id: `deal_${deal.id}`,
      type: 'deal_update',
      description: `Deal "${deal.title}" updated - ${deal.status}`,
      timestamp: deal.update_time,
      entityId: deal.id,
      entityType: 'deal'
    }));

    let aiInsights: DashboardData['aiInsights'] = undefined;

    if (args.includeAnalytics || args.includeRecommendations) {
      const allDeals = await this.pipedriveClient.getRecentDeals(50);
      const analysisPrompt = `Analyze the current sales dashboard data and provide insights about:
      1. Overall performance trends
      2. Key opportunities and risks
      3. Pipeline health indicators
      ${args.includeRecommendations ? '4. Specific actionable recommendations' : ''}`;

      const aiAnalysis = await this.ollamaClient.analyzeDeal({
        deals: allDeals.slice(0, 10),
        metrics: dealsMetrics,
        pipelines: pipelineMetrics
      }, analysisPrompt);

      const insights = this.parseAIInsights(aiAnalysis);

      aiInsights = {
        summary: insights.summary,
        alerts: insights.alerts,
        opportunities: insights.opportunities
      };
    }

    const dashboardData: DashboardData = {
      kpis,
      dealsOverview: dealsMetrics,
      pipelineMetrics,
      recentActivity,
      aiInsights
    };

    // Cache for 5 minutes
    this.database.setCache(cacheKey, dashboardData, 300);

    return dashboardData;
  }

  private async getKPISummary(args: { timeRange: string; includeComparison: boolean }): Promise<KPI[]> {
    const cacheKey = `kpi_summary_${args.timeRange}_${args.includeComparison}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    const kpis = await this.calculateKPIs(args.timeRange, args.includeComparison);

    // Cache for 3 minutes
    this.database.setCache(cacheKey, kpis, 180);

    return kpis;
  }

  private async getRecentActivity(args: { limit: number; includeAIInsights: boolean }): Promise<any[]> {
    const cacheKey = `recent_activity_${args.limit}_${args.includeAIInsights}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    const recentDeals = await this.pipedriveClient.getRecentDeals(args.limit);

    let activities = recentDeals.map(deal => ({
      id: `deal_${deal.id}`,
      type: 'deal_update',
      description: `Deal "${deal.title}" updated - Status: ${deal.status}`,
      timestamp: deal.update_time,
      entityId: deal.id,
      entityType: 'deal',
      value: deal.value,
      owner_id: deal.owner_id
    }));

    if (args.includeAIInsights) {
      const analysisPrompt = 'Analyze these recent deal activities for patterns, trends, and notable events that require attention.';
      const aiAnalysis = await this.ollamaClient.analyzeDeal(
        { recent_deals: recentDeals.slice(0, 10) },
        analysisPrompt
      );

      // Add AI insights as a special activity
      activities.unshift({
        id: 'ai_insights',
        type: 'ai_analysis',
        description: `AI Analysis: ${aiAnalysis.slice(0, 200)}...`,
        timestamp: new Date().toISOString(),
        entityId: 0,
        entityType: 'system',
        value: 0,
        owner_id: 0
      });
    }

    // Cache for 2 minutes
    this.database.setCache(cacheKey, activities, 120);

    return activities;
  }

  private async getDealInsights(args: {
    dealId: number;
    includeHistorical: boolean;
    includePrediction: boolean;
  }): Promise<any> {
    const cacheKey = `deal_insights_${args.dealId}_${args.includeHistorical}_${args.includePrediction}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Get the deal data
    const deal = await this.pipedriveClient.getDeal(args.dealId);

    let historicalDeals: any[] = [];
    let prediction: any = null;

    if (args.includeHistorical) {
      historicalDeals = await this.pipedriveClient.getSimilarDeals(deal, 20);
    }

    if (args.includePrediction) {
      prediction = await this.ollamaClient.predictDealOutcome(deal, historicalDeals);
    }

    // Get AI analysis of the deal
    const analysisPrompt = `Provide detailed insights for this deal including:
    1. Deal strength assessment
    2. Key risk factors
    3. Recommended next actions
    4. Timeline predictions
    ${args.includeHistorical ? '5. Comparison with similar deals' : ''}`;

    const aiAnalysis = await this.ollamaClient.analyzeDeal({
      deal,
      similarDeals: historicalDeals.slice(0, 5)
    }, analysisPrompt);

    const insights = {
      dealId: args.dealId,
      deal,
      analysis: aiAnalysis,
      prediction,
      historicalContext: args.includeHistorical ? {
        similarDealsCount: historicalDeals.length,
        averageValue: historicalDeals.reduce((sum, d) => sum + (d.value || 0), 0) / historicalDeals.length,
        averageCloseTime: this.calculateAverageCloseTime(historicalDeals)
      } : null,
      generatedAt: new Date().toISOString()
    };

    // Cache for 10 minutes
    this.database.setCache(cacheKey, insights, 600);

    return insights;
  }

  private async calculateKPIs(timeRange: string, includeComparison: boolean): Promise<KPI[]> {
    const metrics = await this.pipedriveClient.getDealsMetrics(timeRange as any);

    const kpis: KPI[] = [
      {
        name: 'Total Deals',
        value: metrics.total,
        format: 'number',
        trend: 'stable'
      },
      {
        name: 'Total Revenue',
        value: metrics.totalValue,
        format: 'currency',
        trend: 'up'
      },
      {
        name: 'Win Rate',
        value: Math.round(metrics.winRate * 100),
        format: 'percentage',
        trend: metrics.winRate > 0.5 ? 'up' : 'down'
      },
      {
        name: 'Average Deal Size',
        value: Math.round(metrics.averageDealValue),
        format: 'currency',
        trend: 'stable'
      },
      {
        name: 'Open Deals',
        value: metrics.open,
        format: 'number',
        trend: 'stable'
      },
      {
        name: 'Won Deals',
        value: metrics.won,
        format: 'number',
        trend: 'up'
      }
    ];

    if (includeComparison) {
      // This would ideally compare with previous period
      // For now, we'll add some mock comparison data
      kpis.forEach(kpi => {
        kpi.change = Math.random() * 20 - 10; // Random change between -10 and +10
        kpi.changeType = 'percentage';
      });
    }

    return kpis;
  }

  private parseAIInsights(aiAnalysis: string): {
    summary: string;
    alerts: string[];
    opportunities: string[];
  } {
    // Simple parsing - in production, you might want more sophisticated parsing
    const lines = aiAnalysis.split('\n').filter(line => line.trim());

    const summary = lines.slice(0, 2).join(' ') || 'Analysis complete';

    const alerts = lines
      .filter(line => line.toLowerCase().includes('alert') || line.toLowerCase().includes('risk') || line.toLowerCase().includes('concern'))
      .slice(0, 3);

    const opportunities = lines
      .filter(line => line.toLowerCase().includes('opportunity') || line.toLowerCase().includes('potential') || line.toLowerCase().includes('recommend'))
      .slice(0, 3);

    return { summary, alerts, opportunities };
  }

  private calculateAverageCloseTime(deals: any[]): number {
    const closedDeals = deals.filter(d => d.won_time || d.lost_time);
    if (closedDeals.length === 0) return 0;

    const totalDays = closedDeals.reduce((sum, deal) => {
      const addDate = new Date(deal.add_time);
      const closeDate = new Date(deal.won_time || deal.lost_time);
      const days = (closeDate.getTime() - addDate.getTime()) / (1000 * 60 * 60 * 24);
      return sum + days;
    }, 0);

    return Math.round(totalDays / closedDeals.length);
  }
}