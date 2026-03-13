/**
 * Analytics-specific MCP hooks
 * Performance metrics, insights, and analytics data
 */
import { useMCPResource, useMCPBatch, useMCPTool } from './useMCPData';
import type {
  KPI,
  MCPPerformanceMetrics
} from '../types/mcp-types';

/**
 * Hook for comprehensive analytics dashboard
 */
export function useAnalyticsDashboard(
  timeRange: '7d' | '30d' | '90d' | '1y' = '30d',
  options: {
    autoRefresh?: boolean;
    includeForecasts?: boolean;
    includeComparisons?: boolean;
  } = {}
) {
  const {
    autoRefresh = true,
    includeForecasts = true,
    includeComparisons = true
  } = options;

  const calls = [
    {
      type: 'resource' as const,
      name: 'analytics://kpis/current'
    },
    {
      type: 'resource' as const,
      name: 'analytics://insights/trends'
    },
    {
      type: 'resource' as const,
      name: 'analytics://metrics/performance'
    },
    ...(includeForecasts ? [{
      type: 'resource' as const,
      name: 'analytics://forecasts/revenue'
    }] : [])
  ];

  return useMCPBatch(calls, {
    autoFetch: true,
    onSuccess: (results) => {
      const [kpis, insights, performance, forecasts] = results;

      console.log('[useAnalyticsDashboard] Analytics dashboard loaded:', {
        kpis: !!kpis,
        insights: !!insights,
        performance: !!performance,
        forecasts: includeForecasts ? !!forecasts : 'skipped',
        timeRange
      });

      // Log key metrics if available
      if (kpis?.kpis) {
        const totalRevenue = kpis.kpis.find((kpi: KPI) => kpi.name.toLowerCase().includes('revenue'));
        if (totalRevenue) {
          console.log('[useAnalyticsDashboard] Current revenue:', totalRevenue.value);
        }
      }
    }
  });
}

/**
 * Hook for real-time KPI monitoring
 */
export function useRealTimeKPIs(
  refreshInterval = 30000, // 30 seconds
  options: {
    alertThresholds?: Record<string, number>;
    enableAlerts?: boolean;
  } = {}
) {
  const { alertThresholds = {}, enableAlerts = true } = options;

  const kpis = useMCPResource<{ kpis: KPI[] }>(
    'analytics://kpis/current',
    {
      autoFetch: true,
      refetchInterval: refreshInterval,
      onSuccess: (data) => {
        if (enableAlerts && data.kpis) {
          // Check for threshold violations
          data.kpis.forEach((kpi) => {
            const threshold = alertThresholds[kpi.name];
            if (threshold && typeof kpi.value === 'number' && kpi.value < threshold) {
              console.warn(`[useRealTimeKPIs] KPI Alert: ${kpi.name} (${kpi.value}) below threshold (${threshold})`);
            }
          });
        }

        console.log('[useRealTimeKPIs] KPIs updated:', data.kpis.length);
      }
    }
  );

  return {
    kpis: kpis.data?.kpis || [],
    loading: kpis.loading,
    error: kpis.error,
    lastUpdate: kpis.lastFetch,
    refresh: kpis.refetch,

    // Utility functions
    getKPI: (name: string) => kpis.data?.kpis.find(k => k.name === name),
    getKPIsByTrend: (trend: 'up' | 'down' | 'stable') =>
      kpis.data?.kpis.filter(k => k.trend === trend) || [],
    getCriticalKPIs: () => {
      if (!kpis.data?.kpis) return [];
      return kpis.data.kpis.filter(kpi => {
        const threshold = alertThresholds[kpi.name];
        return threshold && typeof kpi.value === 'number' && kpi.value < threshold;
      });
    }
  };
}

/**
 * Hook for performance insights and trends
 */
export function usePerformanceInsights(
  options: {
    autoRefresh?: boolean;
    refreshInterval?: number;
    includeDetailed?: boolean;
  } = {}
) {
  const {
    autoRefresh = true,
    refreshInterval = 10 * 60 * 1000, // 10 minutes
    includeDetailed = true
  } = options;

  return useMCPResource<any>(
    'analytics://insights/trends',
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? refreshInterval : undefined,
      onSuccess: (insights) => {
        console.log('[usePerformanceInsights] Performance insights updated');

        // Log key trends if available
        if (insights.trends) {
          const positiveTrends = insights.trends.filter((t: any) => t.direction === 'up').length;
          const negativeTrends = insights.trends.filter((t: any) => t.direction === 'down').length;
          console.log('[usePerformanceInsights] Trends summary:', { positive: positiveTrends, negative: negativeTrends });
        }
      }
    }
  );
}

/**
 * Hook for performance metrics
 */
export function usePerformanceMetrics(
  options: {
    includeComparisons?: boolean;
    timeRange?: '7d' | '30d' | '90d' | '1y';
  } = {}
) {
  const { includeComparisons = true, timeRange = '30d' } = options;

  return useMCPResource<any>(
    'analytics://metrics/performance',
    {
      autoFetch: true,
      refetchInterval: 5 * 60 * 1000, // 5 minutes
      onSuccess: (metrics) => {
        console.log('[usePerformanceMetrics] Performance metrics updated');
      }
    }
  );
}

/**
 * Hook for revenue forecasting
 */
export function useRevenueForecastAnalytics(
  options: {
    autoRefresh?: boolean;
    confidenceLevel?: number;
  } = {}
) {
  const { autoRefresh = false, confidenceLevel = 0.8 } = options;

  return useMCPResource<any>(
    'analytics://forecasts/revenue',
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 30 * 60 * 1000 : undefined, // 30 minutes
      onSuccess: (forecast) => {
        console.log('[useRevenueForecastAnalytics] Revenue forecast updated');

        // Log forecast confidence if available
        if (forecast.confidence) {
          console.log('[useRevenueForecastAnalytics] Forecast confidence:', forecast.confidence);
        }
      }
    }
  );
}

/**
 * Hook for MCP client performance analytics
 */
export function useMCPPerformanceAnalytics() {
  const [metrics, setMetrics] = React.useState<MCPPerformanceMetrics>({
    toolCalls: {
      total: 0,
      successful: 0,
      failed: 0,
      averageResponseTime: 0
    },
    resources: {
      total: 0,
      cached: 0,
      fresh: 0,
      averageResponseTime: 0
    },
    prompts: {
      total: 0,
      successful: 0,
      failed: 0,
      averageResponseTime: 0
    },
    cacheStats: {
      size: 0,
      hitRate: 0,
      entries: []
    }
  });

  // This would be implemented to track MCP client performance
  // For now, returning mock data structure
  React.useEffect(() => {
    const interval = setInterval(() => {
      // In a real implementation, this would gather actual metrics from the MCP client
      setMetrics(prev => ({
        ...prev,
        toolCalls: {
          ...prev.toolCalls,
          total: prev.toolCalls.total + Math.floor(Math.random() * 3)
        }
      }));
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  return {
    metrics,
    getSuccessRate: () => {
      const total = metrics.toolCalls.total + metrics.resources.total + metrics.prompts.total;
      const successful = metrics.toolCalls.successful + metrics.resources.total - metrics.resources.cached + metrics.prompts.successful;
      return total > 0 ? (successful / total) * 100 : 0;
    },
    getCacheHitRate: () => metrics.cacheStats.hitRate,
    getAverageResponseTime: () => {
      const totalCalls = metrics.toolCalls.total + metrics.resources.total + metrics.prompts.total;
      const totalTime = metrics.toolCalls.averageResponseTime + metrics.resources.averageResponseTime + metrics.prompts.averageResponseTime;
      return totalCalls > 0 ? totalTime / totalCalls : 0;
    }
  };
}

/**
 * Hook for comparative analytics
 */
export function useComparativeAnalytics(
  currentPeriod: '7d' | '30d' | '90d' | '1y' = '30d',
  comparePeriod: '7d' | '30d' | '90d' | '1y' = '30d',
  options: {
    autoRefresh?: boolean;
  } = {}
) {
  const { autoRefresh = false } = options;

  // Get current period analytics
  const current = useAnalyticsDashboard(currentPeriod, {
    autoRefresh,
    includeForecasts: false,
    includeComparisons: false
  });

  // Get comparison period analytics (in a real implementation, this would be a separate call)
  const comparison = useAnalyticsDashboard(comparePeriod, {
    autoRefresh: false,
    includeForecasts: false,
    includeComparisons: false
  });

  // Calculate comparison metrics
  const comparisonMetrics = React.useMemo(() => {
    if (!current.data?.[0]?.kpis || !comparison.data?.[0]?.kpis) {
      return null;
    }

    const currentKPIs = current.data[0].kpis;
    const comparisonKPIs = comparison.data[0].kpis;

    return currentKPIs.map((currentKPI: KPI) => {
      const comparisonKPI = comparisonKPIs.find((k: KPI) => k.name === currentKPI.name);

      if (comparisonKPI && typeof currentKPI.value === 'number' && typeof comparisonKPI.value === 'number') {
        const change = currentKPI.value - comparisonKPI.value;
        const percentageChange = comparisonKPI.value !== 0 ? (change / comparisonKPI.value) * 100 : 0;

        return {
          name: currentKPI.name,
          current: currentKPI.value,
          previous: comparisonKPI.value,
          change,
          percentageChange,
          trend: change > 0 ? 'up' : change < 0 ? 'down' : 'stable'
        };
      }

      return {
        name: currentKPI.name,
        current: currentKPI.value,
        previous: comparisonKPI?.value || 0,
        change: 0,
        percentageChange: 0,
        trend: 'stable' as const
      };
    });
  }, [current.data, comparison.data]);

  return {
    current: current.data,
    comparison: comparison.data,
    comparisonMetrics,
    loading: current.loading || comparison.loading,
    error: current.error || comparison.error,
    refresh: () => {
      current.refetch();
      comparison.refetch();
    },

    // Utility functions
    getBiggestGains: () => comparisonMetrics?.filter(m => m.percentageChange > 10).sort((a, b) => b.percentageChange - a.percentageChange) || [],
    getBiggestDeclines: () => comparisonMetrics?.filter(m => m.percentageChange < -5).sort((a, b) => a.percentageChange - b.percentageChange) || [],
    getStableMetrics: () => comparisonMetrics?.filter(m => Math.abs(m.percentageChange) <= 5) || []
  };
}

/**
 * Hook for analytics alerts and notifications
 */
export function useAnalyticsAlerts(
  alertConfig: {
    kpiThresholds?: Record<string, { min?: number; max?: number }>;
    trendsToWatch?: string[];
    enableNotifications?: boolean;
  } = {}
) {
  const {
    kpiThresholds = {},
    trendsToWatch = [],
    enableNotifications = true
  } = alertConfig;

  const kpis = useRealTimeKPIs(60000); // Check every minute
  const insights = usePerformanceInsights({ refreshInterval: 5 * 60 * 1000 });

  const [alerts, setAlerts] = React.useState<Array<{
    id: string;
    type: 'kpi' | 'trend' | 'performance';
    severity: 'low' | 'medium' | 'high';
    message: string;
    timestamp: Date;
    acknowledged: boolean;
  }>>([]);

  // Check for KPI threshold violations
  React.useEffect(() => {
    if (kpis.kpis.length > 0) {
      kpis.kpis.forEach(kpi => {
        const thresholds = kpiThresholds[kpi.name];
        if (thresholds && typeof kpi.value === 'number') {
          if (thresholds.min && kpi.value < thresholds.min) {
            setAlerts(prev => [...prev.filter(a => a.id !== `kpi-${kpi.name}-min`), {
              id: `kpi-${kpi.name}-min`,
              type: 'kpi',
              severity: 'high',
              message: `${kpi.name} (${kpi.value}) is below minimum threshold (${thresholds.min})`,
              timestamp: new Date(),
              acknowledged: false
            }]);
          }

          if (thresholds.max && kpi.value > thresholds.max) {
            setAlerts(prev => [...prev.filter(a => a.id !== `kpi-${kpi.name}-max`), {
              id: `kpi-${kpi.name}-max`,
              type: 'kpi',
              severity: 'medium',
              message: `${kpi.name} (${kpi.value}) is above maximum threshold (${thresholds.max})`,
              timestamp: new Date(),
              acknowledged: false
            }]);
          }
        }
      });
    }
  }, [kpis.kpis, kpiThresholds]);

  const acknowledgeAlert = (alertId: string) => {
    setAlerts(prev =>
      prev.map(alert =>
        alert.id === alertId ? { ...alert, acknowledged: true } : alert
      )
    );
  };

  const clearAlert = (alertId: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  const clearAllAlerts = () => {
    setAlerts([]);
  };

  return {
    alerts,
    unacknowledgedAlerts: alerts.filter(a => !a.acknowledged),
    highSeverityAlerts: alerts.filter(a => a.severity === 'high'),
    acknowledgeAlert,
    clearAlert,
    clearAllAlerts,
    hasUnacknowledgedAlerts: alerts.some(a => !a.acknowledged),
    alertCounts: {
      total: alerts.length,
      unacknowledged: alerts.filter(a => !a.acknowledged).length,
      high: alerts.filter(a => a.severity === 'high').length,
      medium: alerts.filter(a => a.severity === 'medium').length,
      low: alerts.filter(a => a.severity === 'low').length
    }
  };
}

// Import React for hooks
import React from 'react';