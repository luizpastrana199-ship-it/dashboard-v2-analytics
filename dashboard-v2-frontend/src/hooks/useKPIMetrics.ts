/**
 * KPI Metrics Hook
 * Specialized hook for real-time KPI calculations and formatting
 */

import { useMemo } from 'react';
import { useMCPTool } from './useMCPData';
import { formatters } from '@/lib/utils';
import type { KPI, DashboardData } from '@/types/mcp-types';

export interface KPIMetricsConfig {
  timeRange?: '7d' | '30d' | '90d' | '1y';
  includeComparison?: boolean;
  includeTrends?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export interface EnhancedKPI extends KPI {
  id: string;
  category: 'revenue' | 'performance' | 'activity' | 'pipeline';
  priority: 'high' | 'medium' | 'low';
  displayOrder: number;
  description?: string;
  target?: number;
  targetProgress?: number;
  isHealthy?: boolean;
  icon?: string;
}

// KPI configuration with metadata
const KPI_CONFIGS = {
  'Receita Total': {
    category: 'revenue' as const,
    priority: 'high' as const,
    displayOrder: 1,
    description: 'Receita total de vendas no período',
    icon: 'DollarSign',
    healthThreshold: { min: 50000, max: 1000000 }
  },
  'Total Revenue': {
    category: 'revenue' as const,
    priority: 'high' as const,
    displayOrder: 1,
    description: 'Total sales revenue for the period',
    icon: 'DollarSign',
    healthThreshold: { min: 50000, max: 1000000 }
  },
  'Valor Médio Deal': {
    category: 'revenue' as const,
    priority: 'medium' as const,
    displayOrder: 2,
    description: 'Valor médio por deal fechado',
    icon: 'Target',
    healthThreshold: { min: 5000, max: 50000 }
  },
  'Average Deal Value': {
    category: 'revenue' as const,
    priority: 'medium' as const,
    displayOrder: 2,
    description: 'Average value per closed deal',
    icon: 'Target',
    healthThreshold: { min: 5000, max: 50000 }
  },
  'Taxa de Conversão': {
    category: 'performance' as const,
    priority: 'high' as const,
    displayOrder: 3,
    description: 'Percentual de deals convertidos',
    icon: 'TrendingUp',
    target: 25, // 25% target
    healthThreshold: { min: 15, max: 100 }
  },
  'Conversion Rate': {
    category: 'performance' as const,
    priority: 'high' as const,
    displayOrder: 3,
    description: 'Percentage of converted deals',
    icon: 'TrendingUp',
    target: 25,
    healthThreshold: { min: 15, max: 100 }
  },
  'Win Rate': {
    category: 'performance' as const,
    priority: 'high' as const,
    displayOrder: 3,
    description: 'Deal win rate percentage',
    icon: 'TrendingUp',
    target: 30,
    healthThreshold: { min: 20, max: 100 }
  },
  'Deals Ativos': {
    category: 'activity' as const,
    priority: 'medium' as const,
    displayOrder: 4,
    description: 'Número de deals ativos no pipeline',
    icon: 'Users',
    healthThreshold: { min: 10, max: 1000 }
  },
  'Active Deals': {
    category: 'activity' as const,
    priority: 'medium' as const,
    displayOrder: 4,
    description: 'Number of active deals in pipeline',
    icon: 'Users',
    healthThreshold: { min: 10, max: 1000 }
  },
  'Tempo Médio Pipeline': {
    category: 'pipeline' as const,
    priority: 'medium' as const,
    displayOrder: 5,
    description: 'Tempo médio no pipeline (dias)',
    icon: 'Clock',
    target: 45, // 45 days target
    healthThreshold: { min: 0, max: 90 }
  },
  'Average Pipeline Time': {
    category: 'pipeline' as const,
    priority: 'medium' as const,
    displayOrder: 5,
    description: 'Average time in pipeline (days)',
    icon: 'Clock',
    target: 45,
    healthThreshold: { min: 0, max: 90 }
  },
  'Valor Pipeline': {
    category: 'pipeline' as const,
    priority: 'high' as const,
    displayOrder: 6,
    description: 'Valor total do pipeline ativo',
    icon: 'BarChart3',
    healthThreshold: { min: 100000, max: 5000000 }
  },
  'Pipeline Value': {
    category: 'pipeline' as const,
    priority: 'high' as const,
    displayOrder: 6,
    description: 'Total active pipeline value',
    icon: 'BarChart3',
    healthThreshold: { min: 100000, max: 5000000 }
  }
};

/**
 * Enhanced KPI metrics hook with formatting, categorization, and health indicators
 */
export function useKPIMetrics(config: KPIMetricsConfig = {}) {
  const {
    timeRange = '30d',
    includeComparison = true,
    includeTrends = true,
    autoRefresh = true,
    refreshInterval = 3 * 60 * 1000 // 3 minutes
  } = config;

  // Fetch KPI data using MCP
  const { data: kpiData, loading, error, refetch, lastFetch, isStale } = useMCPTool<KPI[]>(
    'get_kpi_summary',
    { timeRange, includeComparison, includeTrends },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? refreshInterval : undefined,
      enableCache: true,
      onSuccess: (kpis) => {
        console.log('[useKPIMetrics] KPIs updated:', kpis.length);
      }
    }
  );

  // Enhanced KPIs with metadata and calculations
  const enhancedKPIs = useMemo<EnhancedKPI[]>(() => {
    if (!kpiData) return [];

    return kpiData.map((kpi, index) => {
      const config = KPI_CONFIGS[kpi.name as keyof typeof KPI_CONFIGS];

      if (!config) {
        // Default configuration for unknown KPIs
        return {
          ...kpi,
          id: `kpi-${index}`,
          category: 'performance' as const,
          priority: 'medium' as const,
          displayOrder: 100 + index,
          isHealthy: true
        };
      }

      // Calculate health status
      const numValue = typeof kpi.value === 'number' ? kpi.value : parseFloat(kpi.value.toString());
      const isHealthy = config.healthThreshold ?
        numValue >= config.healthThreshold.min && numValue <= config.healthThreshold.max :
        true;

      // Calculate target progress
      let targetProgress: number | undefined;
      if ((config as any).target && typeof kpi.value === 'number') {
        if (kpi.format === 'percentage') {
          targetProgress = (kpi.value / (config as any).target) * 100;
        } else {
          targetProgress = Math.min((kpi.value / (config as any).target) * 100, 100);
        }
      }

      return {
        ...kpi,
        id: `kpi-${kpi.name.replace(/\s+/g, '-').toLowerCase()}`,
        category: config.category,
        priority: config.priority,
        displayOrder: config.displayOrder,
        description: config.description,
        target: (config as any).target,
        targetProgress,
        isHealthy,
        icon: config.icon
      };
    }).sort((a, b) => {
      // Sort by priority first, then display order
      const priorityOrder = { high: 1, medium: 2, low: 3 };
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return a.displayOrder - b.displayOrder;
    });
  }, [kpiData]);

  // Categorized KPIs
  const categorizedKPIs = useMemo(() => {
    const categories = {
      all: enhancedKPIs,
      revenue: enhancedKPIs.filter(kpi => kpi.category === 'revenue'),
      performance: enhancedKPIs.filter(kpi => kpi.category === 'performance'),
      activity: enhancedKPIs.filter(kpi => kpi.category === 'activity'),
      pipeline: enhancedKPIs.filter(kpi => kpi.category === 'pipeline')
    };

    return categories;
  }, [enhancedKPIs]);

  // KPI summary statistics
  const kpiSummary = useMemo(() => {
    if (enhancedKPIs.length === 0) return null;

    const totalKPIs = enhancedKPIs.length;
    const healthyKPIs = enhancedKPIs.filter(kpi => kpi.isHealthy).length;
    const unhealthyKPIs = totalKPIs - healthyKPIs;
    const healthPercentage = (healthyKPIs / totalKPIs) * 100;

    // Count by category
    const categoryCounts = {
      revenue: categorizedKPIs.revenue.length,
      performance: categorizedKPIs.performance.length,
      activity: categorizedKPIs.activity.length,
      pipeline: categorizedKPIs.pipeline.length
    };

    // Count by priority
    const priorityCounts = {
      high: enhancedKPIs.filter(kpi => kpi.priority === 'high').length,
      medium: enhancedKPIs.filter(kpi => kpi.priority === 'medium').length,
      low: enhancedKPIs.filter(kpi => kpi.priority === 'low').length
    };

    // Count trending KPIs
    const trendingUp = enhancedKPIs.filter(kpi => kpi.trend === 'up').length;
    const trendingDown = enhancedKPIs.filter(kpi => kpi.trend === 'down').length;
    const stable = enhancedKPIs.filter(kpi => kpi.trend === 'stable').length;

    return {
      totalKPIs,
      healthyKPIs,
      unhealthyKPIs,
      healthPercentage,
      categoryCounts,
      priorityCounts,
      trends: { up: trendingUp, down: trendingDown, stable }
    };
  }, [enhancedKPIs, categorizedKPIs]);

  // Top performing and underperforming KPIs
  const performanceInsights = useMemo(() => {
    const topPerformers = enhancedKPIs
      .filter(kpi => kpi.trend === 'up' && kpi.isHealthy)
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      })
      .slice(0, 3);

    const underperformers = enhancedKPIs
      .filter(kpi => !kpi.isHealthy || kpi.trend === 'down')
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      })
      .slice(0, 3);

    const needsAttention = enhancedKPIs
      .filter(kpi => kpi.priority === 'high' && !kpi.isHealthy)
      .slice(0, 5);

    return {
      topPerformers,
      underperformers,
      needsAttention
    };
  }, [enhancedKPIs]);

  // Formatted display values
  const formattedKPIs = useMemo(() => {
    return enhancedKPIs.map(kpi => ({
      ...kpi,
      displayValue: (() => {
        if (typeof kpi.value === 'string') return kpi.value;

        switch (kpi.format) {
          case 'currency':
            return formatters.currency(kpi.value);
          case 'percentage':
            return formatters.percent(kpi.value);
          case 'number':
            return formatters.number(kpi.value);
          default:
            return kpi.value.toString();
        }
      })(),
      displayChange: kpi.change !== undefined ? (() => {
        const changeValue = Math.abs(kpi.change);
        const prefix = kpi.change > 0 ? '+' : '-';

        if (kpi.changeType === 'percentage') {
          return `${prefix}${formatters.percent(changeValue)}`;
        } else {
          return `${prefix}${formatters.number(changeValue)}`;
        }
      })() : undefined,
      displayPreviousValue: kpi.previousValue !== undefined ? (() => {
        if (typeof kpi.previousValue === 'string') return kpi.previousValue;

        switch (kpi.format) {
          case 'currency':
            return formatters.currency(kpi.previousValue);
          case 'percentage':
            return formatters.percent(kpi.previousValue);
          case 'number':
            return formatters.number(kpi.previousValue);
          default:
            return kpi.previousValue.toString();
        }
      })() : undefined
    }));
  }, [enhancedKPIs]);

  return {
    // Core data
    kpis: formattedKPIs,
    categorizedKPIs: {
      ...categorizedKPIs,
      revenue: categorizedKPIs.revenue.map(kpi => formattedKPIs.find(f => f.id === kpi.id)!),
      performance: categorizedKPIs.performance.map(kpi => formattedKPIs.find(f => f.id === kpi.id)!),
      activity: categorizedKPIs.activity.map(kpi => formattedKPIs.find(f => f.id === kpi.id)!),
      pipeline: categorizedKPIs.pipeline.map(kpi => formattedKPIs.find(f => f.id === kpi.id)!)
    },

    // Summary and insights
    summary: kpiSummary,
    insights: performanceInsights,

    // State
    loading,
    error,
    lastFetch,
    isStale,

    // Actions
    refresh: refetch,

    // Utilities
    getKPIById: (id: string) => formattedKPIs.find(kpi => kpi.id === id),
    getKPIsByCategory: (category: keyof typeof categorizedKPIs) => categorizedKPIs[category],
    getKPIsByPriority: (priority: 'high' | 'medium' | 'low') =>
      formattedKPIs.filter(kpi => kpi.priority === priority)
  };
}