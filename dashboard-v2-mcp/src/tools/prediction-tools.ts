import { Tool } from '../types/mcp-mock.js';
import type {
  PredictDealOutcomeRequest,
  DealPrediction,
  Deal
} from '../types/mcp-types.js';
import {
  PredictDealOutcomeRequestSchema,
  DealPredictionSchema
} from '../types/mcp-types.js';
import { PipedriveClient } from '../lib/pipedrive-client.js';
import { OllamaClient } from '../lib/ollama-client.js';
import { DashboardDatabase } from '../lib/in-memory-database.js';

export class PredictionTools {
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
        name: 'predict_deal_outcome',
        description: 'AI prediction for deal close probability with confidence score and influencing factors',
        inputSchema: {
          type: 'object',
          properties: {
            dealId: {
              type: 'number',
              description: 'ID of the deal to predict'
            },
            includeFactors: {
              type: 'boolean',
              description: 'Include detailed factors influencing the prediction',
              default: true
            },
            confidenceThreshold: {
              type: 'number',
              minimum: 0,
              maximum: 1,
              description: 'Minimum confidence threshold for reliable predictions',
              default: 0.7
            }
          },
          required: ['dealId']
        }
      },
      {
        name: 'predict_pipeline_performance',
        description: 'Predict pipeline performance and identify bottlenecks for the next period',
        inputSchema: {
          type: 'object',
          properties: {
            pipelineId: {
              type: 'number',
              description: 'ID of the pipeline to analyze (optional - analyzes all if not provided)'
            },
            periodDays: {
              type: 'number',
              description: 'Number of days to predict ahead',
              minimum: 7,
              maximum: 365,
              default: 30
            },
            includeStageBreakdown: {
              type: 'boolean',
              description: 'Include stage-by-stage performance predictions',
              default: true
            }
          }
        }
      },
      {
        name: 'predict_revenue_forecast',
        description: 'Generate revenue forecast based on current pipeline and historical patterns',
        inputSchema: {
          type: 'object',
          properties: {
            timeHorizon: {
              type: 'string',
              enum: ['30d', '90d', '180d', '1y'],
              description: 'Time horizon for the forecast',
              default: '90d'
            },
            confidenceLevel: {
              type: 'string',
              enum: ['conservative', 'realistic', 'optimistic'],
              description: 'Confidence level for forecast scenarios',
              default: 'realistic'
            },
            includeScenarios: {
              type: 'boolean',
              description: 'Include best/worst case scenarios',
              default: true
            }
          }
        }
      },
      {
        name: 'identify_at_risk_deals',
        description: 'Identify deals at risk of being lost with early warning signals',
        inputSchema: {
          type: 'object',
          properties: {
            riskThreshold: {
              type: 'number',
              minimum: 0,
              maximum: 1,
              description: 'Risk threshold (0-1, higher means more sensitive)',
              default: 0.6
            },
            pipelineId: {
              type: 'number',
              description: 'Optional pipeline ID to focus analysis'
            },
            includeRecommendations: {
              type: 'boolean',
              description: 'Include specific action recommendations for each at-risk deal',
              default: true
            }
          }
        }
      }
    ];
  }

  async handleToolCall(name: string, args: any): Promise<any> {
    try {
      this.database.trackEvent('prediction_tool_call', { tool: name, args });

      switch (name) {
        case 'predict_deal_outcome':
          return await this.predictDealOutcome(args);
        case 'predict_pipeline_performance':
          return await this.predictPipelinePerformance(args);
        case 'predict_revenue_forecast':
          return await this.predictRevenueForecast(args);
        case 'identify_at_risk_deals':
          return await this.identifyAtRiskDeals(args);
        default:
          throw new Error(`Unknown prediction tool: ${name}`);
      }
    } catch (error) {
      console.error(`[PredictionTools] Error in ${name}:`, error);
      throw error;
    }
  }

  private async predictDealOutcome(args: PredictDealOutcomeRequest): Promise<DealPrediction> {
    // Check cache first
    const cachedPrediction = this.database.getCachedDealPrediction(args.dealId);
    if (cachedPrediction) {
      console.log('[PredictionTools] Returning cached deal prediction');
      return cachedPrediction;
    }

    console.log(`[PredictionTools] Generating fresh prediction for deal ${args.dealId}...`);

    // Get deal data
    const deal = await this.pipedriveClient.getDeal(args.dealId);

    // Get similar historical deals for context
    const historicalDeals = await this.pipedriveClient.getSimilarDeals(deal, 30);

    // Use AI to predict outcome
    const aiPrediction = await this.ollamaClient.predictDealOutcome(deal, historicalDeals);

    // Enhance prediction with our own analysis
    const enhancedPrediction: DealPrediction = {
      dealId: args.dealId,
      probability: aiPrediction.probability,
      confidence: aiPrediction.confidence,
      factors: args.includeFactors ? aiPrediction.factors : [],
      recommendation: aiPrediction.recommendation,
      estimatedCloseDate: this.estimateCloseDate(deal, historicalDeals),
      riskLevel: this.calculateRiskLevel(aiPrediction.probability, aiPrediction.confidence)
    };

    // Only return if confidence meets threshold
    if (enhancedPrediction.confidence < args.confidenceThreshold) {
      enhancedPrediction.recommendation = `Low confidence prediction (${Math.round(enhancedPrediction.confidence * 100)}%). ${enhancedPrediction.recommendation}`;
    }

    // Cache the prediction for 30 minutes
    this.database.cacheDealPrediction(enhancedPrediction, 1800);

    return enhancedPrediction;
  }

  private async predictPipelinePerformance(args: {
    pipelineId?: number;
    periodDays: number;
    includeStageBreakdown: boolean;
  }): Promise<any> {
    const cacheKey = `pipeline_performance_${args.pipelineId || 'all'}_${args.periodDays}_${args.includeStageBreakdown}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Get pipeline(s) and current deals
    const pipelines = args.pipelineId
      ? [await this.pipedriveClient.getPipeline(args.pipelineId)]
      : await this.pipedriveClient.getPipelines();

    const predictions = await Promise.all(
      pipelines.map(async (pipeline) => {
        const pipelineDeals = await this.pipedriveClient.getDealsForPipeline(pipeline.id);
        const stages = await this.pipedriveClient.getStagesForPipeline(pipeline.id);

        // Get historical performance for this pipeline
        const historicalMetrics = await this.pipedriveClient.getDealsMetrics('90d');

        const prompt = `Analyze this pipeline performance and predict results for the next ${args.periodDays} days:

Pipeline: ${pipeline.name}
Current Open Deals: ${pipelineDeals.filter(d => d.status === 'open').length}
Total Pipeline Value: $${pipelineDeals.reduce((sum, d) => sum + (d.value || 0), 0)}
Stages: ${stages.map(s => s.name).join(', ')}

Historical Performance (90d):
- Win Rate: ${Math.round(historicalMetrics.winRate * 100)}%
- Average Deal Value: $${Math.round(historicalMetrics.averageDealValue)}
- Total Won: ${historicalMetrics.won}

Provide predictions for:
1. Expected deals to close
2. Predicted revenue
3. Bottleneck stages
4. Success probability
${args.includeStageBreakdown ? '5. Stage-by-stage conversion predictions' : ''}`;

        const analysis = await this.ollamaClient.analyzePipelineHealth(
          pipeline,
          pipelineDeals.slice(0, 50)
        );

        return {
          pipelineId: pipeline.id,
          pipelineName: pipeline.name,
          periodDays: args.periodDays,
          currentDeals: pipelineDeals.length,
          openDeals: pipelineDeals.filter(d => d.status === 'open').length,
          totalValue: pipelineDeals.reduce((sum, d) => sum + (d.value || 0), 0),
          analysis,
          stageBreakdown: args.includeStageBreakdown ? stages.map(stage => ({
            stageId: stage.id,
            stageName: stage.name,
            currentDeals: pipelineDeals.filter(d => d.stage_id === stage.id).length,
            predictedConversions: Math.round(pipelineDeals.filter(d => d.stage_id === stage.id).length * 0.3), // Simple prediction
            bottleneckRisk: stage.order_nr > 2 ? 'medium' : 'low'
          })) : undefined,
          generatedAt: new Date().toISOString()
        };
      })
    );

    // Cache for 15 minutes
    this.database.setCache(cacheKey, predictions, 900);

    return predictions.length === 1 ? predictions[0] : predictions;
  }

  private async predictRevenueForecast(args: {
    timeHorizon: string;
    confidenceLevel: string;
    includeScenarios: boolean;
  }): Promise<any> {
    const cacheKey = `revenue_forecast_${args.timeHorizon}_${args.confidenceLevel}_${args.includeScenarios}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Get current pipeline and historical data
    const [openDeals, historicalMetrics, pipelineMetrics] = await Promise.all([
      this.pipedriveClient.getDeals({ status: 'open' }),
      this.pipedriveClient.getDealsMetrics('90d'),
      this.pipedriveClient.getPipelineMetrics()
    ]);

    const totalPipelineValue = openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0);

    // Calculate confidence multipliers
    const confidenceMultipliers = {
      conservative: 0.6,
      realistic: 0.8,
      optimistic: 1.2
    };

    const multiplier = confidenceMultipliers[args.confidenceLevel as keyof typeof confidenceMultipliers];
    const baseWinRate = historicalMetrics.winRate;

    // Simple forecast calculation
    const predictedRevenue = totalPipelineValue * baseWinRate * multiplier;

    const forecast = {
      timeHorizon: args.timeHorizon,
      confidenceLevel: args.confidenceLevel,
      currentPipelineValue: totalPipelineValue,
      openDealsCount: openDeals.length,
      historicalWinRate: Math.round(baseWinRate * 100),
      predictedRevenue: Math.round(predictedRevenue),
      predictedDealsWon: Math.round(openDeals.length * baseWinRate * multiplier),
      generatedAt: new Date().toISOString()
    };

    if (args.includeScenarios) {
      (forecast as any).scenarios = {
        conservative: {
          revenue: Math.round(totalPipelineValue * baseWinRate * 0.6),
          dealsWon: Math.round(openDeals.length * baseWinRate * 0.6),
          probability: 0.8
        },
        realistic: {
          revenue: Math.round(totalPipelineValue * baseWinRate * 0.8),
          dealsWon: Math.round(openDeals.length * baseWinRate * 0.8),
          probability: 0.6
        },
        optimistic: {
          revenue: Math.round(totalPipelineValue * baseWinRate * 1.2),
          dealsWon: Math.round(openDeals.length * baseWinRate * 1.2),
          probability: 0.3
        }
      };
    }

    // Cache for 20 minutes
    this.database.setCache(cacheKey, forecast, 1200);

    return forecast;
  }

  private async identifyAtRiskDeals(args: {
    riskThreshold: number;
    pipelineId?: number;
    includeRecommendations: boolean;
  }): Promise<any> {
    const cacheKey = `at_risk_deals_${args.riskThreshold}_${args.pipelineId || 'all'}_${args.includeRecommendations}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Get open deals
    const openDeals = args.pipelineId
      ? await this.pipedriveClient.getDealsForPipeline(args.pipelineId)
      : await this.pipedriveClient.getDeals({ status: 'open' });

    const atRiskDeals = [];

    for (const deal of openDeals.slice(0, 20)) { // Limit to prevent too many API calls
      // Calculate risk score based on multiple factors
      const riskScore = this.calculateDealRiskScore(deal);

      if (riskScore >= args.riskThreshold) {
        let recommendation = '';

        if (args.includeRecommendations) {
          // Get AI recommendation for this specific deal
          try {
            const prompt = `This deal is at risk of being lost. Provide specific actionable recommendations:

Deal: ${deal.title}
Value: $${deal.value || 0}
Days in pipeline: ${this.getDaysInPipeline(deal)}
Risk Score: ${Math.round(riskScore * 100)}%

Provide 3 specific actions to save this deal.`;

            recommendation = await this.ollamaClient.analyzeDeal(deal, prompt);
          } catch (error) {
            recommendation = 'Unable to generate specific recommendations. Manual review recommended.';
          }
        }

        atRiskDeals.push({
          dealId: deal.id,
          title: deal.title,
          value: deal.value || 0,
          riskScore: Math.round(riskScore * 100),
          riskFactors: this.identifyRiskFactors(deal),
          daysInPipeline: this.getDaysInPipeline(deal),
          lastActivity: deal.update_time,
          owner: deal.owner_id,
          recommendation: args.includeRecommendations ? recommendation : undefined
        });
      }
    }

    // Sort by risk score (highest first)
    atRiskDeals.sort((a, b) => b.riskScore - a.riskScore);

    const result = {
      riskThreshold: Math.round(args.riskThreshold * 100),
      totalDealsAnalyzed: openDeals.length,
      atRiskDealsCount: atRiskDeals.length,
      atRiskDeals,
      totalValueAtRisk: atRiskDeals.reduce((sum, deal) => sum + deal.value, 0),
      generatedAt: new Date().toISOString()
    };

    // Cache for 10 minutes
    this.database.setCache(cacheKey, result, 600);

    return result;
  }

  private calculateDealRiskScore(deal: Deal): number {
    let riskScore = 0;

    // Age risk - deals older than 60 days are riskier
    const ageInDays = this.getDaysInPipeline(deal);
    if (ageInDays > 60) riskScore += 0.3;
    if (ageInDays > 90) riskScore += 0.2;

    // Inactivity risk - deals not updated in 14 days
    const daysSinceUpdate = this.getDaysSinceUpdate(deal);
    if (daysSinceUpdate > 14) riskScore += 0.2;
    if (daysSinceUpdate > 30) riskScore += 0.2;

    // Value risk - very high or very low value deals
    if (deal.value && deal.value > 100000) riskScore += 0.1; // High value = high stakes
    if (deal.value && deal.value < 1000) riskScore += 0.1; // Low value = low priority

    // Probability risk
    if (deal.probability !== null) {
      if (deal.probability < 50) riskScore += 0.3;
      if (deal.probability < 25) riskScore += 0.2;
    }

    // Cap at 1.0
    return Math.min(riskScore, 1.0);
  }

  private identifyRiskFactors(deal: Deal): string[] {
    const factors = [];

    const ageInDays = this.getDaysInPipeline(deal);
    if (ageInDays > 90) factors.push('Deal aged over 90 days');
    else if (ageInDays > 60) factors.push('Deal aged over 60 days');

    const daysSinceUpdate = this.getDaysSinceUpdate(deal);
    if (daysSinceUpdate > 30) factors.push('No activity in 30+ days');
    else if (daysSinceUpdate > 14) factors.push('No activity in 14+ days');

    if (deal.probability !== null && deal.probability < 50) {
      factors.push(`Low probability (${deal.probability}%)`);
    }

    if (deal.value && deal.value > 50000) {
      factors.push('High value deal (increased scrutiny)');
    }

    if (!deal.expected_close_date) {
      factors.push('No expected close date set');
    }

    return factors;
  }

  private estimateCloseDate(deal: Deal, historicalDeals: Deal[]): string | null {
    if (deal.expected_close_date) {
      return deal.expected_close_date;
    }

    // Calculate average close time from historical deals
    const closedDeals = historicalDeals.filter(d => d.won_time || d.lost_time);
    if (closedDeals.length === 0) return null;

    const averageDaysToClose = closedDeals.reduce((sum, d) => {
      const addDate = new Date(d.add_time);
      const closeDate = new Date(d.won_time || d.lost_time!);
      return sum + (closeDate.getTime() - addDate.getTime()) / (1000 * 60 * 60 * 24);
    }, 0) / closedDeals.length;

    const dealAge = this.getDaysInPipeline(deal);
    const remainingDays = Math.max(0, averageDaysToClose - dealAge);

    const estimatedCloseDate = new Date();
    estimatedCloseDate.setDate(estimatedCloseDate.getDate() + remainingDays);

    return estimatedCloseDate.toISOString().split('T')[0];
  }

  private calculateRiskLevel(probability: number, confidence: number): 'low' | 'medium' | 'high' {
    if (confidence < 0.5) return 'high'; // Low confidence = high risk
    if (probability < 0.3) return 'high';
    if (probability < 0.6) return 'medium';
    return 'low';
  }

  private getDaysInPipeline(deal: Deal): number {
    const now = new Date();
    const addDate = new Date(deal.add_time);
    return Math.floor((now.getTime() - addDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  private getDaysSinceUpdate(deal: Deal): number {
    const now = new Date();
    const updateDate = new Date(deal.update_time);
    return Math.floor((now.getTime() - updateDate.getTime()) / (1000 * 60 * 60 * 24));
  }
}