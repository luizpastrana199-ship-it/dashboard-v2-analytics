/**
 * Professional KPI Card Component
 * Enhanced card component for displaying key performance indicators
 * with Brazilian localization, trend indicators, and loading states
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { formatters, cn } from '@/lib/utils';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Clock,
  Target,
  DollarSign,
  Users,
  BarChart3,
  type LucideIcon
} from 'lucide-react';
import type { KPI } from '@/types/mcp-types';

// Icon mapping for different KPI types
const KPI_ICONS: Record<string, LucideIcon> = {
  'Receita Total': DollarSign,
  'Total Revenue': DollarSign,
  'Valor Médio': Target,
  'Average Deal': Target,
  'Taxa de Conversão': BarChart3,
  'Conversion Rate': BarChart3,
  'Win Rate': BarChart3,
  'Deals Ativos': Users,
  'Active Deals': Users,
  'Tempo Médio': Clock,
  'Average Time': Clock,
  'Pipeline Value': DollarSign,
  'Valor Pipeline': DollarSign,
  default: BarChart3
};

// Color schemes for different trend states
const TREND_COLORS = {
  up: {
    text: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-900/20',
    border: 'border-green-200 dark:border-green-800'
  },
  down: {
    text: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800'
  },
  stable: {
    text: 'text-gray-600 dark:text-gray-400',
    bg: 'bg-gray-50 dark:bg-gray-900/20',
    border: 'border-gray-200 dark:border-gray-800'
  }
};

export interface KPICardProps {
  kpi: KPI;
  loading?: boolean;
  error?: string | null;
  compact?: boolean;
  showTrend?: boolean;
  showIcon?: boolean;
  showProgress?: boolean;
  progressMax?: number;
  className?: string;
  onRetry?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({
  kpi,
  loading = false,
  error = null,
  compact = false,
  showTrend = true,
  showIcon = true,
  showProgress = false,
  progressMax = 100,
  className,
  onRetry
}) => {
  // Get appropriate icon for this KPI
  const IconComponent = KPI_ICONS[kpi.name] || KPI_ICONS.default;

  // Get trend icon and colors
  const TrendIcon = kpi.trend === 'up' ? TrendingUp :
                   kpi.trend === 'down' ? TrendingDown : Minus;

  const trendColors = TREND_COLORS[kpi.trend || 'stable'];

  // Format the main value
  const formatValue = (value: number | string): string => {
    if (typeof value === 'string') return value;

    switch (kpi.format) {
      case 'currency':
        return formatters.currency(value);
      case 'percentage':
        return formatters.percent(value);
      case 'number':
        return formatters.number(value);
      default:
        return value.toString();
    }
  };

  // Format the change value
  const formatChange = (change: number, changeType: 'percentage' | 'absolute' = 'percentage'): string => {
    if (changeType === 'percentage') {
      return `${change > 0 ? '+' : ''}${formatters.percent(Math.abs(change))}`;
    } else {
      return `${change > 0 ? '+' : ''}${formatters.number(change)}`;
    }
  };

  // Calculate progress percentage for progress bar
  const getProgressValue = (): number => {
    if (typeof kpi.value !== 'number') return 0;
    if (kpi.format === 'percentage') return kpi.value;
    return Math.min((kpi.value / progressMax) * 100, 100);
  };

  // Loading skeleton
  if (loading) {
    return (
      <Card className={cn('relative', className)}>
        <CardContent className={compact ? 'p-4' : 'p-6'}>
          <div className="flex items-center justify-between mb-3">
            <Skeleton className="h-4 w-24" />
            {showIcon && <Skeleton className="h-5 w-5 rounded" />}
          </div>
          <Skeleton className="h-8 w-20 mb-2" />
          {showTrend && <Skeleton className="h-4 w-16" />}
          {showProgress && <Skeleton className="h-2 w-full mt-3" />}
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error) {
    return (
      <Card className={cn('relative border-destructive/50', className)}>
        <CardContent className={compact ? 'p-4' : 'p-6'}>
          <div className="flex items-center space-x-2 text-destructive">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-sm">Erro ao carregar</span>
          </div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="text-xs text-destructive/70 hover:text-destructive mt-1 underline"
            >
              Tentar novamente
            </button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(
      'relative transition-all duration-200 hover:shadow-md',
      kpi.trend && showTrend && trendColors.border,
      className
    )}>
      <CardContent className={compact ? 'p-4' : 'p-6'}>
        {/* Header with title and icon */}
        <div className="flex items-center justify-between mb-3">
          <div className="space-y-1">
            <CardDescription className="text-xs font-medium text-muted-foreground">
              {kpi.name}
            </CardDescription>
          </div>
          {showIcon && (
            <div className={cn(
              'p-2 rounded-lg',
              kpi.trend && showTrend ? trendColors.bg : 'bg-muted/50'
            )}>
              <IconComponent className={cn(
                'h-4 w-4',
                kpi.trend && showTrend ? trendColors.text : 'text-muted-foreground'
              )} />
            </div>
          )}
        </div>

        {/* Main Value */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <CardTitle className={cn(
              'font-bold tracking-tight',
              compact ? 'text-xl' : 'text-2xl'
            )}>
              {formatValue(kpi.value)}
            </CardTitle>

            {/* Trend Indicator */}
            {showTrend && kpi.trend && kpi.change !== undefined && (
              <div className={cn(
                'flex items-center space-x-1 text-sm font-medium',
                trendColors.text
              )}>
                <TrendIcon className="h-3 w-3" />
                <span>{formatChange(kpi.change, kpi.changeType)}</span>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          {showProgress && kpi.format === 'percentage' && (
            <div className="space-y-1">
              <Progress
                value={getProgressValue()}
                className="h-2"
              />
            </div>
          )}

          {/* Additional Info */}
          {kpi.previousValue !== undefined && !compact && (
            <div className="text-xs text-muted-foreground">
              Anterior: {formatValue(kpi.previousValue)}
            </div>
          )}
        </div>

        {/* Trend Badge */}
        {showTrend && kpi.trend && compact && (
          <Badge
            variant={kpi.trend === 'up' ? 'default' : kpi.trend === 'down' ? 'destructive' : 'secondary'}
            className="absolute top-2 right-2 text-xs"
          >
            <TrendIcon className="h-3 w-3 mr-1" />
            {kpi.trend === 'up' ? 'Alta' : kpi.trend === 'down' ? 'Baixa' : 'Estável'}
          </Badge>
        )}
      </CardContent>
    </Card>
  );
};

// Skeleton component for loading state
export const KPICardSkeleton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <Card>
      <CardContent className={compact ? 'p-4' : 'p-6'}>
        <div className="flex items-center justify-between mb-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
        <Skeleton className="h-8 w-20 mb-2" />
        <Skeleton className="h-4 w-16" />
      </CardContent>
    </Card>
  );
};

// Grid component for multiple KPI cards
export interface KPIGridProps {
  kpis: KPI[];
  loading?: boolean;
  error?: string | null;
  columns?: {
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  compact?: boolean;
  showTrends?: boolean;
  showIcons?: boolean;
  className?: string;
  onRetry?: () => void;
}

export const KPIGrid: React.FC<KPIGridProps> = ({
  kpis,
  loading = false,
  error = null,
  columns = { sm: 1, md: 2, lg: 3, xl: 4 },
  compact = false,
  showTrends = true,
  showIcons = true,
  className,
  onRetry
}) => {
  const gridClass = cn(
    'grid gap-4',
    `grid-cols-${columns.sm || 1}`,
    `md:grid-cols-${columns.md || 2}`,
    `lg:grid-cols-${columns.lg || 3}`,
    `xl:grid-cols-${columns.xl || 4}`,
    className
  );

  if (loading) {
    return (
      <div className={gridClass}>
        {Array.from({ length: 6 }, (_, i) => (
          <KPICardSkeleton key={i} compact={compact} />
        ))}
      </div>
    );
  }

  if (error && kpis.length === 0) {
    return (
      <Card className="border-destructive/50">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center space-x-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <div className="text-center">
              <h3 className="font-medium">Erro ao carregar KPIs</h3>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="text-sm text-destructive hover:underline mt-2"
                >
                  Tentar novamente
                </button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={gridClass}>
      {kpis.map((kpi, index) => (
        <KPICard
          key={`${kpi.name}-${index}`}
          kpi={kpi}
          compact={compact}
          showTrend={showTrends}
          showIcon={showIcons}
          showProgress={kpi.format === 'percentage'}
          onRetry={onRetry}
        />
      ))}
    </div>
  );
};

export default KPICard;