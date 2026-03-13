/**
 * Recommendation-specific MCP hooks
 * AI-powered recommendations and actionable insights
 */
import { useMCPTool, useMCPBatch } from './useMCPData';
import type {
  Recommendation,
  GenerateRecommendationsRequest
} from '../types/mcp-types';

/**
 * Hook for generating AI recommendations
 */
export function useRecommendations(
  request: GenerateRecommendationsRequest = {},
  options: {
    autoRefresh?: boolean;
    refreshInterval?: number;
  } = {}
) {
  const {
    context = 'overall',
    priority = 'high',
    limit = 5
  } = request;

  const { autoRefresh = false, refreshInterval = 15 * 60 * 1000 } = options; // 15 minutes

  return useMCPTool<Recommendation[]>(
    'generate_recommendations',
    { context, priority, limit },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? refreshInterval : undefined,
      enableCache: true,
      onSuccess: (recommendations) => {
        console.log('[useRecommendations] Recommendations updated:', {
          count: recommendations.length,
          context,
          priority,
          highImpact: recommendations.filter(r => r.estimatedImpact > 7).length
        });

        // Log high-priority, high-impact recommendations
        const criticalRecs = recommendations.filter(r =>
          r.priority === 'high' && r.estimatedImpact > 8
        );

        if (criticalRecs.length > 0) {
          console.warn('[useRecommendations] Critical recommendations available:', criticalRecs.length);
        }
      },
      onError: (error) => {
        console.error('[useRecommendations] Failed to generate recommendations:', error);
      }
    }
  );
}

/**
 * Hook for quick wins recommendations
 */
export function useQuickWins(
  limit = 5,
  options: {
    autoRefresh?: boolean;
    minImpact?: number;
    maxEffort?: number;
  } = {}
) {
  const { autoRefresh = true, minImpact = 5, maxEffort = 5 } = options;

  return useMCPTool<Recommendation[]>(
    'get_quick_wins',
    { limit, minImpact, maxEffort },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 10 * 60 * 1000 : undefined, // 10 minutes
      enableCache: true,
      onSuccess: (quickWins) => {
        console.log('[useQuickWins] Quick wins updated:', quickWins.length);

        // Calculate impact-to-effort ratio for each quick win
        const ratios = quickWins.map(qw => ({
          id: qw.id,
          title: qw.title,
          ratio: qw.estimatedImpact / qw.estimatedEffort
        }));

        console.log('[useQuickWins] Best impact/effort ratios:',
          ratios.sort((a, b) => b.ratio - a.ratio).slice(0, 3)
        );
      }
    }
  );
}

/**
 * Hook for performance gap analysis
 */
export function usePerformanceGaps(
  options: {
    autoRefresh?: boolean;
    includeActionPlans?: boolean;
  } = {}
) {
  const { autoRefresh = false, includeActionPlans = true } = options;

  return useMCPTool<any>(
    'analyze_performance_gaps',
    { includeActionPlans },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 30 * 60 * 1000 : undefined, // 30 minutes
      enableCache: true,
      onSuccess: (analysis) => {
        console.log('[usePerformanceGaps] Performance gap analysis completed');
      }
    }
  );
}

/**
 * Hook for process improvement recommendations
 */
export function useProcessImprovements(
  options: {
    autoRefresh?: boolean;
    category?: string;
  } = {}
) {
  const { autoRefresh = false, category } = options;

  return useMCPTool<Recommendation[]>(
    'get_process_improvements',
    { category },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 20 * 60 * 1000 : undefined, // 20 minutes
      enableCache: true,
      onSuccess: (improvements) => {
        console.log('[useProcessImprovements] Process improvements updated:', improvements.length);
      }
    }
  );
}

/**
 * Hook for comprehensive recommendation dashboard
 */
export function useRecommendationDashboard(
  options: {
    includeQuickWins?: boolean;
    includeProcessImprovements?: boolean;
    includePerformanceGaps?: boolean;
    priorityFilter?: 'high' | 'medium' | 'low';
  } = {}
) {
  const {
    includeQuickWins = true,
    includeProcessImprovements = true,
    includePerformanceGaps = false,
    priorityFilter = 'high'
  } = options;

  const calls = [
    {
      type: 'tool' as const,
      name: 'generate_recommendations',
      args: { context: 'overall', priority: priorityFilter, limit: 10 }
    },
    ...(includeQuickWins ? [{
      type: 'tool' as const,
      name: 'get_quick_wins',
      args: { limit: 5 }
    }] : []),
    ...(includeProcessImprovements ? [{
      type: 'tool' as const,
      name: 'get_process_improvements',
      args: {}
    }] : []),
    ...(includePerformanceGaps ? [{
      type: 'tool' as const,
      name: 'analyze_performance_gaps',
      args: { includeActionPlans: true }
    }] : [])
  ];

  return useMCPBatch(calls, {
    autoFetch: true,
    onSuccess: (results) => {
      const [generalRecs, quickWins, processImprovements, performanceGaps] = results;

      console.log('[useRecommendationDashboard] Recommendation dashboard loaded:', {
        generalRecommendations: generalRecs?.length || 0,
        quickWins: quickWins?.length || 0,
        processImprovements: processImprovements?.length || 0,
        hasPerformanceGaps: !!performanceGaps
      });

      // Calculate total actionable recommendations
      const totalActionable = [
        ...(generalRecs || []),
        ...(quickWins || []),
        ...(processImprovements || [])
      ].filter(rec => rec.actionable).length;

      console.log('[useRecommendationDashboard] Total actionable recommendations:', totalActionable);
    }
  });
}

/**
 * Hook for contextual recommendations based on current page/data
 */
export function useContextualRecommendations(
  context: {
    page?: 'dashboard' | 'deals' | 'pipeline' | 'analytics';
    dealId?: number;
    pipelineId?: number;
    currentData?: any;
  },
  options: {
    autoRefresh?: boolean;
    limit?: number;
  } = {}
) {
  const { autoRefresh = false, limit = 3 } = options;
  const { page = 'dashboard', dealId, pipelineId } = context;

  // Determine recommendation context based on page and available data
  let recommendationContext: 'deals' | 'pipeline' | 'overall' = 'overall';
  let additionalArgs: any = {};

  if (dealId) {
    recommendationContext = 'deals';
    additionalArgs.dealId = dealId;
  } else if (pipelineId) {
    recommendationContext = 'pipeline';
    additionalArgs.pipelineId = pipelineId;
  } else if (page === 'deals') {
    recommendationContext = 'deals';
  } else if (page === 'pipeline') {
    recommendationContext = 'pipeline';
  }

  return useMCPTool<Recommendation[]>(
    'generate_recommendations',
    {
      context: recommendationContext,
      priority: 'high',
      limit,
      ...additionalArgs
    },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 10 * 60 * 1000 : undefined, // 10 minutes
      enableCache: true,
      onSuccess: (recommendations) => {
        console.log('[useContextualRecommendations] Contextual recommendations updated:', {
          context: recommendationContext,
          page,
          count: recommendations.length,
          dealId,
          pipelineId
        });
      }
    }
  );
}

/**
 * Hook for recommendation tracking and analytics
 */
export function useRecommendationAnalytics(
  options: {
    trackViews?: boolean;
    trackActions?: boolean;
  } = {}
) {
  const { trackViews = true, trackActions = true } = options;

  // Get all recommendations
  const allRecommendations = useRecommendations({}, { autoRefresh: false });

  // Track recommendation views and actions
  const trackView = (recommendationId: string) => {
    if (trackViews) {
      console.log('[useRecommendationAnalytics] Recommendation viewed:', recommendationId);
      // In a real implementation, you might send this to analytics
    }
  };

  const trackAction = (recommendationId: string, actionType: 'accepted' | 'dismissed' | 'implemented') => {
    if (trackActions) {
      console.log('[useRecommendationAnalytics] Recommendation action:', { recommendationId, actionType });
      // In a real implementation, you might send this to analytics
    }
  };

  // Calculate recommendation statistics
  const getStats = () => {
    const recommendations = allRecommendations.data || [];

    return {
      total: recommendations.length,
      byPriority: {
        high: recommendations.filter(r => r.priority === 'high').length,
        medium: recommendations.filter(r => r.priority === 'medium').length,
        low: recommendations.filter(r => r.priority === 'low').length
      },
      byContext: {
        deals: recommendations.filter(r => r.context === 'deals').length,
        pipeline: recommendations.filter(r => r.context === 'pipeline').length,
        overall: recommendations.filter(r => r.context === 'overall').length
      },
      actionable: recommendations.filter(r => r.actionable).length,
      highImpact: recommendations.filter(r => r.estimatedImpact > 7).length,
      lowEffort: recommendations.filter(r => r.estimatedEffort <= 3).length
    };
  };

  return {
    data: allRecommendations.data,
    loading: allRecommendations.loading,
    error: allRecommendations.error,
    stats: getStats(),
    trackView,
    trackAction,
    refresh: allRecommendations.refetch
  };
}

/**
 * Hook for smart recommendation filtering and prioritization
 */
export function useSmartRecommendations(
  filters: {
    priority?: 'high' | 'medium' | 'low';
    context?: 'deals' | 'pipeline' | 'overall';
    maxEffort?: number;
    minImpact?: number;
    actionableOnly?: boolean;
  } = {},
  options: {
    autoSort?: boolean;
    sortBy?: 'impact' | 'effort' | 'ratio' | 'priority';
  } = {}
) {
  const { autoSort = true, sortBy = 'ratio' } = options;

  const recommendations = useRecommendations({
    context: filters.context,
    priority: filters.priority,
    limit: 20
  });

  // Filter and sort recommendations
  const processedRecommendations = React.useMemo(() => {
    let filtered = recommendations.data || [];

    // Apply filters
    if (filters.maxEffort) {
      filtered = filtered.filter(r => r.estimatedEffort <= filters.maxEffort!);
    }
    if (filters.minImpact) {
      filtered = filtered.filter(r => r.estimatedImpact >= filters.minImpact!);
    }
    if (filters.actionableOnly) {
      filtered = filtered.filter(r => r.actionable);
    }

    // Apply sorting
    if (autoSort) {
      filtered.sort((a, b) => {
        switch (sortBy) {
          case 'impact':
            return b.estimatedImpact - a.estimatedImpact;
          case 'effort':
            return a.estimatedEffort - b.estimatedEffort;
          case 'ratio':
            return (b.estimatedImpact / b.estimatedEffort) - (a.estimatedImpact / a.estimatedEffort);
          case 'priority':
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            return priorityOrder[b.priority] - priorityOrder[a.priority];
          default:
            return 0;
        }
      });
    }

    return filtered;
  }, [recommendations.data, filters, autoSort, sortBy]);

  return {
    data: processedRecommendations,
    raw: recommendations.data,
    loading: recommendations.loading,
    error: recommendations.error,
    filters,
    sortBy,
    refresh: recommendations.refetch,

    // Utility functions
    getTopRecommendations: (count = 3) => processedRecommendations.slice(0, count),
    getQuickWins: () => processedRecommendations.filter(r =>
      r.estimatedImpact >= 6 && r.estimatedEffort <= 3
    ),
    getHighImpact: () => processedRecommendations.filter(r =>
      r.estimatedImpact >= 8
    )
  };
}

// Import React for useMemo
import React from 'react';