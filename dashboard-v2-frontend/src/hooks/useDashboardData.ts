/**
 * Dashboard-specific MCP hooks
 * Specialized hooks for dashboard data and KPIs
 */
import { useMCPTool, useMCPResource, useMCPBatch } from './useMCPData';
import type {
  DashboardData,
  DashboardDataRequest,
  KPI,
  Deal,
  Pipeline
} from '../types/mcp-types';

/**
 * Hook for comprehensive dashboard data
 */
export function useDashboardData(
  request: DashboardDataRequest = { timeRange: '30d' },
  options: {
    autoRefresh?: boolean;
    refreshInterval?: number;
    includeAnalytics?: boolean;
    includeRecommendations?: boolean;
  } = {}
) {
  const {
    autoRefresh = true,
    refreshInterval = 5 * 60 * 1000, // 5 minutes
    includeAnalytics = true,
    includeRecommendations = false
  } = options;

  const enhancedRequest = {
    ...request,
    includeAnalytics,
    includeRecommendations
  };

  return useMCPTool<DashboardData>(
    'get_dashboard_data',
    enhancedRequest,
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? refreshInterval : undefined,
      enableCache: true,
      onSuccess: (data) => {
        console.log('[useDashboardData] Dashboard data updated:', {
          kpis: data.kpis?.length,
          totalDeals: data.dealsOverview?.total,
          recentActivities: data.recentActivity?.length,
          hasAIInsights: !!data.aiInsights
        });
      },
      onError: (error) => {
        console.error('[useDashboardData] Failed to fetch dashboard data:', error);
      }
    }
  );
}

/**
 * Hook for KPI summary with comparison
 */
export function useKPISummary(
  timeRange: '7d' | '30d' | '90d' | '1y' = '30d',
  includeComparison = true
) {
  return useMCPTool<KPI[]>(
    'get_kpi_summary',
    { timeRange, includeComparison },
    {
      autoFetch: true,
      refetchInterval: 3 * 60 * 1000, // 3 minutes
      enableCache: true,
      onSuccess: (kpis) => {
        console.log('[useKPISummary] KPIs updated:', kpis.length);
      }
    }
  );
}

/**
 * Hook for recent activity feed
 */
export function useRecentActivity(
  limit = 20,
  includeAIInsights = false,
  autoRefresh = true
) {
  return useMCPTool<any[]>(
    'get_recent_activity',
    { limit, includeAIInsights },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 2 * 60 * 1000 : undefined, // 2 minutes
      enableCache: true,
      onSuccess: (activities) => {
        console.log('[useRecentActivity] Activities updated:', activities.length);
      }
    }
  );
}

/**
 * Hook for deal insights with AI analysis
 */
export function useDealInsights(
  dealId: number | null,
  options: {
    includeHistorical?: boolean;
    includePrediction?: boolean;
    enabled?: boolean;
  } = {}
) {
  const {
    includeHistorical = true,
    includePrediction = true,
    enabled = true
  } = options;

  return useMCPTool<any>(
    'get_deal_insights',
    { dealId, includeHistorical, includePrediction },
    {
      autoFetch: enabled && dealId !== null,
      enableCache: true,
      onSuccess: (insights) => {
        console.log('[useDealInsights] Deal insights updated for deal:', dealId);
      }
    }
  );
}

/**
 * Hook for active deals from resources
 */
export function useActiveDeals(autoRefresh = false) {
  return useMCPResource<{ deals: Deal[] }>(
    'pipedrive://deals/active',
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 5 * 60 * 1000 : undefined, // 5 minutes
      enableCache: true,
      onSuccess: (data) => {
        console.log('[useActiveDeals] Active deals updated:', data.deals?.length);
      }
    }
  );
}

/**
 * Hook for all pipelines
 */
export function usePipelines() {
  return useMCPResource<{ pipelines: Pipeline[] }>(
    'pipedrive://pipelines/all',
    {
      autoFetch: true,
      enableCache: true,
      onSuccess: (data) => {
        console.log('[usePipelines] Pipelines updated:', data.pipelines?.length);
      }
    }
  );
}

/**
 * Hook for analytics KPIs
 */
export function useAnalyticsKPIs(autoRefresh = true) {
  return useMCPResource<{ kpis: KPI[] }>(
    'analytics://kpis/current',
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 5 * 60 * 1000 : undefined, // 5 minutes
      enableCache: true,
      onSuccess: (data) => {
        console.log('[useAnalyticsKPIs] Analytics KPIs updated:', data.kpis?.length);
      }
    }
  );
}

/**
 * Hook for performance insights
 */
export function usePerformanceInsights() {
  return useMCPResource<any>(
    'analytics://insights/trends',
    {
      autoFetch: true,
      refetchInterval: 10 * 60 * 1000, // 10 minutes
      enableCache: true,
      onSuccess: (insights) => {
        console.log('[usePerformanceInsights] Performance insights updated');
      }
    }
  );
}

/**
 * Hook for comprehensive dashboard overview (batched calls)
 */
export function useDashboardOverview(timeRange: '7d' | '30d' | '90d' | '1y' = '30d') {
  return useMCPBatch([
    {
      type: 'tool',
      name: 'get_dashboard_data',
      args: { timeRange, includeAnalytics: true, includeRecommendations: false }
    },
    {
      type: 'resource',
      name: 'pipedrive://deals/active'
    },
    {
      type: 'resource',
      name: 'analytics://kpis/current'
    },
    {
      type: 'resource',
      name: 'analytics://insights/trends'
    }
  ], {
    autoFetch: true,
    onSuccess: (results) => {
      console.log('[useDashboardOverview] Dashboard overview loaded:', {
        dashboardData: !!results[0],
        activeDeals: !!results[1],
        analyticsKPIs: !!results[2],
        insights: !!results[3]
      });
    }
  });
}

/**
 * Hook for real-time dashboard updates
 */
export function useRealTimeDashboard(
  timeRange: '7d' | '30d' | '90d' | '1y' = '30d',
  updateInterval = 30000 // 30 seconds
) {
  // Main dashboard data
  const dashboardData = useDashboardData(
    { timeRange, includeAnalytics: true },
    { autoRefresh: true, refreshInterval: updateInterval }
  );

  // Recent activity (more frequent updates)
  const recentActivity = useRecentActivity(
    10,
    false,
    true
  );

  // KPIs with comparison
  const kpis = useKPISummary(timeRange, true);

  // Active deals
  const activeDeals = useActiveDeals(true);

  return {
    dashboard: dashboardData,
    activity: recentActivity,
    kpis,
    deals: activeDeals,

    // Combined loading state
    loading: dashboardData.loading || recentActivity.loading || kpis.loading || activeDeals.loading,

    // Combined error state
    error: dashboardData.error || recentActivity.error || kpis.error || activeDeals.error,

    // Refresh all data
    refresh: () => {
      dashboardData.refetch();
      recentActivity.refetch();
      kpis.refetch();
      activeDeals.refetch();
    },

    // Check if any data is stale
    isStale: dashboardData.isStale || recentActivity.isStale || kpis.isStale || activeDeals.isStale
  };
}

/**
 * Hook for dashboard with smart refresh strategy
 */
export function useSmartDashboard(
  timeRange: '7d' | '30d' | '90d' | '1y' = '30d',
  options: {
    highFrequency?: boolean;
    includeRealtimeActivity?: boolean;
    includeAIInsights?: boolean;
  } = {}
) {
  const {
    highFrequency = false,
    includeRealtimeActivity = true,
    includeAIInsights = false
  } = options;

  // Adjust refresh intervals based on frequency preference
  const dashboardInterval = highFrequency ? 30000 : 5 * 60 * 1000; // 30s or 5m
  const activityInterval = highFrequency ? 15000 : 2 * 60 * 1000;  // 15s or 2m
  const kpiInterval = highFrequency ? 60000 : 3 * 60 * 1000;       // 1m or 3m

  const dashboardData = useDashboardData(
    { timeRange, includeAnalytics: true, includeRecommendations: includeAIInsights },
    { autoRefresh: true, refreshInterval: dashboardInterval }
  );

  const recentActivity = includeRealtimeActivity ? useRecentActivity(
    15,
    includeAIInsights,
    true
  ) : { data: null, loading: false, error: null, refetch: () => {} };

  const kpis = useKPISummary(timeRange, true);

  return {
    data: dashboardData.data,
    activity: recentActivity.data,
    kpis: kpis.data,
    loading: dashboardData.loading || recentActivity.loading || kpis.loading,
    error: dashboardData.error || recentActivity.error || kpis.error,
    lastFetch: dashboardData.lastFetch,
    cached: dashboardData.cached,
    refresh: () => {
      dashboardData.refetch();
      if (includeRealtimeActivity) recentActivity.refetch();
      kpis.refetch();
    }
  };
}