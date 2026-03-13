/**
 * Activity Feed Component
 * Real-time activity feed with filtering, search, and detailed event display
 */

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { formatters, cn } from '@/lib/utils';
import {
  Activity,
  Clock,
  User,
  Target,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Plus,
  Edit,
  Trash,
  Phone,
  Mail,
  Calendar,
  RefreshCw,
  Filter,
  Search
} from 'lucide-react';
import type { DashboardData } from '@/types/mcp-types';

export interface ActivityFeedProps {
  data: any[] | null; // Recent activity data
  loading?: boolean;
  error?: string | null;
  maxItems?: number;
  showFilters?: boolean;
  showSearch?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
  onRefresh?: () => void;
  onItemClick?: (item: any) => void;
  className?: string;
}

// Activity type configuration
const ACTIVITY_TYPES = {
  deal_created: {
    label: 'Deal criado',
    icon: Plus,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    badge: 'default' as const
  },
  deal_updated: {
    label: 'Deal atualizado',
    icon: Edit,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    badge: 'secondary' as const
  },
  deal_won: {
    label: 'Deal ganho',
    icon: CheckCircle,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    badge: 'default' as const
  },
  deal_lost: {
    label: 'Deal perdido',
    icon: AlertTriangle,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    badge: 'destructive' as const
  },
  deal_moved: {
    label: 'Deal movido',
    icon: TrendingUp,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    badge: 'secondary' as const
  },
  activity_call: {
    label: 'Ligação',
    icon: Phone,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    badge: 'secondary' as const
  },
  activity_email: {
    label: 'E-mail',
    icon: Mail,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    badge: 'secondary' as const
  },
  activity_meeting: {
    label: 'Reunião',
    icon: Calendar,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    badge: 'secondary' as const
  },
  user_login: {
    label: 'Login',
    icon: User,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
    badge: 'outline' as const
  },
  default: {
    label: 'Atividade',
    icon: Activity,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
    badge: 'outline' as const
  }
};

// Activity priority levels
const PRIORITY_LEVELS = {
  high: { label: 'Alta', color: 'text-red-600', badge: 'destructive' as const },
  medium: { label: 'Média', color: 'text-yellow-600', badge: 'warning' as const },
  low: { label: 'Baixa', color: 'text-green-600', badge: 'secondary' as const },
  info: { label: 'Info', color: 'text-blue-600', badge: 'outline' as const }
};

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  data,
  loading = false,
  error = null,
  maxItems = 20,
  showFilters = true,
  showSearch = false,
  autoRefresh = false,
  refreshInterval = 30000,
  onRefresh,
  onItemClick,
  className
}) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Process and enhance activity data
  const processedActivities = useMemo(() => {
    if (!data) return [];

    return data.slice(0, maxItems).map((item) => {
      const activityType = ACTIVITY_TYPES[item.type as keyof typeof ACTIVITY_TYPES] || ACTIVITY_TYPES.default;

      // Determine priority based on activity type and content
      let priority = 'info';
      if (item.type === 'deal_won' || item.type === 'deal_created') priority = 'high';
      else if (item.type === 'deal_lost') priority = 'high';
      else if (item.type === 'deal_moved' || item.type === 'deal_updated') priority = 'medium';
      else priority = 'low';

      return {
        ...item,
        activityType,
        priority: PRIORITY_LEVELS[priority as keyof typeof PRIORITY_LEVELS],
        timestamp: new Date(item.timestamp),
        formattedTime: formatters.relativeTime(item.timestamp),
        formattedDateTime: formatters.dateTime(item.timestamp)
      };
    });
  }, [data, maxItems]);

  // Filter activities
  const filteredActivities = useMemo(() => {
    let filtered = processedActivities;

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(item => item.type === filterType);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.description.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [processedActivities, filterType, searchQuery]);

  // Get unique activity types for filter
  const availableTypes = useMemo(() => {
    const types = new Set(processedActivities.map(item => item.type));
    return Array.from(types).map(type => ({
      value: type,
      label: ACTIVITY_TYPES[type as keyof typeof ACTIVITY_TYPES]?.label || type
    }));
  }, [processedActivities]);

  // Auto refresh effect
  React.useEffect(() => {
    if (!autoRefresh || !onRefresh) return;

    const interval = setInterval(() => {
      onRefresh();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, onRefresh, refreshInterval]);

  if (loading && !data) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-start space-x-3 p-3 border rounded-lg">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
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
            <h3 className="text-lg font-medium mb-2">Erro ao carregar atividades</h3>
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

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>Atividade Recente</span>
            </CardTitle>
            <CardDescription>
              {filteredActivities.length} atividades
              {filterType !== 'all' && ` (filtradas por ${availableTypes.find(t => t.value === filterType)?.label})`}
            </CardDescription>
          </div>
          <div className="flex items-center space-x-2">
            {autoRefresh && (
              <Badge variant="outline" className="text-xs">
                <RefreshCw className="h-3 w-3 mr-1" />
                Auto
              </Badge>
            )}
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
        {/* Filters and Search */}
        {(showFilters || showSearch) && (
          <div className="mb-4 space-y-3">
            {showFilters && availableTypes.length > 1 && (
              <div className="flex items-center space-x-2 flex-wrap">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Button
                  variant={filterType === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterType('all')}
                >
                  Todos
                </Button>
                {availableTypes.slice(0, 5).map(type => (
                  <Button
                    key={type.value}
                    variant={filterType === type.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilterType(type.value)}
                  >
                    {type.label}
                  </Button>
                ))}
              </div>
            )}

            {showSearch && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Buscar atividades..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-2 w-full border border-input rounded-md text-sm bg-background"
                />
              </div>
            )}
          </div>
        )}

        {/* Activity List */}
        {filteredActivities.length > 0 ? (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredActivities.map((activity, index) => {
              const IconComponent = activity.activityType.icon;

              return (
                <div
                  key={activity.id || index}
                  className={cn(
                    'flex items-start space-x-3 p-3 rounded-lg border transition-colors',
                    activity.activityType.borderColor,
                    activity.activityType.bgColor,
                    onItemClick && 'cursor-pointer hover:shadow-sm'
                  )}
                  onClick={() => onItemClick?.(activity)}
                >
                  {/* Activity Icon */}
                  <div className={cn(
                    'p-2 rounded-full flex-shrink-0',
                    activity.priority.color
                  )}>
                    <IconComponent className="h-4 w-4" />
                  </div>

                  {/* Activity Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground leading-tight">
                          {activity.description}
                        </p>

                        {/* Metadata */}
                        <div className="flex items-center space-x-3 mt-1">
                          <span className="text-xs text-muted-foreground">
                            {activity.formattedTime}
                          </span>

                          {activity.entityType && activity.entityId && (
                            <Badge variant="outline" className="text-xs">
                              {activity.entityType} #{activity.entityId}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Priority and Type Badges */}
                      <div className="flex items-center space-x-1 flex-shrink-0">
                        <Badge variant={activity.activityType.badge} className="text-xs">
                          {activity.activityType.label}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">
              {data && data.length > 0 ? 'Nenhuma atividade encontrada' : 'Nenhuma atividade recente'}
            </h3>
            <p className="text-muted-foreground">
              {searchQuery || filterType !== 'all'
                ? 'Tente ajustar os filtros ou busca'
                : 'Atividades aparecerão aqui conforme ocorrem'
              }
            </p>
          </div>
        )}

        {/* Load More */}
        {data && data.length > maxItems && (
          <div className="text-center pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Mostrando {maxItems} de {data.length} atividades
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityFeed;