/**
 * Enhanced Metrics Grid Component
 * Comprehensive metrics display with filtering, sorting, and responsive layout
 */

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { KPICard, KPIGrid } from './KPICard';
import { formatters, cn } from '@/lib/utils';
import {
  Filter,
  BarChart3,
  TrendingUp,
  Target,
  DollarSign,
  Users,
  Clock,
  Activity,
  RefreshCw
} from 'lucide-react';
import type { KPI, DashboardData } from '@/types/mcp-types';

export interface MetricsGridProps {
  data: DashboardData | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  className?: string;
}

// Define metric categories for better organization
const METRIC_CATEGORIES = {
  revenue: {
    label: 'Receita',
    icon: DollarSign,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200'
  },
  performance: {
    label: 'Performance',
    icon: TrendingUp,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200'
  },
  activity: {
    label: 'Atividade',
    icon: Activity,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200'
  },
  pipeline: {
    label: 'Pipeline',
    icon: BarChart3,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200'
  }
};

export const MetricsGrid: React.FC<MetricsGridProps> = ({
  data,
  loading = false,
  error = null,
  onRefresh,
  className
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');

  // Categorize KPIs based on their names and types
  const categorizedKPIs = useMemo(() => {
    if (!data?.kpis) return { all: [], revenue: [], performance: [], activity: [], pipeline: [] };

    const categories = {
      all: data.kpis,
      revenue: [] as KPI[],
      performance: [] as KPI[],
      activity: [] as KPI[],
      pipeline: [] as KPI[]
    };

    data.kpis.forEach(kpi => {
      const name = kpi.name.toLowerCase();

      if (name.includes('receita') || name.includes('revenue') || name.includes('valor') || kpi.format === 'currency') {
        categories.revenue.push(kpi);
      } else if (name.includes('taxa') || name.includes('rate') || name.includes('conversão') || name.includes('conversion')) {
        categories.performance.push(kpi);
      } else if (name.includes('ativo') || name.includes('active') || name.includes('novo') || name.includes('new')) {
        categories.activity.push(kpi);
      } else if (name.includes('pipeline') || name.includes('deal') || name.includes('etapa')) {
        categories.pipeline.push(kpi);
      } else {
        categories.performance.push(kpi); // Default to performance
      }
    });

    return categories;
  }, [data?.kpis]);

  // Get current category KPIs
  const currentKPIs = categorizedKPIs[selectedCategory as keyof typeof categorizedKPIs] || [];

  // Summary metrics from dashboard data
  const summaryMetrics = useMemo(() => {
    if (!data?.dealsOverview) return [];

    return [
      {
        label: 'Total de Deals',
        value: data.dealsOverview.total,
        format: 'number' as const,
        change: undefined,
        trend: undefined,
        icon: Target
      },
      {
        label: 'Valor Total',
        value: data.dealsOverview.totalValue,
        format: 'currency' as const,
        change: undefined,
        trend: undefined,
        icon: DollarSign
      },
      {
        label: 'Taxa de Conversão',
        value: data.dealsOverview.winRate * 100,
        format: 'percentage' as const,
        change: undefined,
        trend: data.dealsOverview.winRate > 0.3 ? 'up' as const : 'stable' as const,
        icon: TrendingUp
      },
      {
        label: 'Valor Médio',
        value: data.dealsOverview.averageDealValue,
        format: 'currency' as const,
        change: undefined,
        trend: undefined,
        icon: BarChart3
      }
    ];
  }, [data?.dealsOverview]);

  if (loading && !data) {
    return (
      <div className={cn('space-y-6', className)}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-muted rounded w-20"></div>
                  <div className="h-8 bg-muted rounded w-16"></div>
                  <div className="h-3 bg-muted rounded w-12"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header with controls */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Métricas do Dashboard</h2>
          <p className="text-muted-foreground">
            Visão geral das principais métricas de performance
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode(viewMode === 'cards' ? 'compact' : 'cards')}
          >
            {viewMode === 'cards' ? 'Compacto' : 'Expandido'}
          </Button>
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

      {/* Summary Cards */}
      {summaryMetrics.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {summaryMetrics.map((metric, index) => {
            const IconComponent = metric.icon;
            return (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-muted-foreground">
                        {metric.label}
                      </p>
                      <p className="text-2xl font-bold">
                        {metric.format === 'currency' ? formatters.currency(Number(metric.value)) :
                         metric.format === 'percentage' ? formatters.percent(Number(metric.value)) :
                         formatters.number(Number(metric.value))}
                      </p>
                    </div>
                    <div className="p-2 bg-muted/50 rounded-lg">
                      <IconComponent className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                  {metric.trend && (
                    <div className="mt-2">
                      <Badge variant={metric.trend === 'up' ? 'default' : 'secondary'}>
                        {metric.trend === 'up' ? 'Positivo' : 'Estável'}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* KPI Categories */}
      {currentKPIs.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center space-x-2">
                  <Filter className="h-5 w-5" />
                  <span>KPIs por Categoria</span>
                </CardTitle>
                <CardDescription>
                  {currentKPIs.length} métricas na categoria selecionada
                </CardDescription>
              </div>
              <Badge variant="outline">
                {data?.kpis?.length || 0} total
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="revenue">Receita</TabsTrigger>
                <TabsTrigger value="performance">Performance</TabsTrigger>
                <TabsTrigger value="activity">Atividade</TabsTrigger>
                <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
              </TabsList>

              <div className="mt-6">
                <KPIGrid
                  kpis={currentKPIs}
                  loading={loading}
                  error={error}
                  columns={{ sm: 1, md: 2, lg: 3, xl: 4 }}
                  compact={viewMode === 'compact'}
                  showTrends={true}
                  showIcons={true}
                  onRetry={onRefresh}
                />
              </div>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Pipeline Metrics */}
      {data?.pipelineMetrics && data.pipelineMetrics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Métricas por Pipeline</span>
            </CardTitle>
            <CardDescription>
              Performance detalhada de cada pipeline de vendas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.pipelineMetrics.map((pipeline) => (
                <Card key={pipeline.pipelineId} className="border-l-4 border-l-primary">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center justify-between">
                      <span>{pipeline.pipelineName}</span>
                      <Badge variant="outline">#{pipeline.pipelineId}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Deals</p>
                        <p className="font-medium">{formatters.number(pipeline.totalDeals)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Valor</p>
                        <p className="font-medium">{formatters.currency(pipeline.totalValue)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Idade Média</p>
                        <p className="font-medium">{pipeline.averageAge} dias</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Conversão</p>
                        <p className="font-medium">{formatters.percent(pipeline.conversionRate * 100)}</p>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Performance</span>
                        <Badge variant={pipeline.conversionRate > 0.2 ? 'default' : pipeline.conversionRate > 0.1 ? 'secondary' : 'destructive'}>
                          {pipeline.conversionRate > 0.2 ? 'Boa' : pipeline.conversionRate > 0.1 ? 'Regular' : 'Baixa'}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {error && !data && (
        <Card className="border-destructive/50">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-destructive mb-4">{error}</p>
              {onRefresh && (
                <Button variant="outline" onClick={onRefresh}>
                  Tentar novamente
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!loading && !error && (!data || (data.kpis?.length === 0 && data.pipelineMetrics?.length === 0)) && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Nenhuma métrica disponível</h3>
              <p className="text-muted-foreground mb-4">
                Não há dados de métricas para exibir no momento.
              </p>
              {onRefresh && (
                <Button variant="outline" onClick={onRefresh}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Recarregar dados
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MetricsGrid;