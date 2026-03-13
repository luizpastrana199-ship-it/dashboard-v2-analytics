import { useRealTimeDashboard } from '../hooks/useDashboardData';
import { useKPIMetrics } from '../hooks/useKPIMetrics';
import { usePipelineMetrics } from '../hooks/usePipelineMetrics';
import { useMCPConnection } from '../hooks/useMCPData';
import { MCPErrorBoundary } from '../components/MCP/MCPErrorBoundary';
import { MCPStatus } from '../components/MCP/MCPStatus';
import { KPIGrid } from '../components/dashboard/KPICard';
import { MetricsGrid } from '../components/dashboard/MetricsGrid';
import { PipelineOverview } from '../components/dashboard/PipelineOverview';
import { ActivityFeed } from '../components/dashboard/ActivityFeed';
import { AIInsights } from '../components/dashboard/AIInsights';
import { TrendChart } from '../components/charts/TrendChart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { formatters } from '@/lib/utils';
import { TrendingUp, TrendingDown, Activity, AlertTriangle, Lightbulb, Target, BarChart3, Brain, Zap } from 'lucide-react';

const Dashboard = () => {
  const {
    dashboard,
    activity,
    kpis,
    loading,
    error,
    refresh,
    isStale
  } = useRealTimeDashboard('30d', 60000); // Real-time updates every minute

  // Enhanced KPI metrics with categorization and health indicators
  const {
    kpis: enhancedKPIs,
    categorizedKPIs,
    summary: kpiSummary,
    insights: kpiInsights,
    loading: kpiLoading,
    error: kpiError,
    refresh: refreshKPIs
  } = useKPIMetrics({
    timeRange: '30d',
    includeComparison: true,
    includeTrends: true,
    autoRefresh: true,
    refreshInterval: 3 * 60 * 1000 // 3 minutes
  });

  // Enhanced pipeline metrics with health analysis
  const {
    metrics: pipelineMetrics,
    summary: pipelineSummary,
    insights: pipelineInsights,
    loading: pipelineLoading,
    error: pipelineError,
    refresh: refreshPipelines
  } = usePipelineMetrics({
    timeRange: '30d',
    includeHealthAnalysis: true,
    includeBottlenecks: true,
    autoRefresh: true,
    refreshInterval: 5 * 60 * 1000 // 5 minutes
  });

  const {
    status,
    isConnected,
    retryCount
  } = useMCPConnection();

  if (loading && !dashboard.data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando dados via MCP...</p>
        </div>
      </div>
    );
  }

  return (
    <MCPErrorBoundary
      enableRecovery={true}
      showDetails={import.meta.env.DEV}
    >
      <div className="space-y-6">
        {/* Header with MCP Status */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard V2</h1>
            <p className="text-muted-foreground">
              Análises em tempo real powered by MCP + Claude Agent SDK
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <MCPStatus showDetails={false} showControls={false} />
            <Button
              onClick={refresh}
              disabled={loading}
              variant="outline"
            >
              {loading ? 'Atualizando...' : 'Atualizar'}
            </Button>
          </div>
        </div>

        {/* Error State */}
        {error && !dashboard.data && (
          <Card className="border-destructive">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <div>
                  <h3 className="font-medium">Erro de Conexão</h3>
                  <p className="text-sm text-muted-foreground mt-1">{error}</p>
                  <Button
                    variant="link"
                    className="mt-2 h-auto p-0 text-destructive"
                    onClick={refresh}
                  >
                    Tentar novamente
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stale Data Warning */}
        {isStale && dashboard.data && (
          <Card className="border-yellow-500 bg-yellow-50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  <span className="text-sm text-yellow-800">
                    Dados podem estar desatualizados. Último update: {dashboard.lastFetch?.toLocaleTimeString()}
                  </span>
                </div>
                <Button
                  variant="link"
                  className="h-auto p-0 text-yellow-600"
                  onClick={refresh}
                >
                  Atualizar agora
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Enhanced KPI Grid */}
        {enhancedKPIs && enhancedKPIs.length > 0 ? (
          <KPIGrid
            kpis={enhancedKPIs}
            loading={kpiLoading}
            error={kpiError}
            columns={{ sm: 1, md: 2, lg: 3, xl: 6 }}
            compact={false}
            showTrends={true}
            showIcons={true}
            onRetry={refreshKPIs}
          />
        ) : kpis.data && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {kpis.data.map((kpi) => {
              const TrendIcon = kpi.trend === 'up' ? TrendingUp : kpi.trend === 'down' ? TrendingDown : Activity;
              const trendColor = kpi.trend === 'up' ? 'text-green-600' : kpi.trend === 'down' ? 'text-red-600' : 'text-muted-foreground';

              return (
                <Card key={kpi.name}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground">{kpi.name}</p>
                        <p className="text-2xl font-bold">
                          {kpi.format === 'currency' ? formatters.currency(Number(kpi.value)) :
                           kpi.format === 'percentage' ? formatters.percent(Number(kpi.value)) :
                           formatters.number(Number(kpi.value))}
                        </p>
                      </div>
                      <div className={`flex items-center space-x-1 ${trendColor}`}>
                        <TrendIcon className="h-4 w-4" />
                        {kpi.change !== undefined && (
                          <span className="text-sm">
                            {kpi.changeType === 'percentage' ? formatters.percent(kpi.change) : kpi.change}
                          </span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Main Dashboard Content with Enhanced Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="metrics">Métricas</TabsTrigger>
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="activity">Atividade</TabsTrigger>
            <TabsTrigger value="insights">AI Insights</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Enhanced Sales Overview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Target className="h-5 w-5" />
                    <span>Resumo de Vendas</span>
                    {pipelineSummary && (
                      <Badge variant="outline">
                        {pipelineSummary.totalPipelines} pipelines
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    Performance geral do sistema de vendas
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {dashboard.data ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 bg-primary/10 rounded-lg">
                          <div className="text-2xl font-bold text-primary">
                            {dashboard.data.dealsOverview.total}
                          </div>
                          <div className="text-sm text-muted-foreground">Total Deals</div>
                        </div>
                        <div className="text-center p-4 bg-green-50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">
                            {formatters.currency(dashboard.data.dealsOverview.totalValue)}
                          </div>
                          <div className="text-sm text-green-600">Valor Total</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-3 bg-secondary rounded">
                          <div className="font-bold">{dashboard.data.dealsOverview.won}</div>
                          <div className="text-xs text-muted-foreground">Ganhos</div>
                        </div>
                        <div className="p-3 bg-secondary rounded">
                          <div className="font-bold">{dashboard.data.dealsOverview.open}</div>
                          <div className="text-xs text-muted-foreground">Abertos</div>
                        </div>
                        <div className="p-3 bg-secondary rounded">
                          <div className="font-bold">{dashboard.data.dealsOverview.lost}</div>
                          <div className="text-xs text-muted-foreground">Perdidos</div>
                        </div>
                      </div>

                      <div className="text-center p-4 bg-purple-50 rounded-lg">
                        <div className="font-bold text-purple-600">
                          {formatters.percent(dashboard.data.dealsOverview.winRate * 100)}
                        </div>
                        <div className="text-sm text-purple-600">Taxa de Conversão</div>
                        <Progress
                          value={dashboard.data.dealsOverview.winRate * 100}
                          className="mt-2"
                        />
                      </div>

                      {/* Pipeline Health Summary */}
                      {pipelineSummary && (
                        <div className="pt-4 border-t">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">Saúde dos Pipelines</span>
                            <Badge variant={pipelineSummary.averageHealthScore >= 7 ? 'default' : 'warning'}>
                              {pipelineSummary.averageHealthScore.toFixed(1)}/10
                            </Badge>
                          </div>
                          <Progress
                            value={(pipelineSummary.averageHealthScore / 10) * 100}
                            className="h-2"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground mt-1">
                            <span>{pipelineSummary.healthyPipelines} saudáveis</span>
                            <span>{pipelineSummary.criticalPipelines} críticos</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-muted-foreground">Carregando dados de vendas...</div>
                  )}
                </CardContent>
              </Card>

              {/* Enhanced System Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Activity className="h-5 w-5" />
                    <span>Status do Sistema</span>
                    <Zap className="h-4 w-4 text-yellow-500" />
                  </CardTitle>
                  <CardDescription>
                    Métricas de performance e conectividade
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* MCP Connection */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">MCP Status</span>
                      <Badge variant={isConnected ? "default" : "destructive"}>
                        {status}
                      </Badge>
                    </div>

                    <Separator />

                    {/* Data Freshness */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Última Atualização</span>
                      <span className="text-sm font-medium">
                        {dashboard.lastFetch ? formatters.relativeTime(dashboard.lastFetch) : 'Nunca'}
                      </span>
                    </div>

                    {/* KPI Health */}
                    {kpiSummary && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">KPIs Saudáveis</span>
                          <Badge variant="outline">
                            {kpiSummary.healthyKPIs}/{kpiSummary.totalKPIs}
                          </Badge>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">Saúde Geral</span>
                            <span>{kpiSummary.healthPercentage.toFixed(0)}%</span>
                          </div>
                          <Progress
                            value={kpiSummary.healthPercentage}
                            className="h-2"
                          />
                        </div>
                      </>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Tentativas de Reconexão</span>
                      <Badge variant="outline">{retryCount}</Badge>
                    </div>

                    {dashboard.cached && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Cache</span>
                        <Badge variant="secondary">Ativo</Badge>
                      </div>
                    )}

                    {/* Performance Insights */}
                    {kpiInsights && kpiInsights.topPerformers.length > 0 && (
                      <div className="pt-4 border-t">
                        <div className="text-sm font-medium mb-2">Top Performers</div>
                        <div className="space-y-1">
                          {kpiInsights.topPerformers.slice(0, 2).map((kpi, index) => (
                            <div key={index} className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground truncate">
                                {kpi.name}
                              </span>
                              <Badge variant="default" className="text-xs">
                                {kpi.trend === 'up' ? '↗' : '→'}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* KPI Insights Summary */}
            {kpiInsights && (kpiInsights.needsAttention.length > 0 || kpiInsights.topPerformers.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Top Performers */}
                {kpiInsights.topPerformers.length > 0 && (
                  <Card className="border-green-200 bg-green-50/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center space-x-2">
                        <TrendingUp className="h-4 w-4 text-green-600" />
                        <span>Melhores Performances</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {kpiInsights.topPerformers.slice(0, 3).map((kpi, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm">{kpi.name}</span>
                            <Badge variant="default" className="text-xs">
                              {kpi.priority === 'high' ? 'Crítico' : 'Importante'}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Needs Attention */}
                {kpiInsights.needsAttention.length > 0 && (
                  <Card className="border-yellow-200 bg-yellow-50/30">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center space-x-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-600" />
                        <span>Precisam de Atenção</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {kpiInsights.needsAttention.slice(0, 3).map((kpi, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm">{kpi.name}</span>
                            <Badge variant="warning" className="text-xs">
                              {kpi.isHealthy ? 'Monitorar' : 'Ação Necessária'}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          {/* New Metrics Tab */}
          <TabsContent value="metrics" className="space-y-6">
            <MetricsGrid
              data={dashboard.data}
              loading={loading || kpiLoading}
              error={error || kpiError}
              onRefresh={() => {
                refresh();
                refreshKPIs();
              }}
            />
          </TabsContent>

          <TabsContent value="activity" className="space-y-6">
            <ActivityFeed
              data={activity.data}
              loading={activity.loading}
              error={activity.error}
              maxItems={20}
              showFilters={true}
              showSearch={true}
              autoRefresh={true}
              refreshInterval={2 * 60 * 1000} // 2 minutes
              onRefresh={() => activity.refetch()}
              onItemClick={(item) => {
                console.log('Activity item clicked:', item);
                // Could open modal or navigate to detail view
              }}
            />
          </TabsContent>

          <TabsContent value="pipeline" className="space-y-6">
            <PipelineOverview
              data={dashboard.data}
              loading={pipelineLoading}
              error={pipelineError}
              onRefresh={refreshPipelines}
              onPipelineClick={(pipelineId) => {
                console.log('Pipeline clicked:', pipelineId);
                // Could navigate to detailed pipeline view
              }}
            />
          </TabsContent>

          {/* New AI Insights Tab */}
          <TabsContent value="insights" className="space-y-6">
            <AIInsights
              data={dashboard.data}
              loading={loading}
              error={error}
              showConfidence={true}
              showModelInfo={true}
              enableRealtime={true}
              onRefresh={refresh}
              onInsightClick={(insight) => {
                console.log('AI insight clicked:', insight);
                // Could show detailed analysis or actions
              }}
            />
          </TabsContent>
        </Tabs>


        {/* Enhanced Footer */}
        <Card className="mt-6 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="text-center text-sm text-muted-foreground space-y-3">
              <div className="flex items-center justify-center space-x-2">
                <Brain className="h-4 w-4 text-blue-600" />
                <p className="font-medium">
                  Dashboard V2 Enhanced • MCP + Claude Agent SDK + Ollama AI
                </p>
                <Zap className="h-4 w-4 text-yellow-500" />
              </div>

              {dashboard.lastFetch && (
                <div className="flex items-center justify-center space-x-4">
                  <span>
                    Última atualização: {formatters.dateTime(dashboard.lastFetch)}
                  </span>
                  {dashboard.cached && (
                    <Badge variant="secondary" className="text-xs">
                      cached
                    </Badge>
                  )}
                  {isConnected && (
                    <Badge variant="default" className="text-xs">
                      <Activity className="h-3 w-3 mr-1" />
                      Live
                    </Badge>
                  )}
                </div>
              )}

              {/* System Stats */}
              <div className="flex items-center justify-center space-x-6 text-xs">
                {enhancedKPIs && (
                  <span>
                    <strong>{enhancedKPIs.length}</strong> KPIs monitorados
                  </span>
                )}
                {pipelineMetrics && (
                  <span>
                    <strong>{pipelineMetrics.length}</strong> pipelines ativos
                  </span>
                )}
                {pipelineSummary && (
                  <span>
                    Saúde média: <strong>{pipelineSummary.averageHealthScore.toFixed(1)}/10</strong>
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-blue-200">
                <p className="text-xs">
                  Sistema de análise inteligente com insights em tempo real,
                  visualizações avançadas e monitoramento automático de performance
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MCPErrorBoundary>
  );
};

export default Dashboard;