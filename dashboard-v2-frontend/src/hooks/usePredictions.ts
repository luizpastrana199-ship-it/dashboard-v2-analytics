/**
 * Prediction-specific MCP hooks
 * AI-powered predictions and forecasting
 */
import { useMCPTool, useMCPPrompt, useMCPBatch } from './useMCPData';
import type {
  DealPrediction,
  PredictDealOutcomeRequest,
  Deal,
  PipelineHealth
} from '../types/mcp-types';

/**
 * Hook for predicting deal outcome
 */
export function useDealPrediction(
  dealId: number | null,
  options: {
    includeFactors?: boolean;
    confidenceThreshold?: number;
    enabled?: boolean;
    autoRefresh?: boolean;
  } = {}
) {
  const {
    includeFactors = true,
    confidenceThreshold = 0.7,
    enabled = true,
    autoRefresh = false
  } = options;

  const request: PredictDealOutcomeRequest = {
    dealId: dealId!,
    includeFactors,
    confidenceThreshold
  };

  return useMCPTool<DealPrediction>(
    'predict_deal_outcome',
    request,
    {
      autoFetch: enabled && dealId !== null,
      refetchInterval: autoRefresh ? 10 * 60 * 1000 : undefined, // 10 minutes
      enableCache: true,
      onSuccess: (prediction) => {
        console.log('[useDealPrediction] Deal prediction updated:', {
          dealId,
          probability: prediction.probability,
          confidence: prediction.confidence,
          riskLevel: prediction.riskLevel
        });
      },
      onError: (error) => {
        console.error('[useDealPrediction] Prediction failed for deal:', dealId, error);
      }
    }
  );
}

/**
 * Hook for pipeline performance prediction
 */
export function usePipelinePrediction(
  pipelineId?: number,
  options: {
    autoRefresh?: boolean;
    enabled?: boolean;
  } = {}
) {
  const { autoRefresh = false, enabled = true } = options;

  return useMCPTool<any>(
    'predict_pipeline_performance',
    { pipelineId },
    {
      autoFetch: enabled,
      refetchInterval: autoRefresh ? 15 * 60 * 1000 : undefined, // 15 minutes
      enableCache: true,
      onSuccess: (prediction) => {
        console.log('[usePipelinePrediction] Pipeline prediction updated:', { pipelineId });
      }
    }
  );
}

/**
 * Hook for revenue forecasting
 */
export function useRevenueForecast(
  timeRange: '30d' | '90d' | '1y' = '90d',
  options: {
    autoRefresh?: boolean;
    includeConfidence?: boolean;
  } = {}
) {
  const { autoRefresh = false, includeConfidence = true } = options;

  return useMCPTool<any>(
    'predict_revenue_forecast',
    { timeRange },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 30 * 60 * 1000 : undefined, // 30 minutes
      enableCache: true,
      onSuccess: (forecast) => {
        console.log('[useRevenueForecast] Revenue forecast updated:', { timeRange });
      }
    }
  );
}

/**
 * Hook for identifying at-risk deals
 */
export function useAtRiskDeals(
  options: {
    autoRefresh?: boolean;
    threshold?: number;
  } = {}
) {
  const { autoRefresh = true, threshold = 0.3 } = options;

  return useMCPTool<Deal[]>(
    'identify_at_risk_deals',
    { threshold },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 10 * 60 * 1000 : undefined, // 10 minutes
      enableCache: true,
      onSuccess: (deals) => {
        console.log('[useAtRiskDeals] At-risk deals updated:', deals.length);

        // Log alert if high-value deals are at risk
        const highValueAtRisk = deals.filter(deal => deal.value > 10000);
        if (highValueAtRisk.length > 0) {
          console.warn('[useAtRiskDeals] High-value deals at risk:', highValueAtRisk.length);
        }
      }
    }
  );
}

/**
 * Hook for AI-powered deal analysis via prompts
 */
export function useDealAnalysis(
  dealId: number | null,
  analysisType: 'comprehensive' | 'quick' | 'risk' | 'opportunity' = 'comprehensive',
  options: {
    enabled?: boolean;
    autoRefresh?: boolean;
  } = {}
) {
  const { enabled = true, autoRefresh = false } = options;

  return useMCPPrompt<string>(
    'deal-analysis',
    { dealId, analysisType },
    {
      autoFetch: enabled && dealId !== null,
      refetchInterval: autoRefresh ? 20 * 60 * 1000 : undefined, // 20 minutes
      enableCache: true,
      onSuccess: (analysis) => {
        console.log('[useDealAnalysis] AI deal analysis completed:', { dealId, analysisType });
      }
    }
  );
}

/**
 * Hook for pipeline forecast via AI prompts
 */
export function usePipelineForecast(
  timeframe: '30d' | '90d' | '1y' = '30d',
  options: {
    includeConfidence?: boolean;
    autoRefresh?: boolean;
  } = {}
) {
  const { includeConfidence = true, autoRefresh = false } = options;

  return useMCPPrompt<string>(
    'pipeline-forecast',
    { timeframe, includeConfidence },
    {
      autoFetch: true,
      refetchInterval: autoRefresh ? 30 * 60 * 1000 : undefined, // 30 minutes
      enableCache: true,
      onSuccess: (forecast) => {
        console.log('[usePipelineForecast] AI pipeline forecast completed:', { timeframe });
      }
    }
  );
}

/**
 * Hook for comprehensive prediction dashboard
 */
export function usePredictionDashboard(
  options: {
    includeAtRiskDeals?: boolean;
    includePipelineHealth?: boolean;
    includeRevenueForecast?: boolean;
    timeRange?: '30d' | '90d' | '1y';
  } = {}
) {
  const {
    includeAtRiskDeals = true,
    includePipelineHealth = true,
    includeRevenueForecast = true,
    timeRange = '90d'
  } = options;

  const calls = [
    ...(includeRevenueForecast ? [{
      type: 'tool' as const,
      name: 'predict_revenue_forecast',
      args: { timeRange }
    }] : []),
    ...(includeAtRiskDeals ? [{
      type: 'tool' as const,
      name: 'identify_at_risk_deals',
      args: {}
    }] : []),
    ...(includePipelineHealth ? [{
      type: 'prompt' as const,
      name: 'pipeline-forecast',
      args: { timeframe: timeRange, includeConfidence: true }
    }] : [])
  ];

  return useMCPBatch(calls, {
    autoFetch: true,
    onSuccess: (results) => {
      console.log('[usePredictionDashboard] Prediction dashboard loaded:', {
        revenueForecast: includeRevenueForecast ? !!results[0] : 'skipped',
        atRiskDeals: includeAtRiskDeals ? !!results[includeRevenueForecast ? 1 : 0] : 'skipped',
        pipelineHealth: includePipelineHealth ? !!results[results.length - 1] : 'skipped'
      });
    }
  });
}

/**
 * Hook for deal outcome prediction with multiple scenarios
 */
export function useMultiDealPrediction(
  dealIds: number[],
  options: {
    batchSize?: number;
    includeFactors?: boolean;
  } = {}
) {
  const { batchSize = 5, includeFactors = true } = options;

  // Batch deal predictions to avoid overwhelming the server
  const batches = [];
  for (let i = 0; i < dealIds.length; i += batchSize) {
    const batch = dealIds.slice(i, i + batchSize);
    batches.push(batch);
  }

  const calls = batches.flat().map(dealId => ({
    type: 'tool' as const,
    name: 'predict_deal_outcome',
    args: { dealId, includeFactors }
  }));

  return useMCPBatch<DealPrediction>(calls, {
    autoFetch: dealIds.length > 0,
    onSuccess: (predictions) => {
      console.log('[useMultiDealPrediction] Multiple deal predictions completed:', predictions.length);

      // Analyze prediction summary
      const highConfidence = predictions.filter(p => p.confidence > 0.8).length;
      const highRisk = predictions.filter(p => p.riskLevel === 'high').length;

      console.log('[useMultiDealPrediction] Summary:', {
        total: predictions.length,
        highConfidence,
        highRisk,
        avgProbability: predictions.reduce((sum, p) => sum + p.probability, 0) / predictions.length
      });
    }
  });
}

/**
 * Hook for real-time prediction monitoring
 */
export function usePredictionMonitor(
  options: {
    monitorAtRiskDeals?: boolean;
    monitorHighValueDeals?: boolean;
    alertThreshold?: number;
    refreshInterval?: number;
  } = {}
) {
  const {
    monitorAtRiskDeals = true,
    monitorHighValueDeals = true,
    alertThreshold = 0.3,
    refreshInterval = 5 * 60 * 1000 // 5 minutes
  } = options;

  const atRiskDeals = useAtRiskDeals({
    autoRefresh: monitorAtRiskDeals,
    threshold: alertThreshold
  });

  const revenueForecast = useRevenueForecast('30d', {
    autoRefresh: true
  });

  return {
    atRiskDeals: atRiskDeals.data || [],
    revenueForecast: revenueForecast.data,
    loading: atRiskDeals.loading || revenueForecast.loading,
    error: atRiskDeals.error || revenueForecast.error,

    // Alert indicators
    hasHighRiskDeals: (atRiskDeals.data || []).length > 0,
    highValueAtRisk: (atRiskDeals.data || []).filter(deal => deal.value > 10000),

    // Refresh functions
    refreshAtRisk: atRiskDeals.refetch,
    refreshForecast: revenueForecast.refetch,
    refreshAll: () => {
      atRiskDeals.refetch();
      revenueForecast.refetch();
    }
  };
}

/**
 * Hook for predictive analytics with smart caching
 */
export function useSmartPredictions(
  context: 'deal' | 'pipeline' | 'revenue' | 'all' = 'all',
  options: {
    priority?: 'high' | 'medium' | 'low';
    cacheStrategy?: 'aggressive' | 'normal' | 'minimal';
  } = {}
) {
  const { priority = 'medium', cacheStrategy = 'normal' } = options;

  // Adjust refresh intervals based on priority and cache strategy
  const getRefreshInterval = () => {
    const base = cacheStrategy === 'aggressive' ? 30 : cacheStrategy === 'minimal' ? 60 : 15;
    const multiplier = priority === 'high' ? 1 : priority === 'low' ? 4 : 2;
    return base * multiplier * 60 * 1000; // Convert to milliseconds
  };

  const interval = getRefreshInterval();

  const atRiskDeals = context === 'all' || context === 'deal' ? useAtRiskDeals({
    autoRefresh: true
  }) : { data: null, loading: false, error: null };

  const revenueForecast = context === 'all' || context === 'revenue' ? useRevenueForecast('90d', {
    autoRefresh: true
  }) : { data: null, loading: false, error: null };

  const pipelineForecast = context === 'all' || context === 'pipeline' ? usePipelineForecast('90d', {
    autoRefresh: true
  }) : { data: null, loading: false, error: null };

  return {
    atRiskDeals: atRiskDeals.data,
    revenueForecast: revenueForecast.data,
    pipelineForecast: pipelineForecast.data,
    loading: atRiskDeals.loading || revenueForecast.loading || pipelineForecast.loading,
    error: atRiskDeals.error || revenueForecast.error || pipelineForecast.error,
    cacheStrategy,
    priority,
    refreshInterval: interval
  };
}