/**
 * Pipeline Overview Component
 * Comprehensive pipeline visualization with health indicators,
 * bottleneck detection, and performance metrics
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatters, cn } from '@/lib/utils';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Target,
  Users,
  DollarSign,
  Activity,
  Zap,
  Filter
} from 'lucide-react';
import type { DashboardData } from '@/types/mcp-types';

export interface PipelineOverviewProps {
  data: DashboardData | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onPipelineClick?: (pipelineId: number) => void;
  className?: string;
}

// Pipeline health scoring logic
const calculatePipelineHealth = (pipeline: any) => {
  let score = 5; // Base score

  // Conversion rate impact (40% of score)
  if (pipeline.conversionRate > 0.3) score += 2;
  else if (pipeline.conversionRate > 0.2) score += 1;
  else if (pipeline.conversionRate < 0.1) score -= 2;

  // Average age impact (30% of score)
  if (pipeline.averageAge < 30) score += 1.5;
  else if (pipeline.averageAge > 60) score -= 1.5;

  // Deal volume impact (30% of score)
  if (pipeline.totalDeals > 50) score += 1.5;
  else if (pipeline.totalDeals < 10) score -= 1;

  return Math.max(1, Math.min(10, Math.round(score * 10) / 10));
};

// Get health status based on score
const getHealthStatus = (score: number) => {
  if (score >= 8) return { label: 'Excelente', color: 'text-green-600', bgColor: 'bg-green-50', variant: 'default' as const };
  if (score >= 6) return { label: 'Boa', color: 'text-blue-600', bgColor: 'bg-blue-50', variant: 'secondary' as const };
  if (score >= 4) return { label: 'Regular', color: 'text-yellow-600', bgColor: 'bg-yellow-50', variant: 'warning' as const };
  return { label: 'Crítica', color: 'text-red-600', bgColor: 'bg-red-50', variant: 'destructive' as const };
};

// Get performance trend
const getPerformanceTrend = (conversionRate: number, averageAge: number) => {
  if (conversionRate > 0.25 && averageAge < 45) return { trend: 'up', label: 'Em alta' };
  if (conversionRate < 0.15 || averageAge > 90) return { trend: 'down', label: 'Em baixa' };
  return { trend: 'stable', label: 'Estável' };
};

export const PipelineOverview: React.FC<PipelineOverviewProps> = ({
  data,
  loading = false,
  error = null,
  onRefresh,
  onPipelineClick,
  className
}) => {
  // Enhanced pipeline metrics with calculated health scores
  const enhancedPipelines = useMemo(() => {
    if (!data?.pipelineMetrics) return [];

    return data.pipelineMetrics.map(pipeline => {
      const health = calculatePipelineHealth(pipeline);
      const healthStatus = getHealthStatus(health);
      const trend = getPerformanceTrend(pipeline.conversionRate, pipeline.averageAge);

      return {
        ...pipeline,
        health,
        healthStatus,
        trend,
        // Calculate efficiency score
        efficiency: Math.round((pipeline.conversionRate * 100) / (pipeline.averageAge / 30)),
        // Calculate potential issues
        issues: [
          ...(pipeline.conversionRate < 0.1 ? ['Taxa de conversão muito baixa'] : []),
          ...(pipeline.averageAge > 90 ? ['Deals envelhecendo muito'] : []),
          ...(pipeline.totalDeals < 5 ? ['Volume de deals baixo'] : []),
        ]
      };
    });
  }, [data?.pipelineMetrics]);

  // Summary statistics
  const pipelineSummary = useMemo(() => {
    if (!enhancedPipelines.length) return null;

    const totalDeals = enhancedPipelines.reduce((sum, p) => sum + p.totalDeals, 0);
    const totalValue = enhancedPipelines.reduce((sum, p) => sum + p.totalValue, 0);
    const avgConversion = enhancedPipelines.reduce((sum, p) => sum + p.conversionRate, 0) / enhancedPipelines.length;
    const avgHealth = enhancedPipelines.reduce((sum, p) => sum + p.health, 0) / enhancedPipelines.length;

    const healthyPipelines = enhancedPipelines.filter(p => p.health >= 6).length;
    const criticalPipelines = enhancedPipelines.filter(p => p.health < 4).length;

    return {
      totalPipelines: enhancedPipelines.length,
      totalDeals,
      totalValue,
      avgConversion,
      avgHealth,
      healthyPipelines,
      criticalPipelines,
      healthPercentage: (healthyPipelines / enhancedPipelines.length) * 100
    };
  }, [enhancedPipelines]);

  if (loading && !data) {
    return (
      <div className={cn('space-y-6', className)}>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }, (_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-8 w-16" />
                      <Skeleton className="h-2 w-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card className={cn('border-destructive/50', className)}>
        <CardContent className="pt-6">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Erro ao carregar pipelines</h3>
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

  if (!enhancedPipelines.length) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center">
            <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum pipeline encontrado</h3>
            <p className="text-muted-foreground">
              Não há dados de pipeline disponíveis no momento.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Pipeline Summary */}
      {pipelineSummary && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Resumo dos Pipelines</span>
            </CardTitle>
            <CardDescription>
              Visão geral da saúde e performance dos {pipelineSummary.totalPipelines} pipelines ativos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-primary/10 rounded-lg">
                <div className="text-2xl font-bold text-primary">
                  {pipelineSummary.totalDeals}
                </div>
                <div className="text-sm text-muted-foreground">Total de Deals</div>
              </div>

              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {formatters.currency(pipelineSummary.totalValue)}
                </div>
                <div className="text-sm text-green-600">Valor Total</div>
              </div>

              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {formatters.percent(pipelineSummary.avgConversion * 100)}
                </div>
                <div className="text-sm text-blue-600">Conversão Média</div>
              </div>

              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  {pipelineSummary.avgHealth.toFixed(1)}/10
                </div>
                <div className="text-sm text-purple-600">Saúde Média</div>
              </div>
            </div>

            <Separator className="my-4" />

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-600">
                    {pipelineSummary.healthyPipelines} Saudáveis
                  </span>
                </div>
                {pipelineSummary.criticalPipelines > 0 && (
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <span className="text-sm text-red-600">
                      {pipelineSummary.criticalPipelines} Críticos
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-sm text-muted-foreground">Saúde Geral:</span>
                <Progress
                  value={pipelineSummary.healthPercentage}
                  className="w-24 h-2"
                />
                <span className="text-sm font-medium">
                  {Math.round(pipelineSummary.healthPercentage)}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Individual Pipeline Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {enhancedPipelines.map((pipeline) => {
          const TrendIcon = pipeline.trend.trend === 'up' ? TrendingUp :
                           pipeline.trend.trend === 'down' ? TrendingDown : Activity;

          return (
            <Card
              key={pipeline.pipelineId}
              className={cn(
                'transition-all duration-200 hover:shadow-md cursor-pointer',
                pipeline.health < 4 && 'border-red-200 bg-red-50/30',
                pipeline.health >= 8 && 'border-green-200 bg-green-50/30'
              )}
              onClick={() => onPipelineClick?.(pipeline.pipelineId)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center space-x-2">
                      <span>{pipeline.pipelineName}</span>
                      <Badge variant="outline">#{pipeline.pipelineId}</Badge>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {pipeline.totalDeals} deals • {formatters.currency(pipeline.totalValue)}
                    </CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={pipeline.healthStatus.variant}>
                      {pipeline.healthStatus.label}
                    </Badge>
                    <div className="text-right">
                      <div className="text-sm font-medium">{pipeline.health}/10</div>
                      <div className="text-xs text-muted-foreground">saúde</div>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Key Metrics */}
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center">
                    <div className="font-medium text-lg">{formatters.percent(pipeline.conversionRate * 100)}</div>
                    <div className="text-muted-foreground">Conversão</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-lg">{pipeline.averageAge}</div>
                    <div className="text-muted-foreground">Dias médios</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-lg">{pipeline.efficiency}</div>
                    <div className="text-muted-foreground">Eficiência</div>
                  </div>
                </div>

                <Separator />

                {/* Performance Trend */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <TrendIcon className={cn(
                      'h-4 w-4',
                      pipeline.trend.trend === 'up' ? 'text-green-600' :
                      pipeline.trend.trend === 'down' ? 'text-red-600' : 'text-gray-600'
                    )} />
                    <span className="text-sm">{pipeline.trend.label}</span>
                  </div>

                  <div className="flex items-center space-x-1">
                    {pipeline.health >= 8 && <CheckCircle className="h-4 w-4 text-green-600" />}
                    {pipeline.health < 4 && <AlertTriangle className="h-4 w-4 text-red-600" />}
                    {pipeline.issues.length > 0 && (
                      <Badge variant="outline" className="text-xs">
                        {pipeline.issues.length} issues
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Health Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Saúde do Pipeline</span>
                    <span className="font-medium">{pipeline.health}/10</span>
                  </div>
                  <Progress
                    value={(pipeline.health / 10) * 100}
                    className="h-2"
                  />
                </div>

                {/* Issues */}
                {pipeline.issues.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-muted-foreground">Pontos de atenção:</div>
                    <div className="space-y-1">
                      {pipeline.issues.slice(0, 2).map((issue, index) => (
                        <div key={index} className="flex items-start space-x-2 text-xs">
                          <AlertTriangle className="h-3 w-3 text-yellow-600 mt-0.5 flex-shrink-0" />
                          <span className="text-muted-foreground">{issue}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default PipelineOverview;