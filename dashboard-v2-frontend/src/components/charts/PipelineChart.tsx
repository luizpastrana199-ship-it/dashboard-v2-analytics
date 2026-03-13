/**
 * Pipeline Chart Component
 * Visual representation of pipeline stages, conversion rates, and deal flow
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { formatters, cn } from '@/lib/utils';
import { BarChart3, TrendingDown, Users, DollarSign, Clock, ArrowRight } from 'lucide-react';

export interface PipelineStage {
  id: number;
  name: string;
  deals: number;
  value: number;
  conversionRate?: number;
  averageTime?: number;
  color?: string;
}

export interface PipelineChartProps {
  pipelineId: number;
  pipelineName: string;
  stages: PipelineStage[];
  totalDeals: number;
  totalValue: number;
  showConversionRates?: boolean;
  showValues?: boolean;
  showFlow?: boolean;
  height?: number;
  loading?: boolean;
  error?: string | null;
  onStageClick?: (stage: PipelineStage) => void;
  className?: string;
}

// Stage colors for visual distinction
const STAGE_COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Red
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
  '#84cc16', // Lime
  '#f97316'  // Orange
];

// Funnel visualization component
const FunnelChart: React.FC<{
  stages: PipelineStage[];
  totalDeals: number;
  showValues: boolean;
  showConversionRates: boolean;
  height: number;
  onStageClick?: (stage: PipelineStage) => void;
}> = ({ stages, totalDeals, showValues, showConversionRates, height, onStageClick }) => {
  const maxWidth = 300;
  const stageHeight = Math.max((height - 40) / stages.length, 40);

  return (
    <div className="relative flex flex-col items-center" style={{ height }}>
      {stages.map((stage, index) => {
        // Calculate width based on deal count relative to first stage
        const widthPercentage = Math.max((stage.deals / stages[0].deals) * 100, 10);
        const width = (widthPercentage / 100) * maxWidth;

        const color = stage.color || STAGE_COLORS[index % STAGE_COLORS.length];
        const nextStage = stages[index + 1];
        const conversionToNext = nextStage ? ((nextStage.deals / stage.deals) * 100) : 100;

        return (
          <div key={stage.id} className="flex flex-col items-center mb-2">
            {/* Stage Box */}
            <div
              className={cn(
                'flex items-center justify-center rounded-lg text-white font-medium text-sm transition-all duration-200',
                onStageClick && 'cursor-pointer hover:shadow-lg hover:scale-105'
              )}
              style={{
                width: width,
                height: stageHeight,
                backgroundColor: color,
                minWidth: 120
              }}
              onClick={() => onStageClick?.(stage)}
            >
              <div className="text-center">
                <div className="font-semibold">{stage.deals}</div>
                <div className="text-xs opacity-90">{stage.name}</div>
              </div>
            </div>

            {/* Stage Details */}
            <div className="mt-1 text-center text-xs text-muted-foreground space-y-1">
              {showValues && (
                <div>{formatters.currency(stage.value)}</div>
              )}
              {showConversionRates && index < stages.length - 1 && (
                <div className="flex items-center space-x-1">
                  <TrendingDown className="h-3 w-3" />
                  <span>{conversionToNext.toFixed(1)}%</span>
                </div>
              )}
              {stage.averageTime && (
                <div className="flex items-center space-x-1">
                  <Clock className="h-3 w-3" />
                  <span>{stage.averageTime}d</span>
                </div>
              )}
            </div>

            {/* Arrow to next stage */}
            {index < stages.length - 1 && (
              <div className="flex items-center justify-center my-1">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Bar chart for stage comparison
const StageBarChart: React.FC<{
  stages: PipelineStage[];
  metric: 'deals' | 'value';
  height: number;
  onStageClick?: (stage: PipelineStage) => void;
}> = ({ stages, metric, height, onStageClick }) => {
  const maxValue = Math.max(...stages.map(s => metric === 'deals' ? s.deals : s.value));
  const barHeight = Math.max((height - 60) / stages.length, 30);

  return (
    <div className="space-y-2" style={{ height }}>
      {stages.map((stage, index) => {
        const value = metric === 'deals' ? stage.deals : stage.value;
        const percentage = (value / maxValue) * 100;
        const color = stage.color || STAGE_COLORS[index % STAGE_COLORS.length];

        return (
          <div key={stage.id} className="flex items-center space-x-3">
            <div className="w-24 text-sm font-medium text-right truncate">
              {stage.name}
            </div>

            <div className="flex-1 relative">
              <div
                className={cn(
                  'rounded-md transition-all duration-200',
                  onStageClick && 'cursor-pointer hover:shadow-md'
                )}
                style={{
                  height: barHeight,
                  width: `${percentage}%`,
                  backgroundColor: color,
                  minWidth: '20px'
                }}
                onClick={() => onStageClick?.(stage)}
              />
            </div>

            <div className="w-20 text-sm text-right">
              {metric === 'deals' ?
                formatters.number(stage.deals) :
                formatters.currency(stage.value)
              }
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Conversion rate flow visualization
const ConversionFlow: React.FC<{
  stages: PipelineStage[];
  height: number;
}> = ({ stages, height }) => {
  const conversionRates = stages.slice(0, -1).map((stage, index) => {
    const nextStage = stages[index + 1];
    return {
      from: stage.name,
      to: nextStage.name,
      rate: (nextStage.deals / stage.deals) * 100,
      lost: stage.deals - nextStage.deals
    };
  });

  return (
    <div className="space-y-4" style={{ height }}>
      {conversionRates.map((conversion, index) => (
        <div key={index} className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{conversion.from} → {conversion.to}</span>
            <Badge variant={conversion.rate > 50 ? 'default' : conversion.rate > 30 ? 'warning' : 'destructive'}>
              {conversion.rate.toFixed(1)}%
            </Badge>
          </div>

          <Progress
            value={conversion.rate}
            className="h-2"
          />

          <div className="text-xs text-muted-foreground">
            {conversion.lost} deals perdidos nesta transição
          </div>
        </div>
      ))}
    </div>
  );
};

export const PipelineChart: React.FC<PipelineChartProps> = ({
  pipelineId,
  pipelineName,
  stages,
  totalDeals,
  totalValue,
  showConversionRates = true,
  showValues = true,
  showFlow = false,
  height = 400,
  loading = false,
  error = null,
  onStageClick,
  className
}) => {
  // Calculate pipeline summary
  const pipelineSummary = useMemo(() => {
    if (stages.length === 0) return null;

    const firstStage = stages[0];
    const lastStage = stages[stages.length - 1];
    const overallConversion = firstStage.deals > 0 ? (lastStage.deals / firstStage.deals) * 100 : 0;

    // Find bottleneck (stage with lowest conversion to next)
    let bottleneck = null;
    let lowestConversion = 100;

    for (let i = 0; i < stages.length - 1; i++) {
      const current = stages[i];
      const next = stages[i + 1];
      const conversion = current.deals > 0 ? (next.deals / current.deals) * 100 : 0;

      if (conversion < lowestConversion) {
        lowestConversion = conversion;
        bottleneck = { from: current.name, to: next.name, rate: conversion };
      }
    }

    return {
      overallConversion,
      bottleneck,
      totalStages: stages.length,
      averageStageValue: stages.reduce((sum, s) => sum + s.value, 0) / stages.length
    };
  }, [stages]);

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <div className="h-6 bg-muted rounded animate-pulse" />
          <div className="h-4 bg-muted rounded animate-pulse mt-2" />
        </CardHeader>
        <CardContent>
          <div
            className="bg-muted rounded animate-pulse"
            style={{ height: height }}
          />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={cn('border-destructive/50', className)}>
        <CardContent className="pt-6">
          <div className="text-center">
            <BarChart3 className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Erro ao carregar pipeline</h3>
            <p className="text-muted-foreground">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (stages.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BarChart3 className="h-5 w-5" />
            <span>{pipelineName}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Sem etapas configuradas</h3>
            <p className="text-muted-foreground">
              Este pipeline não possui etapas configuradas.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>{pipelineName}</span>
              <Badge variant="outline">#{pipelineId}</Badge>
            </CardTitle>
            <CardDescription>
              {totalDeals} deals • {formatters.currency(totalValue)} • {stages.length} etapas
            </CardDescription>
          </div>

          {pipelineSummary && (
            <div className="text-right">
              <div className="text-lg font-bold">
                {pipelineSummary.overallConversion.toFixed(1)}%
              </div>
              <div className="text-xs text-muted-foreground">
                Conversão geral
              </div>
            </div>
          )}
        </div>

        {/* Pipeline Summary Stats */}
        {pipelineSummary && (
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="font-bold text-blue-600">{stages.length}</div>
              <div className="text-xs text-blue-600">Etapas</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="font-bold text-green-600">{totalDeals}</div>
              <div className="text-xs text-green-600">Total Deals</div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="font-bold text-purple-600">
                {formatters.currency(pipelineSummary.averageStageValue)}
              </div>
              <div className="text-xs text-purple-600">Valor Médio</div>
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent>
        {showFlow ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Funnel View */}
            <div>
              <h3 className="text-sm font-medium mb-4">Funil de Conversão</h3>
              <FunnelChart
                stages={stages}
                totalDeals={totalDeals}
                showValues={showValues}
                showConversionRates={showConversionRates}
                height={height / 2}
                onStageClick={onStageClick}
              />
            </div>

            {/* Conversion Flow */}
            <div>
              <h3 className="text-sm font-medium mb-4">Taxa de Conversão</h3>
              <ConversionFlow
                stages={stages}
                height={height / 2}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Main Pipeline Visualization */}
            <div>
              <FunnelChart
                stages={stages}
                totalDeals={totalDeals}
                showValues={showValues}
                showConversionRates={showConversionRates}
                height={height * 0.7}
                onStageClick={onStageClick}
              />
            </div>

            {/* Stage Details Table */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Detalhes por Etapa</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stages.map((stage, index) => {
                  const nextStage = stages[index + 1];
                  const conversionRate = nextStage ? ((nextStage.deals / stage.deals) * 100) : null;

                  return (
                    <div
                      key={stage.id}
                      className={cn(
                        'p-3 border rounded-lg space-y-2',
                        onStageClick && 'cursor-pointer hover:shadow-md hover:border-primary/50'
                      )}
                      onClick={() => onStageClick?.(stage)}
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">{stage.name}</h4>
                        <Badge variant="outline">{stage.deals} deals</Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground">Valor:</span>
                          <span className="ml-1 font-medium">
                            {formatters.currency(stage.value)}
                          </span>
                        </div>
                        {conversionRate !== null && (
                          <div>
                            <span className="text-muted-foreground">Conversão:</span>
                            <span className={cn(
                              'ml-1 font-medium',
                              conversionRate > 50 ? 'text-green-600' :
                              conversionRate > 30 ? 'text-yellow-600' : 'text-red-600'
                            )}>
                              {conversionRate.toFixed(1)}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Bottleneck Alert */}
        {pipelineSummary?.bottleneck && pipelineSummary.bottleneck.rate < 30 && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start space-x-2">
              <TrendingDown className="h-4 w-4 text-yellow-600 mt-0.5" />
              <div className="text-sm">
                <div className="font-medium text-yellow-800">Gargalo Identificado</div>
                <div className="text-yellow-700">
                  Baixa conversão de "{pipelineSummary.bottleneck.from}" para "{pipelineSummary.bottleneck.to}"
                  ({pipelineSummary.bottleneck.rate.toFixed(1)}%). Esta etapa pode precisar de otimização.
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PipelineChart;