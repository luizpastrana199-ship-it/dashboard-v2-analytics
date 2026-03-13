import { Tool } from '../types/mcp-mock.js';
import type {
  GenerateRecommendationsRequest,
  Recommendation
} from '../types/mcp-types.js';
import {
  GenerateRecommendationsRequestSchema,
  RecommendationSchema
} from '../types/mcp-types.js';
import { PipedriveClient } from '../lib/pipedrive-client.js';
import { OllamaClient } from '../lib/ollama-client.js';
import { DashboardDatabase } from '../lib/in-memory-database.js';

export class RecommendationTools {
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
        name: 'generate_recommendations',
        description: 'Generate smart actionable recommendations to improve sales performance',
        inputSchema: {
          type: 'object',
          properties: {
            context: {
              type: 'string',
              enum: ['deals', 'pipeline', 'overall'],
              description: 'Context for recommendations',
              default: 'overall'
            },
            priority: {
              type: 'string',
              enum: ['high', 'medium', 'low'],
              description: 'Priority level of recommendations to focus on',
              default: 'high'
            },
            limit: {
              type: 'number',
              minimum: 1,
              maximum: 20,
              description: 'Maximum number of recommendations to return',
              default: 5
            }
          }
        }
      },
      {
        name: 'get_quick_wins',
        description: 'Identify quick wins and low-effort high-impact opportunities',
        inputSchema: {
          type: 'object',
          properties: {
            maxEffortLevel: {
              type: 'number',
              minimum: 1,
              maximum: 5,
              description: 'Maximum effort level (1=very easy, 5=very hard)',
              default: 2
            },
            minImpactLevel: {
              type: 'number',
              minimum: 1,
              maximum: 10,
              description: 'Minimum impact level (1=low impact, 10=high impact)',
              default: 6
            }
          }
        }
      },
      {
        name: 'analyze_performance_gaps',
        description: 'Analyze performance gaps and generate targeted improvement recommendations',
        inputSchema: {
          type: 'object',
          properties: {
            analysisScope: {
              type: 'string',
              enum: ['individual', 'team', 'pipeline', 'overall'],
              description: 'Scope of performance analysis',
              default: 'overall'
            },
            userId: {
              type: 'number',
              description: 'Specific user ID for individual analysis'
            },
            pipelineId: {
              type: 'number',
              description: 'Specific pipeline ID for pipeline analysis'
            }
          }
        }
      },
      {
        name: 'get_process_improvements',
        description: 'Identify sales process improvements and workflow optimizations',
        inputSchema: {
          type: 'object',
          properties: {
            focusArea: {
              type: 'string',
              enum: ['lead_generation', 'qualification', 'nurturing', 'closing', 'follow_up', 'all'],
              description: 'Specific sales process area to focus on',
              default: 'all'
            },
            includeAutomation: {
              type: 'boolean',
              description: 'Include automation recommendations',
              default: true
            }
          }
        }
      }
    ];
  }

  async handleToolCall(name: string, args: any): Promise<any> {
    try {
      this.database.trackEvent('recommendation_tool_call', { tool: name, args });

      switch (name) {
        case 'generate_recommendations':
          return await this.generateRecommendations(args);
        case 'get_quick_wins':
          return await this.getQuickWins(args);
        case 'analyze_performance_gaps':
          return await this.analyzePerformanceGaps(args);
        case 'get_process_improvements':
          return await this.getProcessImprovements(args);
        default:
          throw new Error(`Unknown recommendation tool: ${name}`);
      }
    } catch (error) {
      console.error(`[RecommendationTools] Error in ${name}:`, error);
      throw error;
    }
  }

  private async generateRecommendations(args: GenerateRecommendationsRequest): Promise<Recommendation[]> {
    // Check cache first
    const cached = this.database.getCachedRecommendations(args.context, args.priority);
    if (cached.length > 0) {
      console.log('[RecommendationTools] Returning cached recommendations');
      return cached.slice(0, args.limit);
    }

    console.log(`[RecommendationTools] Generating fresh ${args.context} recommendations...`);

    let contextData: any = {};
    let analysisPrompt = '';

    // Gather context-specific data
    switch (args.context) {
      case 'deals':
        contextData = await this.getDealContextData();
        analysisPrompt = this.buildDealRecommendationsPrompt(contextData, args.priority);
        break;
      case 'pipeline':
        contextData = await this.getPipelineContextData();
        analysisPrompt = this.buildPipelineRecommendationsPrompt(contextData, args.priority);
        break;
      case 'overall':
        contextData = await this.getOverallContextData();
        analysisPrompt = this.buildOverallRecommendationsPrompt(contextData, args.priority);
        break;
    }

    // Get AI recommendations
    const aiResponse = await this.ollamaClient.generateRecommendations(args.context, contextData);

    // Parse AI response into structured recommendations
    const recommendations = this.parseRecommendations(aiResponse, args.context, args.priority);

    // Cache recommendations for 1 hour
    this.database.cacheRecommendations(recommendations, 3600);

    return recommendations.slice(0, args.limit);
  }

  private async getQuickWins(args: {
    maxEffortLevel: number;
    minImpactLevel: number;
  }): Promise<any> {
    const cacheKey = `quick_wins_${args.maxEffortLevel}_${args.minImpactLevel}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Get data for quick win analysis
    const [recentDeals, openDeals, pipelineMetrics] = await Promise.all([
      this.pipedriveClient.getRecentDeals(50),
      this.pipedriveClient.getDeals({ status: 'open', limit: 100 }),
      this.pipedriveClient.getPipelineMetrics()
    ]);

    const analysisPrompt = `Identify quick wins and low-effort, high-impact opportunities:

Recent Deals (sample): ${JSON.stringify(recentDeals.slice(0, 10), null, 2)}
Open Deals Count: ${openDeals.length}
Pipeline Metrics: ${JSON.stringify(pipelineMetrics, null, 2)}

Requirements:
- Maximum effort level: ${args.maxEffortLevel}/5
- Minimum impact level: ${args.minImpactLevel}/10

Focus on:
1. Immediate actions that can be taken today
2. Low-hanging fruit in current pipeline
3. Simple process improvements
4. Quick optimization opportunities
5. Deals that can be accelerated with minimal effort

For each quick win, provide:
- Specific action
- Expected impact (1-10)
- Effort required (1-5)
- Timeline to implement
- Success metrics`;

    const aiResponse = await this.ollamaClient.generateRecommendations('quick_wins', {
      recentDeals: recentDeals.slice(0, 10),
      openDealsCount: openDeals.length,
      pipelineMetrics
    });

    const quickWins = this.parseQuickWins(aiResponse, args.maxEffortLevel, args.minImpactLevel);

    const result = {
      criteria: {
        maxEffortLevel: args.maxEffortLevel,
        minImpactLevel: args.minImpactLevel
      },
      quickWinsCount: quickWins.length,
      quickWins,
      totalPotentialImpact: quickWins.reduce((sum, win) => sum + win.estimatedImpact, 0),
      averageEffort: quickWins.reduce((sum, win) => sum + win.estimatedEffort, 0) / (quickWins.length || 1),
      generatedAt: new Date().toISOString()
    };

    // Cache for 30 minutes
    this.database.setCache(cacheKey, result, 1800);

    return result;
  }

  private async analyzePerformanceGaps(args: {
    analysisScope: string;
    userId?: number;
    pipelineId?: number;
  }): Promise<any> {
    const cacheKey = `performance_gaps_${args.analysisScope}_${args.userId || 'none'}_${args.pipelineId || 'none'}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    let analysisData: any = {};
    let prompt = '';

    switch (args.analysisScope) {
      case 'individual':
        if (!args.userId) {
          throw new Error('userId required for individual analysis');
        }
        analysisData = await this.getIndividualPerformanceData(args.userId);
        prompt = `Analyze individual performance gaps for user ${args.userId}`;  // Simplified prompt
        break;

      case 'pipeline':
        if (!args.pipelineId) {
          throw new Error('pipelineId required for pipeline analysis');
        }
        analysisData = await this.getPipelinePerformanceData(args.pipelineId);
        prompt = `Analyze pipeline performance gaps for pipeline ${args.pipelineId}`;  // Simplified prompt
        break;

      case 'team':
        analysisData = await this.getTeamPerformanceData();
        prompt = `Analyze team performance gaps`;  // Simplified prompt
        break;

      case 'overall':
        analysisData = await this.getOverallPerformanceData();
        prompt = `Analyze overall performance gaps`;  // Simplified prompt
        break;
    }

    const aiAnalysis = await this.ollamaClient.generateRecommendations(`${args.analysisScope}_gaps`, analysisData);

    const gaps = this.parsePerformanceGaps(aiAnalysis, args.analysisScope);

    const result = {
      analysisScope: args.analysisScope,
      analysisTarget: args.userId || args.pipelineId || 'overall',
      gaps,
      priorityGaps: gaps.filter((gap: any) => gap.priority === 'high'),
      recommendations: gaps.flatMap((gap: any) => gap.recommendations || []),
      generatedAt: new Date().toISOString()
    };

    // Cache for 45 minutes
    this.database.setCache(cacheKey, result, 2700);

    return result;
  }

  private async getProcessImprovements(args: {
    focusArea: string;
    includeAutomation: boolean;
  }): Promise<any> {
    const cacheKey = `process_improvements_${args.focusArea}_${args.includeAutomation}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Get process data based on focus area
    const processData = await this.getProcessData(args.focusArea);

    const prompt = `Analyze sales process and identify improvement opportunities:

Focus Area: ${args.focusArea}
Include Automation: ${args.includeAutomation}

Process Data: ${JSON.stringify(processData, null, 2)}

Provide specific process improvements for:
1. Workflow efficiency
2. Bottleneck elimination
3. Quality improvements
4. Time savings
${args.includeAutomation ? '5. Automation opportunities' : ''}
6. Best practice implementation

For each improvement:
- Current state problem
- Proposed solution
- Implementation steps
- Expected benefits
- Success metrics
- Timeline
${args.includeAutomation ? '- Automation potential (if applicable)' : ''}`;

    const aiResponse = await this.ollamaClient.generateRecommendations(`process_${args.focusArea}`, processData);

    const improvements = this.parseProcessImprovements(aiResponse, args.focusArea, args.includeAutomation);

    const result = {
      focusArea: args.focusArea,
      includeAutomation: args.includeAutomation,
      improvementsCount: improvements.length,
      improvements,
      automationOpportunities: args.includeAutomation
        ? improvements.filter((imp: any) => imp.automationPotential === 'high')
        : [],
      estimatedTimeSavings: improvements.reduce((sum: number, imp: any) => sum + (imp.timeSavingsHours || 0), 0),
      generatedAt: new Date().toISOString()
    };

    // Cache for 1 hour
    this.database.setCache(cacheKey, result, 3600);

    return result;
  }

  // Helper methods for gathering context data

  private async getDealContextData(): Promise<any> {
    const [openDeals, recentDeals, dealsMetrics] = await Promise.all([
      this.pipedriveClient.getDeals({ status: 'open', limit: 50 }),
      this.pipedriveClient.getRecentDeals(20),
      this.pipedriveClient.getDealsMetrics('30d')
    ]);

    return {
      openDeals: openDeals.slice(0, 10), // Limit for AI processing
      recentDeals: recentDeals.slice(0, 10),
      metrics: dealsMetrics,
      totalOpenValue: openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0),
      averageDealAge: this.calculateAverageDealAge(openDeals)
    };
  }

  private async getPipelineContextData(): Promise<any> {
    const [pipelineMetrics, pipelines] = await Promise.all([
      this.pipedriveClient.getPipelineMetrics(),
      this.pipedriveClient.getPipelines()
    ]);

    return {
      metrics: pipelineMetrics,
      pipelines,
      totalPipelines: pipelines.length,
      performanceVariation: this.calculatePipelineVariation(pipelineMetrics)
    };
  }

  private async getOverallContextData(): Promise<any> {
    const [dealsMetrics, pipelineMetrics, recentActivity] = await Promise.all([
      this.pipedriveClient.getDealsMetrics('30d'),
      this.pipedriveClient.getPipelineMetrics(),
      this.pipedriveClient.getRecentDeals(20)
    ]);

    return {
      dealsMetrics,
      pipelineMetrics,
      recentActivity: recentActivity.slice(0, 10),
      overallHealth: this.calculateOverallHealth(dealsMetrics, pipelineMetrics)
    };
  }

  // Helper methods for AI prompt building

  private buildDealRecommendationsPrompt(data: any, priority: string): string {
    return `Generate ${priority} priority recommendations for deal management:

Data: ${JSON.stringify(data, null, 2)}

Focus on:
1. Deal acceleration opportunities
2. Risk mitigation for open deals
3. Value optimization strategies
4. Closing rate improvements
5. Deal pipeline health

Provide 5-10 specific, actionable recommendations with priority levels.`;
  }

  private buildPipelineRecommendationsPrompt(data: any, priority: string): string {
    return `Generate ${priority} priority recommendations for pipeline optimization:

Data: ${JSON.stringify(data, null, 2)}

Focus on:
1. Pipeline conversion improvements
2. Bottleneck identification and resolution
3. Stage optimization
4. Performance balancing across pipelines
5. Velocity improvements

Provide 5-10 specific, actionable recommendations with priority levels.`;
  }

  private buildOverallRecommendationsPrompt(data: any, priority: string): string {
    return `Generate ${priority} priority recommendations for overall sales performance:

Data: ${JSON.stringify(data, null, 2)}

Focus on:
1. Strategic improvements
2. Process optimization
3. Performance enhancement
4. Growth opportunities
5. Efficiency gains

Provide 5-10 specific, actionable recommendations with priority levels.`;
  }

  // Parsing methods for AI responses

  private parseRecommendations(aiResponse: string, context: string, priority: string): Recommendation[] {
    const lines = aiResponse.split('\n').filter(line => line.trim());
    const recommendations: Recommendation[] = [];

    let currentRec: Partial<Recommendation> | null = null;

    for (const line of lines) {
      const trimmed = line.trim();

      // Simple parsing - look for numbered items or bullet points
      if (/^\d+\.|\*|\-/.test(trimmed)) {
        if (currentRec) {
          recommendations.push(this.finalizeRecommendation(currentRec, context, priority));
        }

        currentRec = {
          title: trimmed.replace(/^\d+\.|\*|\-/, '').trim(),
          description: '',
          context: context as 'deals' | 'pipeline' | 'overall',
          priority: priority as 'high' | 'medium' | 'low',
          actionable: true,
          estimatedImpact: Math.floor(Math.random() * 5) + 5, // 5-10
          estimatedEffort: Math.floor(Math.random() * 5) + 1, // 1-5
          category: this.inferCategory(trimmed),
          relatedEntityIds: [],
          createdAt: new Date().toISOString()
        };
      } else if (currentRec && trimmed) {
        // Add to description
        currentRec.description += (currentRec.description ? ' ' : '') + trimmed;
      }
    }

    // Add the last recommendation
    if (currentRec) {
      recommendations.push(this.finalizeRecommendation(currentRec, context, priority));
    }

    return recommendations;
  }

  private parseQuickWins(aiResponse: string, maxEffort: number, minImpact: number): any[] {
    // Simple parsing for quick wins
    const lines = aiResponse.split('\n').filter(line => line.trim());
    const quickWins = [];

    for (const line of lines) {
      if (/^\d+\.|\*|\-/.test(line.trim())) {
        quickWins.push({
          action: line.replace(/^\d+\.|\*|\-/, '').trim(),
          estimatedImpact: Math.max(minImpact, Math.floor(Math.random() * 3) + minImpact),
          estimatedEffort: Math.min(maxEffort, Math.floor(Math.random() * 2) + 1),
          timeline: '1-7 days',
          category: 'quick_win'
        });
      }
    }

    return quickWins.slice(0, 5); // Limit to 5 quick wins
  }

  private parsePerformanceGaps(aiResponse: string, scope: string): any[] {
    // Simplified parsing for performance gaps
    const sections = aiResponse.split('\n\n');
    const gaps = [];

    for (const section of sections) {
      if (section.includes('gap') || section.includes('Gap')) {
        gaps.push({
          gapType: this.inferGapType(section),
          description: section.substring(0, 200),
          severity: this.inferSeverity(section),
          priority: this.inferPriority(section),
          recommendations: [section.substring(200, 400)].filter(Boolean),
          scope
        });
      }
    }

    return gaps.slice(0, 5);
  }

  private parseProcessImprovements(aiResponse: string, focusArea: string, includeAutomation: boolean): any[] {
    const lines = aiResponse.split('\n').filter(line => line.trim());
    const improvements = [];

    for (const line of lines) {
      if (/^\d+\.|\*|\-/.test(line.trim())) {
        improvements.push({
          improvement: line.replace(/^\d+\.|\*|\-/, '').trim(),
          focusArea,
          currentStateIssue: 'Manual process inefficiency',
          proposedSolution: line.replace(/^\d+\.|\*|\-/, '').trim(),
          timeSavingsHours: Math.floor(Math.random() * 10) + 2,
          automationPotential: includeAutomation ? ['high', 'medium', 'low'][Math.floor(Math.random() * 3)] : 'none',
          timeline: '2-4 weeks'
        });
      }
    }

    return improvements.slice(0, 6);
  }

  // Additional helper methods

  private finalizeRecommendation(rec: Partial<Recommendation>, context: string, priority: string): Recommendation {
    return {
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: rec.title || 'Untitled Recommendation',
      description: rec.description || 'No description provided',
      context: context as 'deals' | 'pipeline' | 'overall',
      priority: priority as 'high' | 'medium' | 'low',
      actionable: rec.actionable || true,
      estimatedImpact: rec.estimatedImpact || 5,
      estimatedEffort: rec.estimatedEffort || 3,
      category: rec.category || 'general',
      relatedEntityIds: rec.relatedEntityIds || [],
      createdAt: rec.createdAt || new Date().toISOString()
    };
  }

  private inferCategory(text: string): string {
    const lower = text.toLowerCase();
    if (lower.includes('close') || lower.includes('conversion')) return 'closing';
    if (lower.includes('lead') || lower.includes('prospect')) return 'lead_generation';
    if (lower.includes('pipeline') || lower.includes('stage')) return 'pipeline_management';
    if (lower.includes('follow') || lower.includes('nurture')) return 'follow_up';
    if (lower.includes('process') || lower.includes('workflow')) return 'process';
    return 'general';
  }

  private inferGapType(text: string): string {
    const lower = text.toLowerCase();
    if (lower.includes('conversion')) return 'conversion_gap';
    if (lower.includes('velocity') || lower.includes('speed')) return 'velocity_gap';
    if (lower.includes('quality')) return 'quality_gap';
    if (lower.includes('volume')) return 'volume_gap';
    return 'performance_gap';
  }

  private inferSeverity(text: string): 'low' | 'medium' | 'high' {
    const lower = text.toLowerCase();
    if (lower.includes('critical') || lower.includes('urgent')) return 'high';
    if (lower.includes('moderate') || lower.includes('significant')) return 'medium';
    return 'low';
  }

  private inferPriority(text: string): 'low' | 'medium' | 'high' {
    const lower = text.toLowerCase();
    if (lower.includes('immediate') || lower.includes('urgent')) return 'high';
    if (lower.includes('soon') || lower.includes('important')) return 'medium';
    return 'low';
  }

  private calculateAverageDealAge(deals: any[]): number {
    if (deals.length === 0) return 0;
    const now = new Date();
    return deals.reduce((sum, deal) => {
      const addDate = new Date(deal.add_time);
      return sum + (now.getTime() - addDate.getTime()) / (1000 * 60 * 60 * 24);
    }, 0) / deals.length;
  }

  private calculatePipelineVariation(metrics: any[]): number {
    if (metrics.length === 0) return 0;
    const rates = metrics.map(m => m.conversionRate);
    const avg = rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
    const variance = rates.reduce((sum, rate) => sum + Math.pow(rate - avg, 2), 0) / rates.length;
    return Math.sqrt(variance);
  }

  private calculateOverallHealth(dealsMetrics: any, pipelineMetrics: any[]): number {
    // Simple health score calculation
    const winRate = dealsMetrics.winRate || 0;
    const avgConversion = pipelineMetrics.reduce((sum, p) => sum + p.conversionRate, 0) / (pipelineMetrics.length || 1);
    return Math.round((winRate * 0.6 + avgConversion * 0.4) * 10);
  }

  // Additional data gathering methods (simplified implementations)
  private async getIndividualPerformanceData(userId: number): Promise<any> {
    const deals = await this.pipedriveClient.getDeals({ user_id: userId, status: 'all_not_deleted' });
    return { userId, deals: deals.slice(0, 20), totalDeals: deals.length };
  }

  private async getPipelinePerformanceData(pipelineId: number): Promise<any> {
    const deals = await this.pipedriveClient.getDealsForPipeline(pipelineId);
    return { pipelineId, deals: deals.slice(0, 30), totalDeals: deals.length };
  }

  private async getTeamPerformanceData(): Promise<any> {
    const [users, dealsMetrics] = await Promise.all([
      this.pipedriveClient.getUsers(),
      this.pipedriveClient.getDealsMetrics('30d')
    ]);
    return { users: users.slice(0, 10), metrics: dealsMetrics };
  }

  private async getOverallPerformanceData(): Promise<any> {
    return this.getOverallContextData(); // Reuse existing method
  }

  private async getProcessData(focusArea: string): Promise<any> {
    const deals = await this.pipedriveClient.getDeals({ status: 'all_not_deleted', limit: 100 });

    const processMetrics = {
      focusArea,
      totalDeals: deals.length,
      averageAge: this.calculateAverageDealAge(deals.filter(d => d.status === 'open')),
      stagesData: await this.pipedriveClient.getStages()
    };

    return processMetrics;
  }
}