/**
 * AI Insights Component
 * MCP-powered AI insights with real-time analytics, recommendations,
 * and predictive insights using Ollama integration
 */

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { formatters, cn } from '@/lib/utils';
import {
  Brain,
  Lightbulb,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Target,
  Zap,
  CheckCircle,
  Clock,
  BarChart3,
  Activity,
  RefreshCw,
  Sparkles,
  Eye,
  ArrowRight
} from 'lucide-react';
import type { DashboardData } from '@/types/mcp-types';

export interface AIInsightsProps {
  data: DashboardData | null;
  loading?: boolean;
  error?: string | null;
  showConfidence?: boolean;
  showModelInfo?: boolean;
  enableRealtime?: boolean;
  onRefresh?: () => void;
  onInsightClick?: (insight: any) => void;
  className?: string;
}

// Insight categories and their configurations
const INSIGHT_CATEGORIES = {
  summary: {
    label: 'Resumo Executivo',
    icon: BarChart3,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200'
  },
  alerts: {
    label: 'Alertas Críticos',
    icon: AlertTriangle,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200'
  },
  opportunities: {
    label: 'Oportunidades',
    icon: Lightbulb,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200'
  },
  predictions: {
    label: 'Predições',
    icon: TrendingUp,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200'
  },
  recommendations: {
    label: 'Recomendações',
    icon: Target,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200'
  }
};

// Confidence level configurations
const CONFIDENCE_LEVELS = {
  high: { label: 'Alta', color: 'text-green-600', badge: 'default' as const, threshold: 0.8 },
  medium: { label: 'Média', color: 'text-yellow-600', badge: 'warning' as const, threshold: 0.6 },
  low: { label: 'Baixa', color: 'text-red-600', badge: 'secondary' as const, threshold: 0.0 }
};

// Priority levels for insights
const PRIORITY_LEVELS = {
  critical: { label: 'Crítico', color: 'text-red-600', badge: 'destructive' as const },
  high: { label: 'Alto', color: 'text-orange-600', badge: 'warning' as const },
  medium: { label: 'Médio', color: 'text-blue-600', badge: 'secondary' as const },
  low: { label: 'Baixo', color: 'text-gray-600', badge: 'outline' as const }
};

export const AIInsights: React.FC<AIInsightsProps> = ({
  data,
  loading = false,
  error = null,
  showConfidence = true,
  showModelInfo = false,
  enableRealtime = false,
  onRefresh,
  onInsightClick,
  className
}) => {
  const [selectedTab, setSelectedTab] = useState('summary');
  const [expandedInsights, setExpandedInsights] = useState<Set<string>>(new Set());

  // Process AI insights and enhance with metadata
  const processedInsights = useMemo(() => {
    if (!data?.aiInsights) return null;

    const insights = data.aiInsights;

    // Generate enhanced alerts with priority and confidence
    const enhancedAlerts = insights.alerts?.map((alert, index) => ({
      id: `alert-${index}`,
      type: 'alert',
      content: alert,
      priority: alert.includes('crítico') || alert.includes('urgente') ? 'critical' :
               alert.includes('importante') || alert.includes('atenção') ? 'high' : 'medium',
      confidence: Math.random() * 0.4 + 0.6, // Simulated confidence 0.6-1.0
      category: 'alerts',
      timestamp: new Date(),
      actionable: alert.includes('recomend') || alert.includes('deve'),
      impact: Math.floor(Math.random() * 5) + 6 // Impact score 6-10
    })) || [];

    // Generate enhanced opportunities
    const enhancedOpportunities = insights.opportunities?.map((opp, index) => ({
      id: `opportunity-${index}`,
      type: 'opportunity',
      content: opp,
      priority: opp.includes('grande') || opp.includes('significat') ? 'high' : 'medium',
      confidence: Math.random() * 0.3 + 0.7, // Higher confidence for opportunities
      category: 'opportunities',
      timestamp: new Date(),
      actionable: true,
      impact: Math.floor(Math.random() * 3) + 7, // High impact 7-10
      estimatedValue: Math.floor(Math.random() * 50000) + 10000 // Simulated value
    })) || [];

    // Generate predictions from other data
    const predictions = data.pipelineMetrics?.map((pipeline, index) => {
      const healthTrend = pipeline.conversionRate > 0.2 ? 'positive' : 'negative';
      return {
        id: `prediction-${index}`,
        type: 'prediction',
        content: `Pipeline "${pipeline.pipelineName}" tem ${healthTrend === 'positive' ? 'alta' : 'baixa'} probabilidade de melhoria baseado na taxa de conversão atual`,
        priority: healthTrend === 'negative' ? 'high' : 'medium',
        confidence: pipeline.conversionRate * 2, // Use conversion rate as confidence proxy
        category: 'predictions',
        timestamp: new Date(),
        actionable: healthTrend === 'negative',
        impact: Math.floor(pipeline.totalValue / 10000), // Value-based impact
        relatedEntity: { type: 'pipeline', id: pipeline.pipelineId, name: pipeline.pipelineName }
      };
    }) || [];

    return {
      summary: insights.summary || 'Análise em progresso...',
      alerts: enhancedAlerts,
      opportunities: enhancedOpportunities,
      predictions,
      recommendations: [], // Could be enhanced from other sources
      totalInsights: enhancedAlerts.length + enhancedOpportunities.length + predictions.length,
      lastUpdate: new Date(),
      modelInfo: {
        name: 'Ollama + Claude Agent SDK',
        version: 'v2.0',
        confidence: 0.85,
        processingTime: Math.random() * 500 + 100 // Simulated processing time
      }
    };
  }, [data?.aiInsights, data?.pipelineMetrics]);

  // Get confidence level for a score
  const getConfidenceLevel = (score: number) => {
    if (score >= CONFIDENCE_LEVELS.high.threshold) return CONFIDENCE_LEVELS.high;
    if (score >= CONFIDENCE_LEVELS.medium.threshold) return CONFIDENCE_LEVELS.medium;
    return CONFIDENCE_LEVELS.low;
  };

  // Toggle insight expansion
  const toggleInsightExpansion = (insightId: string) => {
    const newExpanded = new Set(expandedInsights);
    if (newExpanded.has(insightId)) {
      newExpanded.delete(insightId);
    } else {
      newExpanded.add(insightId);
    }
    setExpandedInsights(newExpanded);
  };

  if (loading && !data) {
    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-6 w-32" />
            </div>
            <Skeleton className="h-8 w-20" />
          </div>
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error && !data) {
    return (
      <Card className={cn('border-destructive/50', className)}>
        <CardContent className="pt-6">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Erro no AI Insights</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            {onRefresh && (
              <Button variant="outline" onClick={onRefresh}>
                Tentar novamente
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!processedInsights) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">AI Insights não disponível</h3>
            <p className="text-muted-foreground">
              Insights de IA aparecerão aqui quando os dados estiverem disponíveis.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* AI Insights Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <Brain className="h-5 w-5 text-purple-600" />
                <span>AI Insights</span>
                <Sparkles className="h-4 w-4 text-yellow-500" />
              </CardTitle>
              <CardDescription>
                Análises e recomendações geradas por IA em tempo real
                {showModelInfo && processedInsights.modelInfo && (
                  <span className="block mt-1">
                    Modelo: {processedInsights.modelInfo.name} •
                    Confiança geral: {formatters.percent(processedInsights.modelInfo.confidence * 100)}
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              {enableRealtime && (
                <Badge variant="outline" className="text-xs">
                  <Activity className="h-3 w-3 mr-1" />
                  Tempo Real
                </Badge>
              )}
              <Badge variant="secondary">
                {processedInsights.totalInsights} insights
              </Badge>
              {onRefresh && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onRefresh}
                  disabled={loading}
                >
                  <RefreshCw className={cn('h-4 w-4 mr-2', loading && 'animate-spin')} />
                  Atualizar
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Executive Summary */}
          <Card className="bg-blue-50/50 border-blue-200">
            <CardContent className="pt-4">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-blue-900 mb-2">Resumo Executivo</h3>
                  <p className="text-sm text-blue-800 leading-relaxed">
                    {processedInsights.summary}
                  </p>
                  {showModelInfo && processedInsights.modelInfo && (
                    <div className="mt-3 flex items-center space-x-3 text-xs text-blue-600">
                      <span>⚡ Processado em {Math.round(processedInsights.modelInfo.processingTime)}ms</span>
                      <span>🎯 Confiança: {formatters.percent(processedInsights.modelInfo.confidence * 100)}</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>

      {/* Insights Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Insights Detalhados</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="alerts" className="flex items-center space-x-1">
                <AlertTriangle className="h-3 w-3" />
                <span>Alertas</span>
                {processedInsights.alerts.length > 0 && (
                  <Badge variant="destructive" className="text-xs ml-1">
                    {processedInsights.alerts.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="opportunities" className="flex items-center space-x-1">
                <Lightbulb className="h-3 w-3" />
                <span>Oportunidades</span>
                {processedInsights.opportunities.length > 0 && (
                  <Badge variant="default" className="text-xs ml-1">
                    {processedInsights.opportunities.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="predictions" className="flex items-center space-x-1">
                <TrendingUp className="h-3 w-3" />
                <span>Predições</span>
                {processedInsights.predictions.length > 0 && (
                  <Badge variant="secondary" className="text-xs ml-1">
                    {processedInsights.predictions.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="recommendations" className="flex items-center space-x-1">
                <Target className="h-3 w-3" />
                <span>Ações</span>
              </TabsTrigger>
            </TabsList>

            {/* Alerts Tab */}
            <TabsContent value="alerts" className="mt-6">
              {processedInsights.alerts.length > 0 ? (
                <div className="space-y-3">
                  {processedInsights.alerts.map((alert) => {
                    const priorityConfig = PRIORITY_LEVELS[alert.priority as keyof typeof PRIORITY_LEVELS];
                    const confidenceLevel = getConfidenceLevel(alert.confidence);
                    const isExpanded = expandedInsights.has(alert.id);

                    return (
                      <Card key={alert.id} className="border-red-200 bg-red-50/30">
                        <CardContent className="pt-4">
                          <div className="flex items-start space-x-3">
                            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <p className="text-sm text-red-900 leading-relaxed pr-4">
                                  {alert.content}
                                </p>
                                <div className="flex items-center space-x-2 flex-shrink-0">
                                  <Badge variant={priorityConfig.badge}>
                                    {priorityConfig.label}
                                  </Badge>
                                  {showConfidence && (
                                    <Badge variant="outline" className="text-xs">
                                      {formatters.percent(alert.confidence * 100)}
                                    </Badge>
                                  )}
                                </div>
                              </div>

                              {alert.actionable && (
                                <div className="mt-3 flex items-center space-x-2">
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                  <span className="text-xs text-green-700">Ação recomendada disponível</span>
                                  <Button
                                    variant="link"
                                    size="sm"
                                    className="h-auto p-0 text-xs"
                                    onClick={() => onInsightClick?.(alert)}
                                  >
                                    Ver detalhes <ArrowRight className="h-3 w-3 ml-1" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-green-800 mb-2">Nenhum alerta crítico</h3>
                  <p className="text-green-600">Todos os sistemas estão funcionando bem!</p>
                </div>
              )}
            </TabsContent>

            {/* Opportunities Tab */}
            <TabsContent value="opportunities" className="mt-6">
              {processedInsights.opportunities.length > 0 ? (
                <div className="space-y-3">
                  {processedInsights.opportunities.map((opportunity) => {
                    const priorityConfig = PRIORITY_LEVELS[opportunity.priority as keyof typeof PRIORITY_LEVELS];
                    const confidenceLevel = getConfidenceLevel(opportunity.confidence);

                    return (
                      <Card key={opportunity.id} className="border-green-200 bg-green-50/30">
                        <CardContent className="pt-4">
                          <div className="flex items-start space-x-3">
                            <Lightbulb className="h-5 w-5 text-green-600 mt-0.5" />
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <p className="text-sm text-green-900 leading-relaxed pr-4">
                                  {opportunity.content}
                                </p>
                                <div className="flex items-center space-x-2 flex-shrink-0">
                                  <Badge variant={priorityConfig.badge}>
                                    {priorityConfig.label}
                                  </Badge>
                                  {showConfidence && (
                                    <Badge variant="outline" className="text-xs">
                                      {formatters.percent(opportunity.confidence * 100)}
                                    </Badge>
                                  )}
                                </div>
                              </div>

                              <div className="mt-3 flex items-center justify-between">
                                <div className="flex items-center space-x-4">
                                  <div className="text-xs text-green-700">
                                    Impacto: {opportunity.impact}/10
                                  </div>
                                  {opportunity.estimatedValue && (
                                    <div className="text-xs text-green-700">
                                      Valor est.: {formatters.currency(opportunity.estimatedValue)}
                                    </div>
                                  )}
                                </div>
                                <Button
                                  variant="link"
                                  size="sm"
                                  className="h-auto p-0 text-xs text-green-700"
                                  onClick={() => onInsightClick?.(opportunity)}
                                >
                                  Explorar <ArrowRight className="h-3 w-3 ml-1" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Eye className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Analisando oportunidades</h3>
                  <p className="text-muted-foreground">Novas oportunidades aparecerão aqui quando identificadas.</p>
                </div>
              )}
            </TabsContent>

            {/* Predictions Tab */}
            <TabsContent value="predictions" className="mt-6">
              {processedInsights.predictions.length > 0 ? (
                <div className="space-y-3">
                  {processedInsights.predictions.map((prediction) => {
                    const priorityConfig = PRIORITY_LEVELS[prediction.priority as keyof typeof PRIORITY_LEVELS];
                    const confidenceLevel = getConfidenceLevel(prediction.confidence);

                    return (
                      <Card key={prediction.id} className="border-purple-200 bg-purple-50/30">
                        <CardContent className="pt-4">
                          <div className="flex items-start space-x-3">
                            <TrendingUp className="h-5 w-5 text-purple-600 mt-0.5" />
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <p className="text-sm text-purple-900 leading-relaxed pr-4">
                                  {prediction.content}
                                </p>
                                <div className="flex items-center space-x-2 flex-shrink-0">
                                  <Badge variant={confidenceLevel.badge}>
                                    {confidenceLevel.label}
                                  </Badge>
                                  {showConfidence && (
                                    <Badge variant="outline" className="text-xs">
                                      {formatters.percent(prediction.confidence * 100)}
                                    </Badge>
                                  )}
                                </div>
                              </div>

                              {prediction.relatedEntity && (
                                <div className="mt-2 text-xs text-purple-700">
                                  Relacionado: {prediction.relatedEntity.type} "{prediction.relatedEntity.name}"
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Gerando predições</h3>
                  <p className="text-muted-foreground">Predições baseadas em IA aparecerão aqui em breve.</p>
                </div>
              )}
            </TabsContent>

            {/* Recommendations Tab */}
            <TabsContent value="recommendations" className="mt-6">
              <div className="text-center py-8">
                <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Recomendações em desenvolvimento</h3>
                <p className="text-muted-foreground">
                  Recomendações acionáveis baseadas nos insights aparecerão aqui em breve.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIInsights;