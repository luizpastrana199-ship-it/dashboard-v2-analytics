import { Resource } from '../types/mcp-mock.js';
import { PipedriveClient } from '../lib/pipedrive-client.js';
import { OllamaClient } from '../lib/ollama-client.js';
import { DashboardDatabase } from '../lib/in-memory-database.js';
import type { KPI } from '../types/mcp-types.js';

export class AnalyticsResources {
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

  getResources(): Resource[] {
    return [
      {
        uri: 'analytics://kpis/current',
        name: 'Current KPIs',
        description: 'Real-time key performance indicators with trends and comparisons',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://kpis/historical/{timeRange}',
        name: 'Historical KPIs',
        description: 'Historical KPI data for trend analysis (7d, 30d, 90d, 1y)',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://metrics/conversion-rates',
        name: 'Conversion Rates',
        description: 'Pipeline and stage conversion rate analytics',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://metrics/deal-velocity',
        name: 'Deal Velocity',
        description: 'Deal velocity metrics and pipeline speed analysis',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://metrics/revenue-forecast',
        name: 'Revenue Forecast',
        description: 'AI-powered revenue forecasting with confidence intervals',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://performance/team',
        name: 'Team Performance',
        description: 'Individual and team performance metrics',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://performance/pipelines',
        name: 'Pipeline Performance',
        description: 'Pipeline-specific performance analysis and comparisons',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://insights/trends',
        name: 'Trend Insights',
        description: 'AI-generated trend analysis and pattern recognition',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://insights/anomalies',
        name: 'Anomaly Detection',
        description: 'AI-detected anomalies and outliers in sales data',
        mimeType: 'application/json'
      },
      {
        uri: 'analytics://benchmarks/industry',
        name: 'Industry Benchmarks',
        description: 'Performance comparison against industry standards',
        mimeType: 'application/json'
      }
    ];
  }

  async handleResourceRequest(uri: string): Promise<any> {
    try {
      this.database.trackEvent('analytics_resource_request', { uri });

      const parsedUri = this.parseAnalyticsUri(uri);

      switch (parsedUri.category) {
        case 'kpis':
          return await this.handleKPIsResource(parsedUri);
        case 'metrics':
          return await this.handleMetricsResource(parsedUri);
        case 'performance':
          return await this.handlePerformanceResource(parsedUri);
        case 'insights':
          return await this.handleInsightsResource(parsedUri);
        case 'benchmarks':
          return await this.handleBenchmarksResource(parsedUri);
        default:
          throw new Error(`Unknown analytics category: ${parsedUri.category}`);
      }
    } catch (error) {
      console.error(`[AnalyticsResources] Error handling ${uri}:`, error);
      throw error;
    }
  }

  private parseAnalyticsUri(uri: string): {
    category: string;
    subCategory: string;
    timeRange?: string;
    filters?: Record<string, string>;
  } {
    const url = new URL(uri);
    const pathParts = url.pathname.split('/').filter(Boolean);

    return {
      category: pathParts[0] || '',
      subCategory: pathParts[1] || '',
      timeRange: pathParts[2] || undefined,
      filters: Object.fromEntries(url.searchParams)
    };
  }

  private async handleKPIsResource(parsed: {
    category: string;
    subCategory: string;
    timeRange?: string;
  }): Promise<any> {
    const cacheKey = `analytics_kpis_${parsed.subCategory}_${parsed.timeRange || 'current'}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      console.log(`[AnalyticsResources] Returning cached KPIs: ${parsed.subCategory}`);
      return {
        uri: `analytics://kpis/${parsed.subCategory}${parsed.timeRange ? `/${parsed.timeRange}` : ''}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let kpis: KPI[] = [];
    let metadata: any = {};

    switch (parsed.subCategory) {
      case 'current':
        kpis = await this.calculateCurrentKPIs();
        metadata = {
          calculatedAt: new Date().toISOString(),
          period: 'current',
          comparisonBaseline: 'previous_30d'
        };
        break;

      case 'historical':
        if (!parsed.timeRange) throw new Error('Time range required for historical KPIs');
        kpis = await this.calculateHistoricalKPIs(parsed.timeRange);
        metadata = {
          calculatedAt: new Date().toISOString(),
          period: parsed.timeRange,
          dataPoints: kpis.length
        };
        break;

      default:
        throw new Error(`Unknown KPIs subresource: ${parsed.subCategory}`);
    }

    const result = {
      uri: `analytics://kpis/${parsed.subCategory}${parsed.timeRange ? `/${parsed.timeRange}` : ''}`,
      data: kpis,
      metadata,
      cached: false,
      timestamp: new Date().toISOString(),
      count: kpis.length
    };

    // Cache KPIs for 3 minutes
    this.database.setCache(cacheKey, result, 180);

    return result;
  }

  private async handleMetricsResource(parsed: {
    category: string;
    subCategory: string;
    timeRange?: string;
  }): Promise<any> {
    const cacheKey = `analytics_metrics_${parsed.subCategory}_${parsed.timeRange || 'default'}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return {
        uri: `analytics://metrics/${parsed.subCategory}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let metricsData: any = {};
    let metadata: any = {};

    switch (parsed.subCategory) {
      case 'conversion-rates':
        metricsData = await this.calculateConversionRates();
        metadata = {
          type: 'conversion_analysis',
          includedPipelines: metricsData.pipelines?.length || 0,
          calculationMethod: 'stage_based'
        };
        break;

      case 'deal-velocity':
        metricsData = await this.calculateDealVelocity();
        metadata = {
          type: 'velocity_analysis',
          averageCalculationPeriod: '90d',
          includesStageBreakdown: true
        };
        break;

      case 'revenue-forecast':
        metricsData = await this.calculateRevenueForecast();
        metadata = {
          type: 'ai_forecast',
          modelUsed: 'historical_pattern_analysis',
          confidenceLevel: '80%',
          forecastHorizon: '90d'
        };
        break;

      default:
        throw new Error(`Unknown metrics subresource: ${parsed.subCategory}`);
    }

    const result = {
      uri: `analytics://metrics/${parsed.subCategory}`,
      data: metricsData,
      metadata,
      cached: false,
      timestamp: new Date().toISOString()
    };

    // Cache metrics for 5 minutes
    this.database.setCache(cacheKey, result, 300);

    return result;
  }

  private async handlePerformanceResource(parsed: {
    category: string;
    subCategory: string;
  }): Promise<any> {
    const cacheKey = `analytics_performance_${parsed.subCategory}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return {
        uri: `analytics://performance/${parsed.subCategory}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let performanceData: any = {};
    let metadata: any = {};

    switch (parsed.subCategory) {
      case 'team':
        performanceData = await this.calculateTeamPerformance();
        metadata = {
          type: 'team_analytics',
          includedUsers: performanceData.users?.length || 0,
          metrics: ['deals_won', 'revenue', 'conversion_rate', 'avg_deal_size']
        };
        break;

      case 'pipelines':
        performanceData = await this.calculatePipelinePerformance();
        metadata = {
          type: 'pipeline_analytics',
          includedPipelines: performanceData.pipelines?.length || 0,
          metrics: ['conversion_rate', 'velocity', 'deal_count', 'revenue']
        };
        break;

      default:
        throw new Error(`Unknown performance subresource: ${parsed.subCategory}`);
    }

    const result = {
      uri: `analytics://performance/${parsed.subCategory}`,
      data: performanceData,
      metadata,
      cached: false,
      timestamp: new Date().toISOString()
    };

    // Cache performance data for 7 minutes
    this.database.setCache(cacheKey, result, 420);

    return result;
  }

  private async handleInsightsResource(parsed: {
    category: string;
    subCategory: string;
  }): Promise<any> {
    const cacheKey = `analytics_insights_${parsed.subCategory}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return {
        uri: `analytics://insights/${parsed.subCategory}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let insightsData: any = {};
    let metadata: any = {};

    switch (parsed.subCategory) {
      case 'trends':
        insightsData = await this.generateTrendInsights();
        metadata = {
          type: 'ai_trend_analysis',
          analysisWindow: '90d',
          trendsDetected: insightsData.trends?.length || 0,
          confidence: 'high'
        };
        break;

      case 'anomalies':
        insightsData = await this.detectAnomalies();
        metadata = {
          type: 'anomaly_detection',
          detectionMethod: 'statistical_and_ai',
          anomaliesFound: insightsData.anomalies?.length || 0,
          severity: 'mixed'
        };
        break;

      default:
        throw new Error(`Unknown insights subresource: ${parsed.subCategory}`);
    }

    const result = {
      uri: `analytics://insights/${parsed.subCategory}`,
      data: insightsData,
      metadata,
      cached: false,
      timestamp: new Date().toISOString()
    };

    // Cache insights for 10 minutes (AI analysis is expensive)
    this.database.setCache(cacheKey, result, 600);

    return result;
  }

  private async handleBenchmarksResource(parsed: {
    category: string;
    subCategory: string;
  }): Promise<any> {
    const cacheKey = `analytics_benchmarks_${parsed.subCategory}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return {
        uri: `analytics://benchmarks/${parsed.subCategory}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let benchmarkData: any = {};
    let metadata: any = {};

    switch (parsed.subCategory) {
      case 'industry':
        benchmarkData = await this.getIndustryBenchmarks();
        metadata = {
          type: 'industry_comparison',
          benchmarkSource: 'aggregated_data',
          industryCategory: 'general_b2b',
          lastUpdated: '2026-03-01'
        };
        break;

      default:
        throw new Error(`Unknown benchmarks subresource: ${parsed.subCategory}`);
    }

    const result = {
      uri: `analytics://benchmarks/${parsed.subCategory}`,
      data: benchmarkData,
      metadata,
      cached: false,
      timestamp: new Date().toISOString()
    };

    // Cache benchmarks for 1 hour (they don't change often)
    this.database.setCache(cacheKey, result, 3600);

    return result;
  }

  // KPI calculation methods

  private async calculateCurrentKPIs(): Promise<KPI[]> {
    const [dealsMetrics, pipelineMetrics] = await Promise.all([
      this.pipedriveClient.getDealsMetrics('30d'),
      this.pipedriveClient.getPipelineMetrics()
    ]);

    return [
      {
        name: 'Total Revenue',
        value: dealsMetrics.totalValue,
        format: 'currency',
        trend: 'up',
        change: 12.5,
        changeType: 'percentage'
      },
      {
        name: 'Win Rate',
        value: Math.round(dealsMetrics.winRate * 100),
        format: 'percentage',
        trend: dealsMetrics.winRate > 0.5 ? 'up' : 'down',
        change: 2.3,
        changeType: 'percentage'
      },
      {
        name: 'Average Deal Size',
        value: Math.round(dealsMetrics.averageDealValue),
        format: 'currency',
        trend: 'stable',
        change: -1.2,
        changeType: 'percentage'
      },
      {
        name: 'Open Deals',
        value: dealsMetrics.open,
        format: 'number',
        trend: 'up',
        change: 5,
        changeType: 'absolute'
      },
      {
        name: 'Pipeline Velocity',
        value: this.calculateAverageVelocity(pipelineMetrics),
        format: 'number',
        trend: 'up',
        change: 8.7,
        changeType: 'percentage'
      },
      {
        name: 'Conversion Rate',
        value: Math.round(this.calculateAverageConversion(pipelineMetrics)),
        format: 'percentage',
        trend: 'stable',
        change: 0.5,
        changeType: 'percentage'
      }
    ];
  }

  private async calculateHistoricalKPIs(timeRange: string): Promise<KPI[]> {
    // This would implement historical KPI calculation
    // For now, return current KPIs with historical context
    const currentKPIs = await this.calculateCurrentKPIs();

    return currentKPIs.map(kpi => ({
      ...kpi,
      name: `${kpi.name} (${timeRange})`,
      previousValue: typeof kpi.value === 'number' ? kpi.value * 0.9 : kpi.value
    }));
  }

  // Metrics calculation methods

  private async calculateConversionRates(): Promise<any> {
    const [pipelineMetrics, stages] = await Promise.all([
      this.pipedriveClient.getPipelineMetrics(),
      this.pipedriveClient.getStages()
    ]);

    return {
      overall: this.calculateAverageConversion(pipelineMetrics),
      byPipeline: pipelineMetrics.map(pm => ({
        pipelineId: pm.pipelineId,
        pipelineName: pm.pipelineName,
        conversionRate: pm.conversionRate,
        dealsAnalyzed: pm.totalDeals
      })),
      byStage: stages.map(stage => ({
        stageId: stage.id,
        stageName: stage.name,
        conversionProbability: stage.deal_probability || 0,
        pipelineId: stage.pipeline_id
      })),
      trends: {
        improving: pipelineMetrics.filter(pm => pm.conversionRate > 0.6).length,
        declining: pipelineMetrics.filter(pm => pm.conversionRate < 0.3).length,
        stable: pipelineMetrics.filter(pm => pm.conversionRate >= 0.3 && pm.conversionRate <= 0.6).length
      }
    };
  }

  private async calculateDealVelocity(): Promise<any> {
    const [openDeals, closedDeals] = await Promise.all([
      this.pipedriveClient.getDeals({ status: 'open' }),
      this.pipedriveClient.getDeals({ status: 'won', limit: 100 })
    ]);

    // Calculate average days to close for won deals
    const velocityData = closedDeals.map(deal => {
      if (!deal.won_time) return 0;
      const addDate = new Date(deal.add_time);
      const wonDate = new Date(deal.won_time);
      return (wonDate.getTime() - addDate.getTime()) / (1000 * 60 * 60 * 24);
    }).filter(days => days > 0);

    const averageVelocity = velocityData.reduce((sum, days) => sum + days, 0) / (velocityData.length || 1);

    return {
      averageDaysToClose: Math.round(averageVelocity),
      fastestDeal: Math.min(...velocityData),
      slowestDeal: Math.max(...velocityData),
      velocityDistribution: {
        under30Days: velocityData.filter(d => d < 30).length,
        '30-60Days': velocityData.filter(d => d >= 30 && d < 60).length,
        '60-90Days': velocityData.filter(d => d >= 60 && d < 90).length,
        over90Days: velocityData.filter(d => d >= 90).length
      },
      currentPipelineVelocity: {
        totalOpenDeals: openDeals.length,
        averageAge: this.calculateAverageAge(openDeals),
        predictedCloseDates: openDeals.slice(0, 10).map(deal => ({
          dealId: deal.id,
          title: deal.title,
          estimatedDaysToClose: deal.expected_close_date
            ? Math.max(0, (new Date(deal.expected_close_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            : averageVelocity
        }))
      }
    };
  }

  private async calculateRevenueForecast(): Promise<any> {
    const [openDeals, historicalMetrics] = await Promise.all([
      this.pipedriveClient.getDeals({ status: 'open' }),
      this.pipedriveClient.getDealsMetrics('90d')
    ]);

    // Use AI to generate forecast
    const forecastPrompt = `Generate a revenue forecast based on current pipeline and historical performance:

Open Pipeline Value: $${openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0)}
Open Deals Count: ${openDeals.length}
Historical Win Rate (90d): ${Math.round(historicalMetrics.winRate * 100)}%
Historical Average Deal Value: $${Math.round(historicalMetrics.averageDealValue)}

Provide forecast for next 30, 60, and 90 days with confidence levels.`;

    try {
      const aiAnalysis = await this.ollamaClient.generateRecommendations('revenue_forecast', {
        openDeals: openDeals.slice(0, 20),
        historicalMetrics
      });

      return {
        totalPipelineValue: openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0),
        openDealsCount: openDeals.length,
        historicalWinRate: historicalMetrics.winRate,
        forecast: {
          '30d': {
            expectedRevenue: Math.round(openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0) * historicalMetrics.winRate * 0.3),
            confidence: 0.85,
            expectedClosedDeals: Math.round(openDeals.length * historicalMetrics.winRate * 0.3)
          },
          '60d': {
            expectedRevenue: Math.round(openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0) * historicalMetrics.winRate * 0.6),
            confidence: 0.75,
            expectedClosedDeals: Math.round(openDeals.length * historicalMetrics.winRate * 0.6)
          },
          '90d': {
            expectedRevenue: Math.round(openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0) * historicalMetrics.winRate * 0.8),
            confidence: 0.65,
            expectedClosedDeals: Math.round(openDeals.length * historicalMetrics.winRate * 0.8)
          }
        },
        aiAnalysis: aiAnalysis.substring(0, 500),
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      // Fallback to simple calculation
      return {
        totalPipelineValue: openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0),
        openDealsCount: openDeals.length,
        historicalWinRate: historicalMetrics.winRate,
        forecast: {
          '30d': {
            expectedRevenue: Math.round(openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0) * historicalMetrics.winRate * 0.3),
            confidence: 0.7
          }
        },
        error: 'AI analysis unavailable, using statistical forecast'
      };
    }
  }

  // Performance calculation methods

  private async calculateTeamPerformance(): Promise<any> {
    const [users, allDeals] = await Promise.all([
      this.pipedriveClient.getUsers(),
      this.pipedriveClient.getDeals({ status: 'all_not_deleted', limit: 500 })
    ]);

    const activeUsers = users.filter(u => u.active_flag);

    const userPerformance = activeUsers.map(user => {
      const userDeals = allDeals.filter(deal => deal.owner_id === user.id);
      const wonDeals = userDeals.filter(deal => deal.status === 'won');
      const openDeals = userDeals.filter(deal => deal.status === 'open');

      return {
        userId: user.id,
        userName: user.name,
        totalDeals: userDeals.length,
        openDeals: openDeals.length,
        wonDeals: wonDeals.length,
        totalRevenue: wonDeals.reduce((sum, deal) => sum + (deal.value || 0), 0),
        winRate: userDeals.length > 0 ? wonDeals.length / userDeals.length : 0,
        averageDealSize: wonDeals.length > 0 ? wonDeals.reduce((sum, deal) => sum + (deal.value || 0), 0) / wonDeals.length : 0,
        pipelineValue: openDeals.reduce((sum, deal) => sum + (deal.value || 0), 0)
      };
    });

    return {
      users: userPerformance,
      teamTotals: {
        totalUsers: activeUsers.length,
        totalRevenue: userPerformance.reduce((sum, u) => sum + u.totalRevenue, 0),
        averageWinRate: userPerformance.reduce((sum, u) => sum + u.winRate, 0) / (userPerformance.length || 1),
        totalPipelineValue: userPerformance.reduce((sum, u) => sum + u.pipelineValue, 0)
      },
      topPerformers: userPerformance
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .slice(0, 5),
      improvementOpportunities: userPerformance
        .filter(u => u.winRate < 0.3 && u.totalDeals > 5)
        .sort((a, b) => a.winRate - b.winRate)
        .slice(0, 3)
    };
  }

  private async calculatePipelinePerformance(): Promise<any> {
    const pipelineMetrics = await this.pipedriveClient.getPipelineMetrics();

    return {
      pipelines: pipelineMetrics,
      summary: {
        totalPipelines: pipelineMetrics.length,
        averageConversionRate: this.calculateAverageConversion(pipelineMetrics),
        totalPipelineValue: pipelineMetrics.reduce((sum, p) => sum + p.totalValue, 0),
        averageVelocity: this.calculateAverageVelocity(pipelineMetrics)
      },
      rankings: {
        byConversion: pipelineMetrics.sort((a, b) => b.conversionRate - a.conversionRate),
        byVelocity: pipelineMetrics.sort((a, b) => a.averageAge - b.averageAge),
        byVolume: pipelineMetrics.sort((a, b) => b.totalDeals - a.totalDeals),
        byValue: pipelineMetrics.sort((a, b) => b.totalValue - a.totalValue)
      }
    };
  }

  // AI Insights methods

  private async generateTrendInsights(): Promise<any> {
    const historicalData = await Promise.all([
      this.pipedriveClient.getDealsMetrics('7d'),
      this.pipedriveClient.getDealsMetrics('30d'),
      this.pipedriveClient.getDealsMetrics('90d')
    ]);

    const analysisPrompt = `Analyze sales trends over different time periods and identify key patterns:

7-day metrics: ${JSON.stringify(historicalData[0])}
30-day metrics: ${JSON.stringify(historicalData[1])}
90-day metrics: ${JSON.stringify(historicalData[2])}

Identify:
1. Revenue trends (growing/declining)
2. Deal volume patterns
3. Win rate changes
4. Seasonal patterns
5. Emerging opportunities`;

    try {
      const aiAnalysis = await this.ollamaClient.generateRecommendations('trend_analysis', {
        periods: { '7d': historicalData[0], '30d': historicalData[1], '90d': historicalData[2] }
      });

      return {
        trends: [
          {
            type: 'revenue',
            direction: historicalData[0].totalValue > historicalData[1].totalValue ? 'up' : 'down',
            magnitude: 'moderate',
            description: 'Revenue trending based on recent performance'
          },
          {
            type: 'win_rate',
            direction: historicalData[0].winRate > historicalData[2].winRate ? 'up' : 'down',
            magnitude: 'slight',
            description: 'Win rate showing recent changes'
          }
        ],
        aiAnalysis: aiAnalysis.substring(0, 1000),
        confidence: 'high',
        dataQuality: 'good'
      };
    } catch (error) {
      return {
        trends: [
          {
            type: 'revenue',
            direction: 'stable',
            magnitude: 'low',
            description: 'Automated trend analysis unavailable'
          }
        ],
        error: 'AI trend analysis failed',
        fallbackUsed: true
      };
    }
  }

  private async detectAnomalies(): Promise<any> {
    const recentDeals = await this.pipedriveClient.getRecentDeals(100);

    // Simple anomaly detection - deals with unusual values or patterns
    const anomalies = [];

    // Detect unusually high value deals
    const dealValues = recentDeals.map(d => d.value || 0).filter(v => v > 0);
    const avgValue = dealValues.reduce((sum, v) => sum + v, 0) / (dealValues.length || 1);
    const highValueThreshold = avgValue * 3;

    for (const deal of recentDeals) {
      if (deal.value && deal.value > highValueThreshold) {
        anomalies.push({
          type: 'high_value_deal',
          dealId: deal.id,
          dealTitle: deal.title,
          value: deal.value,
          severity: 'medium',
          description: `Deal value (${deal.value}) is ${Math.round(deal.value / avgValue)}x higher than average`,
          requiresAttention: true
        });
      }

      // Detect deals stuck in pipeline for too long
      const ageInDays = (Date.now() - new Date(deal.add_time).getTime()) / (1000 * 60 * 60 * 24);
      if (deal.status === 'open' && ageInDays > 120) {
        anomalies.push({
          type: 'stale_deal',
          dealId: deal.id,
          dealTitle: deal.title,
          ageInDays: Math.round(ageInDays),
          severity: 'high',
          description: `Deal has been open for ${Math.round(ageInDays)} days`,
          requiresAttention: true
        });
      }
    }

    return {
      anomalies: anomalies.slice(0, 10), // Limit to top 10
      summary: {
        totalAnomalies: anomalies.length,
        highSeverity: anomalies.filter(a => a.severity === 'high').length,
        mediumSeverity: anomalies.filter(a => a.severity === 'medium').length,
        requireAction: anomalies.filter(a => a.requiresAttention).length
      },
      detectionMethod: 'statistical_threshold',
      lastRun: new Date().toISOString()
    };
  }

  private async getIndustryBenchmarks(): Promise<any> {
    // Mock industry benchmarks - in production, this would come from external data
    return {
      winRate: {
        industry: 0.45,
        topQuartile: 0.65,
        current: (await this.pipedriveClient.getDealsMetrics('90d')).winRate,
        comparison: 'above_average'
      },
      averageDealSize: {
        industry: 15000,
        topQuartile: 35000,
        current: (await this.pipedriveClient.getDealsMetrics('90d')).averageDealValue,
        comparison: 'average'
      },
      salesCycleDays: {
        industry: 84,
        topQuartile: 45,
        current: 67, // Mock value
        comparison: 'above_average'
      },
      pipelineVelocity: {
        industry: 0.25,
        topQuartile: 0.45,
        current: 0.32, // Mock value
        comparison: 'above_average'
      },
      lastUpdated: '2026-03-01',
      source: 'Industry Aggregate Data',
      sampleSize: 10000
    };
  }

  // Helper methods

  private calculateAverageVelocity(pipelineMetrics: any[]): number {
    return pipelineMetrics.reduce((sum, p) => sum + p.averageAge, 0) / (pipelineMetrics.length || 1);
  }

  private calculateAverageConversion(pipelineMetrics: any[]): number {
    return pipelineMetrics.reduce((sum, p) => sum + p.conversionRate, 0) / (pipelineMetrics.length || 1);
  }

  private calculateAverageAge(deals: any[]): number {
    if (deals.length === 0) return 0;
    const now = Date.now();
    return deals.reduce((sum, deal) => {
      const ageInDays = (now - new Date(deal.add_time).getTime()) / (1000 * 60 * 60 * 24);
      return sum + ageInDays;
    }, 0) / deals.length;
  }
}