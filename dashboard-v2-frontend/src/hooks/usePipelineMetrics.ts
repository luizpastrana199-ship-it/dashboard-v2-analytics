/**
 * Pipeline Metrics Hook
 * Specialized hook for pipeline-specific data, health analysis, and performance metrics
 */

import { useMemo } from 'react';
import { useMCPTool, useMCPResource } from './useMCPData';
import { formatters } from '@/lib/utils';
import type { DashboardData, Pipeline } from '@/types/mcp-types';

export interface PipelineMetricsConfig {
  timeRange?: '7d' | '30d' | '90d' | '1y';
  includeHealthAnalysis?: boolean;
  includeBottlenecks?: boolean;
  includePredictions?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export interface EnhancedPipelineMetric {
  pipelineId: number;
  pipelineName: string;
  totalDeals: number;
  totalValue: number;
  averageAge: number;
  conversionRate: number;

  // Enhanced metrics
  healthScore: number; // 0-10
  healthStatus: 'excellent' | 'good' | 'average' | 'poor' | 'critical';
  efficiency: number;
  velocity: number; // deals per day
  stagnationRisk: number; // 0-1

  // Trend analysis
  trend: {
    direction: 'up' | 'down' | 'stable';
    strength: number; // 0-1
    description: string;
  };

  // Performance categories
  performance: {
    volume: 'high' | 'medium' | 'low';
    value: 'high' | 'medium' | 'low';
    speed: 'fast' | 'average' | 'slow';
    conversion: 'excellent' | 'good' | 'average' | 'poor';
  };

  // Issues and recommendations
  issues: string[];
  recommendations: string[];

  // Comparative metrics
  relativeTo: {
    avgConversion: number; // Relative to average
    avgValue: number;
    avgAge: number;
  };
}

export interface PipelineHealthSummary {
  totalPipelines: number;
  healthyPipelines: number;
  criticalPipelines: number;
  averageHealthScore: number;
  totalDeals: number;
  totalValue: number;
  overallConversionRate: number;
  averageAge: number;

  distribution: {
    excellent: number;
    good: number;
    average: number;
    poor: number;
    critical: number;
  };

  trends: {
    improving: number;
    declining: number;
    stable: number;
  };

  topPerformers: EnhancedPipelineMetric[];
  bottomPerformers: EnhancedPipelineMetric[];
  needsAttention: EnhancedPipelineMetric[];
}

// Health scoring algorithm
const calculatePipelineHealth = (metric: any, averages: any): number => {
  let score = 5; // Base score

  // Conversion rate (40% weight)
  const conversionScore = metric.conversionRate / averages.conversion;
  if (conversionScore > 1.5) score += 2;
  else if (conversionScore > 1.2) score += 1.5;
  else if (conversionScore > 1.0) score += 1;
  else if (conversionScore < 0.5) score -= 2;
  else if (conversionScore < 0.8) score -= 1;

  // Deal age (30% weight)
  const ageScore = averages.age / Math.max(metric.averageAge, 1);
  if (ageScore > 2) score += 1.5;
  else if (ageScore > 1.3) score += 1;
  else if (ageScore < 0.7) score -= 1;
  else if (ageScore < 0.5) score -= 1.5;

  // Volume (20% weight)
  if (metric.totalDeals > averages.deals * 1.5) score += 1;
  else if (metric.totalDeals < averages.deals * 0.5) score -= 0.5;

  // Value (10% weight)
  if (metric.totalValue > averages.value * 1.5) score += 0.5;
  else if (metric.totalValue < averages.value * 0.5) score -= 0.25;

  return Math.max(1, Math.min(10, Math.round(score * 10) / 10));
};

// Get health status from score
const getHealthStatus = (score: number): EnhancedPipelineMetric['healthStatus'] => {
  if (score >= 8.5) return 'excellent';
  if (score >= 7) return 'good';
  if (score >= 5) return 'average';
  if (score >= 3) return 'poor';
  return 'critical';
};

// Performance categorization
const categorizePerformance = (metric: any, averages: any) => {
  return {
    volume: metric.totalDeals > averages.deals * 1.3 ? 'high' as const :
            metric.totalDeals < averages.deals * 0.7 ? 'low' as const : 'medium' as const,

    value: metric.totalValue > averages.value * 1.3 ? 'high' as const :
           metric.totalValue < averages.value * 0.7 ? 'low' as const : 'medium' as const,

    speed: metric.averageAge < averages.age * 0.8 ? 'fast' as const :
           metric.averageAge > averages.age * 1.3 ? 'slow' as const : 'average' as const,

    conversion: metric.conversionRate > 0.3 ? 'excellent' as const :
                metric.conversionRate > 0.2 ? 'good' as const :
                metric.conversionRate > 0.1 ? 'average' as const : 'poor' as const
  };
};

// Generate issues and recommendations
const analyzeIssuesAndRecommendations = (metric: any, performance: any) => {
  const issues: string[] = [];
  const recommendations: string[] = [];

  if (performance.conversion === 'poor') {
    issues.push('Taxa de conversão muito baixa');
    recommendations.push('Revisar qualificação de leads e processo de vendas');
  }

  if (performance.speed === 'slow') {
    issues.push('Deals envelhecendo no pipeline');
    recommendations.push('Implementar follow-up mais frequente e definir SLAs por etapa');
  }

  if (performance.volume === 'low') {
    issues.push('Volume de deals insuficiente');
    recommendations.push('Intensificar atividades de prospecção e geração de leads');
  }

  if (metric.totalDeals > 0 && metric.totalValue / metric.totalDeals < 5000) {
    issues.push('Ticket médio baixo');
    recommendations.push('Focar em deals de maior valor e upselling');
  }

  if (metric.averageAge > 90) {
    issues.push('Ciclo de vendas muito longo');
    recommendations.push('Analisar gargalos no processo e otimizar etapas');
  }

  return { issues, recommendations };
};

/**
 * Enhanced pipeline metrics hook with health analysis and performance insights
 */
export function usePipelineMetrics(config: PipelineMetricsConfig = {}) {
  const {
    timeRange = '30d',
    includeHealthAnalysis = true,
    includeBottlenecks = true,
    includePredictions = false,
    autoRefresh = true,
    refreshInterval = 5 * 60 * 1000 // 5 minutes
  } = config;

  // Fetch dashboard data for pipeline metrics
  const { data: dashboardData, loading: dashboardLoading, error: dashboardError, refetch: refetchDashboard } = useMCPTool<DashboardData>(
    'get_dashboard_data',
    { timeRange, includeAnalytics: true },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? refreshInterval : undefined,
      enableCache: true,
      onSuccess: (data) => {
        console.log('[usePipelineMetrics] Dashboard data updated:', data.pipelineMetrics?.length);
      }
    }
  );

  // Fetch additional pipeline data
  const { data: pipelineData, loading: pipelineLoading, error: pipelineError } = useMCPResource<{ pipelines: Pipeline[] }>(
    'pipedrive://pipelines/all',
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? refreshInterval * 2 : undefined, // Less frequent for reference data
      enableCache: true,
      onSuccess: (data) => {
        console.log('[usePipelineMetrics] Pipeline data updated:', data.pipelines?.length);
      }
    }
  );

  // Enhanced pipeline metrics with health analysis
  const enhancedMetrics = useMemo<EnhancedPipelineMetric[]>(() => {
    if (!dashboardData?.pipelineMetrics || dashboardData.pipelineMetrics.length === 0) return [];

    const metrics = dashboardData.pipelineMetrics;

    // Calculate averages for relative scoring
    const averages = {
      deals: metrics.reduce((sum, m) => sum + m.totalDeals, 0) / metrics.length,
      value: metrics.reduce((sum, m) => sum + m.totalValue, 0) / metrics.length,
      age: metrics.reduce((sum, m) => sum + m.averageAge, 0) / metrics.length,
      conversion: metrics.reduce((sum, m) => sum + m.conversionRate, 0) / metrics.length
    };

    return metrics.map((metric) => {
      const healthScore = calculatePipelineHealth(metric, averages);
      const healthStatus = getHealthStatus(healthScore);
      const performance = categorizePerformance(metric, averages);
      const { issues, recommendations } = analyzeIssuesAndRecommendations(metric, performance);

      // Calculate additional metrics
      const efficiency = Math.round((metric.conversionRate * 100) / Math.max(metric.averageAge / 30, 1));
      const velocity = metric.totalDeals / Math.max(metric.averageAge, 1);
      const stagnationRisk = Math.min(metric.averageAge / 90, 1);

      // Trend analysis (simplified - could be enhanced with historical data)
      const trend = {
        direction: metric.conversionRate > averages.conversion * 1.1 ? 'up' as const :
                   metric.conversionRate < averages.conversion * 0.9 ? 'down' as const : 'stable' as const,
        strength: Math.abs(metric.conversionRate - averages.conversion) / averages.conversion,
        description: metric.conversionRate > averages.conversion * 1.1 ? 'Performance acima da média' :
                     metric.conversionRate < averages.conversion * 0.9 ? 'Performance abaixo da média' : 'Performance estável'
      };

      return {
        ...metric,
        healthScore,
        healthStatus,
        efficiency,
        velocity,
        stagnationRisk,
        trend,
        performance,
        issues,
        recommendations,
        relativeTo: {
          avgConversion: metric.conversionRate / averages.conversion,
          avgValue: metric.totalValue / averages.value,
          avgAge: averages.age / metric.averageAge
        }
      };
    }).sort((a, b) => b.healthScore - a.healthScore);
  }, [dashboardData?.pipelineMetrics]);

  // Pipeline health summary
  const healthSummary = useMemo<PipelineHealthSummary | null>(() => {
    if (enhancedMetrics.length === 0) return null;

    const totalPipelines = enhancedMetrics.length;
    const healthyPipelines = enhancedMetrics.filter(p => p.healthScore >= 6).length;
    const criticalPipelines = enhancedMetrics.filter(p => p.healthScore < 4).length;
    const averageHealthScore = enhancedMetrics.reduce((sum, p) => sum + p.healthScore, 0) / totalPipelines;

    const totalDeals = enhancedMetrics.reduce((sum, p) => sum + p.totalDeals, 0);
    const totalValue = enhancedMetrics.reduce((sum, p) => sum + p.totalValue, 0);
    const overallConversionRate = enhancedMetrics.reduce((sum, p) => sum + p.conversionRate, 0) / totalPipelines;
    const averageAge = enhancedMetrics.reduce((sum, p) => sum + p.averageAge, 0) / totalPipelines;

    // Distribution by health status
    const distribution = {
      excellent: enhancedMetrics.filter(p => p.healthStatus === 'excellent').length,
      good: enhancedMetrics.filter(p => p.healthStatus === 'good').length,
      average: enhancedMetrics.filter(p => p.healthStatus === 'average').length,
      poor: enhancedMetrics.filter(p => p.healthStatus === 'poor').length,
      critical: enhancedMetrics.filter(p => p.healthStatus === 'critical').length
    };

    // Trend distribution
    const trends = {
      improving: enhancedMetrics.filter(p => p.trend.direction === 'up').length,
      declining: enhancedMetrics.filter(p => p.trend.direction === 'down').length,
      stable: enhancedMetrics.filter(p => p.trend.direction === 'stable').length
    };

    // Top and bottom performers
    const topPerformers = enhancedMetrics
      .filter(p => p.healthScore >= 7)
      .slice(0, 3);

    const bottomPerformers = enhancedMetrics
      .filter(p => p.healthScore < 5)
      .sort((a, b) => a.healthScore - b.healthScore)
      .slice(0, 3);

    const needsAttention = enhancedMetrics
      .filter(p => p.issues.length > 0 || p.healthScore < 6)
      .slice(0, 5);

    return {
      totalPipelines,
      healthyPipelines,
      criticalPipelines,
      averageHealthScore,
      totalDeals,
      totalValue,
      overallConversionRate,
      averageAge,
      distribution,
      trends,
      topPerformers,
      bottomPerformers,
      needsAttention
    };
  }, [enhancedMetrics]);

  // Categorized pipelines
  const categorizedPipelines = useMemo(() => {
    return {
      all: enhancedMetrics,
      healthy: enhancedMetrics.filter(p => p.healthScore >= 6),
      critical: enhancedMetrics.filter(p => p.healthScore < 4),
      highValue: enhancedMetrics.filter(p => p.performance.value === 'high'),
      lowPerforming: enhancedMetrics.filter(p => p.healthStatus === 'poor' || p.healthStatus === 'critical'),
      fastMoving: enhancedMetrics.filter(p => p.performance.speed === 'fast'),
      slowMoving: enhancedMetrics.filter(p => p.performance.speed === 'slow'),
      highVolume: enhancedMetrics.filter(p => p.performance.volume === 'high'),
      needsImprovement: enhancedMetrics.filter(p => p.issues.length > 0)
    };
  }, [enhancedMetrics]);

  // Performance insights and alerts
  const insights = useMemo(() => {
    const alerts: string[] = [];
    const opportunities: string[] = [];

    if (healthSummary) {
      // Critical alerts
      if (healthSummary.criticalPipelines > 0) {
        alerts.push(`${healthSummary.criticalPipelines} pipeline(s) em estado crítico requer(em) atenção imediata`);
      }

      if (healthSummary.averageHealthScore < 5) {
        alerts.push('Saúde média dos pipelines está abaixo do esperado');
      }

      // Opportunities
      if (healthSummary.topPerformers.length > 0) {
        const bestPipeline = healthSummary.topPerformers[0];
        opportunities.push(`Pipeline "${bestPipeline.pipelineName}" está performando excepcionalmente bem (${bestPipeline.healthScore.toFixed(1)}/10)`);
      }

      const fastMovingPipelines = categorizedPipelines.fastMoving.length;
      if (fastMovingPipelines > 0) {
        opportunities.push(`${fastMovingPipelines} pipeline(s) com ciclo de vendas otimizado podem servir como modelo`);
      }
    }

    return { alerts, opportunities };
  }, [healthSummary, categorizedPipelines]);

  // Formatted metrics for display
  const formattedMetrics = useMemo(() => {
    return enhancedMetrics.map(metric => ({
      ...metric,
      formattedValue: formatters.currency(metric.totalValue),
      formattedConversion: formatters.percent(metric.conversionRate * 100),
      formattedAge: `${metric.averageAge} dias`,
      formattedVelocity: `${metric.velocity.toFixed(1)} deals/dia`,
      formattedEfficiency: `${metric.efficiency}%`,
      healthScoreFormatted: `${metric.healthScore.toFixed(1)}/10`
    }));
  }, [enhancedMetrics]);

  const loading = dashboardLoading || pipelineLoading;
  const error = dashboardError || pipelineError;

  return {
    // Core data
    metrics: formattedMetrics,
    categorizedMetrics: categorizedPipelines,
    summary: healthSummary,
    insights,

    // Reference data
    allPipelines: pipelineData?.pipelines || [],

    // State
    loading,
    error,
    lastFetch: dashboardData ? new Date() : null,

    // Actions
    refresh: () => {
      refetchDashboard();
    },

    // Utilities
    getMetricById: (pipelineId: number) => formattedMetrics.find(m => m.pipelineId === pipelineId),
    getHealthStatus: (pipelineId: number) => {
      const metric = formattedMetrics.find(m => m.pipelineId === pipelineId);
      return metric?.healthStatus || null;
    },
    getRecommendations: (pipelineId: number) => {
      const metric = formattedMetrics.find(m => m.pipelineId === pipelineId);
      return metric?.recommendations || [];
    }
  };
}