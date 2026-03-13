import { z } from 'zod';

// MCP Tool Schemas
export const DashboardDataRequestSchema = z.object({
  timeRange: z.enum(['7d', '30d', '90d', '1y']).default('30d'),
  includeAnalytics: z.boolean().default(true),
  includeRecommendations: z.boolean().default(false)
});

export const PredictDealOutcomeRequestSchema = z.object({
  dealId: z.number(),
  includeFactors: z.boolean().default(true),
  confidenceThreshold: z.number().min(0).max(1).default(0.7)
});

export const AnalyzePipelineHealthRequestSchema = z.object({
  pipelineId: z.number().optional(),
  includeStageAnalysis: z.boolean().default(true),
  includeBottlenecks: z.boolean().default(true)
});

export const GenerateRecommendationsRequestSchema = z.object({
  context: z.enum(['deals', 'pipeline', 'overall']).default('overall'),
  priority: z.enum(['high', 'medium', 'low']).default('high'),
  limit: z.number().min(1).max(20).default(5)
});

// Pipedrive Data Types
export const DealSchema = z.object({
  id: z.number(),
  title: z.string(),
  value: z.number(),
  currency: z.string(),
  status: z.string(),
  stage_id: z.number(),
  pipeline_id: z.number(),
  owner_id: z.number(),
  org_id: z.number().nullable(),
  person_id: z.number().nullable(),
  add_time: z.string(),
  update_time: z.string(),
  close_time: z.string().nullable(),
  won_time: z.string().nullable(),
  lost_time: z.string().nullable(),
  probability: z.number().nullable(),
  expected_close_date: z.string().nullable()
});

export const PipelineSchema = z.object({
  id: z.number(),
  name: z.string(),
  order_nr: z.number(),
  active: z.boolean(),
  deal_probability: z.boolean(),
  add_time: z.string(),
  update_time: z.string()
});

export const StageSchema = z.object({
  id: z.number(),
  name: z.string(),
  pipeline_id: z.number(),
  order_nr: z.number(),
  active_flag: z.boolean(),
  deal_probability: z.number().nullable(),
  rotten_days: z.number().nullable()
});

export const UserSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  active_flag: z.boolean(),
  role_id: z.number()
});

// AI Analysis Types
export const DealPredictionSchema = z.object({
  dealId: z.number(),
  probability: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  factors: z.array(z.object({
    factor: z.string(),
    impact: z.number().min(-1).max(1),
    description: z.string()
  })),
  recommendation: z.string(),
  estimatedCloseDate: z.string().nullable(),
  riskLevel: z.enum(['low', 'medium', 'high'])
});

export const PipelineHealthSchema = z.object({
  pipelineId: z.number(),
  overallHealth: z.number().min(0).max(10),
  healthScore: z.number().min(0).max(10), // Add this for compatibility
  stages: z.array(z.object({
    stageId: z.number(),
    stageName: z.string(),
    healthScore: z.number().min(0).max(10),
    avgTimeInStage: z.number(),
    conversionRate: z.number(),
    bottleneckRisk: z.number().min(0).max(1)
  })),
  bottlenecks: z.array(z.object({
    stageId: z.number(),
    stageName: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
    description: z.string(),
    suggestedAction: z.string()
  })),
  recommendations: z.array(z.string())
});

export const RecommendationSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  context: z.enum(['deals', 'pipeline', 'overall']),
  priority: z.enum(['high', 'medium', 'low']),
  actionable: z.boolean(),
  estimatedImpact: z.number().min(0).max(10),
  estimatedEffort: z.number().min(1).max(10),
  category: z.string(),
  relatedEntityIds: z.array(z.number()),
  createdAt: z.string()
});

// Dashboard Data Types
export const KPISchema = z.object({
  name: z.string(),
  value: z.union([z.number(), z.string()]),
  previousValue: z.union([z.number(), z.string()]).optional(),
  change: z.number().optional(),
  changeType: z.enum(['percentage', 'absolute']).optional(),
  trend: z.enum(['up', 'down', 'stable']).optional(),
  format: z.enum(['currency', 'number', 'percentage']).default('number')
});

export const DashboardDataSchema = z.object({
  kpis: z.array(KPISchema),
  dealsOverview: z.object({
    total: z.number(),
    won: z.number(),
    lost: z.number(),
    open: z.number(),
    totalValue: z.number(),
    averageDealValue: z.number(),
    winRate: z.number()
  }),
  pipelineMetrics: z.array(z.object({
    pipelineId: z.number(),
    pipelineName: z.string(),
    totalDeals: z.number(),
    totalValue: z.number(),
    averageAge: z.number(),
    conversionRate: z.number()
  })),
  recentActivity: z.array(z.object({
    id: z.string(),
    type: z.string(),
    description: z.string(),
    timestamp: z.string(),
    entityId: z.number().optional(),
    entityType: z.string().optional()
  })),
  aiInsights: z.object({
    summary: z.string(),
    alerts: z.array(z.string()),
    opportunities: z.array(z.string()),
    predictions: z.array(DealPredictionSchema).optional()
  }).optional()
});

// Type exports for runtime use
export type DashboardDataRequest = z.infer<typeof DashboardDataRequestSchema>;
export type PredictDealOutcomeRequest = z.infer<typeof PredictDealOutcomeRequestSchema>;
export type AnalyzePipelineHealthRequest = z.infer<typeof AnalyzePipelineHealthRequestSchema>;
export type GenerateRecommendationsRequest = z.infer<typeof GenerateRecommendationsRequestSchema>;

export type Deal = z.infer<typeof DealSchema>;
export type Pipeline = z.infer<typeof PipelineSchema>;
export type Stage = z.infer<typeof StageSchema>;
export type User = z.infer<typeof UserSchema>;

export type DealPrediction = z.infer<typeof DealPredictionSchema>;
export type PipelineHealth = z.infer<typeof PipelineHealthSchema>;
export type Recommendation = z.infer<typeof RecommendationSchema>;
export type KPI = z.infer<typeof KPISchema>;
export type DashboardData = z.infer<typeof DashboardDataSchema>;

// MCP Server Configuration
export interface MCPServerConfig {
  port: number;
  host: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  ollamaConfig: {
    baseUrl: string;
    model: string;
    timeout: number;
    maxRetries: number;
    vpsUrl?: string;
    useVPS?: boolean;
    vpsModel?: string;
  };
  pipedriveConfig: {
    apiKey: string;
    companyDomain: string;
    rateLimitPerMinute: number;
  };
  databasePath: string;
  cacheTTL: number;
  maxCacheSize: number;
}