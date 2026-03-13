/**
 * Trend Chart Component
 * Simple trend visualization for KPIs and metrics using lightweight charts
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatters, cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, BarChart3 } from 'lucide-react';

export interface TrendDataPoint {
  label: string;
  value: number;
  timestamp?: string | Date;
  color?: string;
}

export interface TrendChartProps {
  data: TrendDataPoint[];
  title?: string;
  description?: string;
  format?: 'currency' | 'number' | 'percentage';
  height?: number;
  showTrend?: boolean;
  showGrid?: boolean;
  color?: string;
  gradient?: boolean;
  loading?: boolean;
  error?: string | null;
  className?: string;
}

// Simple SVG line chart implementation
const SimpleTrendChart: React.FC<{
  data: TrendDataPoint[];
  width: number;
  height: number;
  color: string;
  gradient?: boolean;
  showGrid?: boolean;
}> = ({ data, width, height, color, gradient = true, showGrid = true }) => {
  const padding = 20;
  const chartWidth = width - (padding * 2);
  const chartHeight = height - (padding * 2);

  // Calculate scales
  const values = data.map(d => d.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = maxValue - minValue || 1;

  // Generate path points
  const points = data.map((d, i) => ({
    x: padding + (i * chartWidth) / Math.max(data.length - 1, 1),
    y: padding + chartHeight - ((d.value - minValue) / valueRange) * chartHeight
  }));

  // Create path string
  const pathD = points.reduce((path, point, i) => {
    return path + (i === 0 ? `M ${point.x} ${point.y}` : ` L ${point.x} ${point.y}`);
  }, '');

  // Create area path for gradient
  const areaD = pathD + ` L ${points[points.length - 1].x} ${height - padding} L ${padding} ${height - padding} Z`;

  return (
    <svg width={width} height={height} className="overflow-visible">
      {/* Grid lines */}
      {showGrid && (
        <g className="opacity-20">
          {/* Horizontal lines */}
          {Array.from({ length: 5 }, (_, i) => (
            <line
              key={`h-${i}`}
              x1={padding}
              y1={padding + (i * chartHeight) / 4}
              x2={width - padding}
              y2={padding + (i * chartHeight) / 4}
              stroke="currentColor"
              strokeWidth="1"
            />
          ))}
          {/* Vertical lines */}
          {data.length > 1 && Array.from({ length: Math.min(data.length, 7) }, (_, i) => (
            <line
              key={`v-${i}`}
              x1={padding + (i * chartWidth) / (Math.min(data.length, 7) - 1)}
              y1={padding}
              x2={padding + (i * chartWidth) / (Math.min(data.length, 7) - 1)}
              y2={height - padding}
              stroke="currentColor"
              strokeWidth="1"
            />
          ))}
        </g>
      )}

      {/* Gradient definition */}
      {gradient && (
        <defs>
          <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.05" />
          </linearGradient>
        </defs>
      )}

      {/* Area fill */}
      {gradient && data.length > 1 && (
        <path
          d={areaD}
          fill={`url(#gradient-${color})`}
        />
      )}

      {/* Line */}
      {data.length > 1 && (
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="2"
          className="drop-shadow-sm"
        />
      )}

      {/* Data points */}
      {points.map((point, i) => (
        <circle
          key={i}
          cx={point.x}
          cy={point.y}
          r="3"
          fill={color}
          stroke="white"
          strokeWidth="2"
          className="drop-shadow-sm"
        />
      ))}
    </svg>
  );
};

// Sparkline component for compact trends
export const Sparkline: React.FC<{
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  className?: string;
}> = ({ data, width = 100, height = 30, color = '#3b82f6', className }) => {
  if (data.length < 2) return null;

  const padding = 2;
  const chartWidth = width - (padding * 2);
  const chartHeight = height - (padding * 2);

  const minValue = Math.min(...data);
  const maxValue = Math.max(...data);
  const valueRange = maxValue - minValue || 1;

  const points = data.map((value, i) => ({
    x: padding + (i * chartWidth) / (data.length - 1),
    y: padding + chartHeight - ((value - minValue) / valueRange) * chartHeight
  }));

  const pathD = points.reduce((path, point, i) => {
    return path + (i === 0 ? `M ${point.x} ${point.y}` : ` L ${point.x} ${point.y}`);
  }, '');

  return (
    <svg width={width} height={height} className={cn('overflow-visible', className)}>
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
      />
    </svg>
  );
};

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  title,
  description,
  format = 'number',
  height = 200,
  showTrend = true,
  showGrid = true,
  color = '#3b82f6',
  gradient = true,
  loading = false,
  error = null,
  className
}) => {
  // Calculate trend
  const trend = useMemo(() => {
    if (data.length < 2) return null;

    const firstValue = data[0].value;
    const lastValue = data[data.length - 1].value;
    const change = lastValue - firstValue;
    const changePercent = firstValue !== 0 ? (change / firstValue) * 100 : 0;

    return {
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'stable',
      value: change,
      percent: changePercent,
      isPositive: change > 0
    };
  }, [data]);

  // Format value based on type
  const formatValue = (value: number): string => {
    switch (format) {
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

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          {title && <div className="h-5 bg-muted rounded animate-pulse" />}
          {description && <div className="h-4 bg-muted rounded animate-pulse mt-2" />}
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
            <BarChart3 className="h-8 w-8 text-destructive mx-auto mb-2" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          {title && <CardTitle className="text-base">{title}</CardTitle>}
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </CardHeader>
        <CardContent>
          <div
            className="flex items-center justify-center text-muted-foreground"
            style={{ height: height }}
          >
            <div className="text-center">
              <BarChart3 className="h-8 w-8 mx-auto mb-2" />
              <p className="text-sm">Sem dados disponíveis</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const TrendIcon = trend?.direction === 'up' ? TrendingUp :
                   trend?.direction === 'down' ? TrendingDown : Minus;

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            {title && <CardTitle className="text-base">{title}</CardTitle>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>

          {showTrend && trend && (
            <div className="flex items-center space-x-2">
              <div className={cn(
                'flex items-center space-x-1 text-sm',
                trend.isPositive ? 'text-green-600' : 'text-red-600'
              )}>
                <TrendIcon className="h-3 w-3" />
                <span>{formatters.percent(Math.abs(trend.percent))}</span>
              </div>
              <Badge variant={trend.isPositive ? 'default' : 'destructive'} className="text-xs">
                {trend.direction === 'up' ? 'Alta' : trend.direction === 'down' ? 'Baixa' : 'Estável'}
              </Badge>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {/* Current value */}
        <div className="mb-4">
          <div className="text-2xl font-bold">
            {formatValue(data[data.length - 1].value)}
          </div>
          {data.length > 1 && (
            <div className="text-sm text-muted-foreground">
              Anterior: {formatValue(data[data.length - 2].value)}
            </div>
          )}
        </div>

        {/* Chart */}
        <div className="w-full">
          <SimpleTrendChart
            data={data}
            width={400}
            height={height}
            color={color}
            gradient={gradient}
            showGrid={showGrid}
          />
        </div>

        {/* Data labels */}
        {data.length <= 7 && (
          <div className="flex justify-between mt-3 text-xs text-muted-foreground">
            {data.map((point, i) => (
              <div key={i} className="text-center">
                <div>{point.label}</div>
                <div className="font-medium">{formatValue(point.value)}</div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Mini trend component for inline display
export const MiniTrend: React.FC<{
  data: number[];
  format?: 'currency' | 'number' | 'percentage';
  showValue?: boolean;
  className?: string;
}> = ({ data, format = 'number', showValue = true, className }) => {
  if (data.length < 2) return null;

  const lastValue = data[data.length - 1];
  const previousValue = data[data.length - 2];
  const change = lastValue - previousValue;
  const isPositive = change >= 0;

  const formatValue = (value: number): string => {
    switch (format) {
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

  return (
    <div className={cn('flex items-center space-x-2', className)}>
      <Sparkline
        data={data}
        width={60}
        height={20}
        color={isPositive ? '#10b981' : '#ef4444'}
      />
      {showValue && (
        <div className={cn(
          'text-sm font-medium',
          isPositive ? 'text-green-600' : 'text-red-600'
        )}>
          {formatValue(lastValue)}
        </div>
      )}
    </div>
  );
};

export default TrendChart;