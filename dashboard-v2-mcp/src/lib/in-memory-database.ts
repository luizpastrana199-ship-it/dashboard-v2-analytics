import NodeCache from 'node-cache';
import type { Deal, Pipeline, Stage, User, DealPrediction, PipelineHealth, Recommendation } from '../types/mcp-types.js';

export class DashboardDatabase {
  private cache: NodeCache;
  private generalCache: NodeCache;
  private analyticsEvents: Array<{ eventType: string; eventData: any; timestamp: number }>;

  constructor(databasePath: string) {
    // Use in-memory cache instead of SQLite
    this.cache = new NodeCache({ stdTTL: 300, checkperiod: 60 }); // 5min default TTL, check every minute
    this.generalCache = new NodeCache({ stdTTL: 300, checkperiod: 60 });
    this.analyticsEvents = [];

    console.log('[Database] Using in-memory database (Node Cache)');
  }

  // Deal cache methods
  cacheDeals(deals: Deal[], ttlSeconds: number = 300): void {
    const now = Date.now();
    const expiresAt = now + (ttlSeconds * 1000);

    this.cache.set('deals_cache', {
      data: deals,
      fetchedAt: now,
      expiresAt
    }, ttlSeconds);

    // Also cache individual deals
    deals.forEach(deal => {
      this.cache.set(`deal_${deal.id}`, deal, ttlSeconds);
    });
  }

  getCachedDeals(): Deal[] | null {
    const cached = this.cache.get<{ data: Deal[]; fetchedAt: number; expiresAt: number }>('deals_cache');
    return cached && cached.expiresAt > Date.now() ? cached.data : null;
  }

  // Pipeline cache methods
  cachePipelines(pipelines: Pipeline[], ttlSeconds: number = 600): void {
    const now = Date.now();
    const expiresAt = now + (ttlSeconds * 1000);

    this.cache.set('pipelines_cache', {
      data: pipelines,
      fetchedAt: now,
      expiresAt
    }, ttlSeconds);
  }

  getCachedPipelines(): Pipeline[] | null {
    const cached = this.cache.get<{ data: Pipeline[]; fetchedAt: number; expiresAt: number }>('pipelines_cache');
    return cached && cached.expiresAt > Date.now() ? cached.data : null;
  }

  // Deal prediction methods
  cacheDealPrediction(prediction: DealPrediction, ttlSeconds: number = 1800): void {
    this.cache.set(`prediction_${prediction.dealId}`, {
      prediction,
      createdAt: Date.now(),
      expiresAt: Date.now() + (ttlSeconds * 1000)
    }, ttlSeconds);
  }

  getCachedDealPrediction(dealId: number): DealPrediction | null {
    const cached = this.cache.get<{ prediction: DealPrediction; createdAt: number; expiresAt: number }>(`prediction_${dealId}`);
    return cached && cached.expiresAt > Date.now() ? cached.prediction : null;
  }

  // Pipeline health methods
  cachePipelineHealth(health: PipelineHealth, ttlSeconds: number = 900): void {
    this.cache.set(`health_${health.pipelineId}`, {
      health,
      createdAt: Date.now(),
      expiresAt: Date.now() + (ttlSeconds * 1000)
    }, ttlSeconds);
  }

  getCachedPipelineHealth(pipelineId: number): PipelineHealth | null {
    const cached = this.cache.get<{ health: PipelineHealth; createdAt: number; expiresAt: number }>(`health_${pipelineId}`);
    return cached && cached.expiresAt > Date.now() ? cached.health : null;
  }

  // Recommendations methods
  cacheRecommendations(recommendations: Recommendation[], ttlSeconds: number = 3600): void {
    const now = Date.now();
    const expiresAt = now + (ttlSeconds * 1000);

    recommendations.forEach(rec => {
      const key = `rec_${rec.context}_${rec.priority}_${rec.id}`;
      this.cache.set(key, {
        recommendation: rec,
        createdAt: now,
        expiresAt
      }, ttlSeconds);
    });

    // Also cache as a group
    this.cache.set('recommendations_all', {
      data: recommendations,
      createdAt: now,
      expiresAt
    }, ttlSeconds);
  }

  getCachedRecommendations(context?: string, priority?: string): Recommendation[] {
    // Simple implementation - in production would be more sophisticated
    const allCached = this.cache.get<{ data: Recommendation[]; createdAt: number; expiresAt: number }>('recommendations_all');

    if (!allCached || allCached.expiresAt <= Date.now()) {
      return [];
    }

    let filtered = allCached.data;

    if (context) {
      filtered = filtered.filter(rec => rec.context === context);
    }

    if (priority) {
      filtered = filtered.filter(rec => rec.priority === priority);
    }

    return filtered;
  }

  // General cache methods
  setCache(key: string, value: any, ttlSeconds: number = 300): void {
    this.generalCache.set(key, {
      value,
      createdAt: Date.now(),
      expiresAt: Date.now() + (ttlSeconds * 1000)
    }, ttlSeconds);
  }

  getCache(key: string): any | null {
    const cached = this.generalCache.get<{ value: any; createdAt: number; expiresAt: number }>(key);
    return cached && cached.expiresAt > Date.now() ? cached.value : null;
  }

  // Analytics tracking
  trackEvent(eventType: string, eventData: any): void {
    this.analyticsEvents.push({
      eventType,
      eventData,
      timestamp: Date.now()
    });

    // Keep only last 1000 events to prevent memory bloat
    if (this.analyticsEvents.length > 1000) {
      this.analyticsEvents = this.analyticsEvents.slice(-1000);
    }
  }

  // Cleanup expired entries
  cleanupExpiredEntries(): number {
    // NodeCache handles this automatically
    const mainStats = this.cache.getStats();
    const generalStats = this.generalCache.getStats();

    return 0; // NodeCache handles expiration automatically
  }

  // Get database stats
  getStats(): Record<string, any> {
    const mainStats = this.cache.getStats();
    const generalStats = this.generalCache.getStats();

    return {
      main_cache: {
        keys: mainStats.keys,
        hits: mainStats.hits,
        misses: mainStats.misses
      },
      general_cache: {
        keys: generalStats.keys,
        hits: generalStats.hits,
        misses: generalStats.misses
      },
      analytics_events: this.analyticsEvents.length,
      memory_usage: {
        main_cache_size: mainStats.ksize + mainStats.vsize,
        general_cache_size: generalStats.ksize + generalStats.vsize
      }
    };
  }

  close(): void {
    this.cache.close();
    this.generalCache.close();
    console.log('[Database] In-memory database closed');
  }

  // Additional utility methods for in-memory database

  flushAll(): void {
    this.cache.flushAll();
    this.generalCache.flushAll();
    this.analyticsEvents = [];
  }

  getAnalyticsEvents(eventType?: string, limit: number = 100): Array<{ eventType: string; eventData: any; timestamp: number }> {
    let events = this.analyticsEvents;

    if (eventType) {
      events = events.filter(e => e.eventType === eventType);
    }

    return events.slice(-limit).reverse(); // Most recent first
  }

  getCacheKeys(): string[] {
    return [
      ...this.cache.keys(),
      ...this.generalCache.keys()
    ];
  }

  getCacheInfo(key: string): { ttl: number; size: number } | null {
    if (this.cache.has(key)) {
      return {
        ttl: this.cache.getTtl(key) || 0,
        size: JSON.stringify(this.cache.get(key)).length
      };
    }

    if (this.generalCache.has(key)) {
      return {
        ttl: this.generalCache.getTtl(key) || 0,
        size: JSON.stringify(this.generalCache.get(key)).length
      };
    }

    return null;
  }

  // Performance monitoring
  getPerformanceMetrics(): {
    hitRate: number;
    averageResponseTime: number;
    cacheEfficiency: number;
  } {
    const mainStats = this.cache.getStats();
    const generalStats = this.generalCache.getStats();

    const totalHits = mainStats.hits + generalStats.hits;
    const totalMisses = mainStats.misses + generalStats.misses;
    const totalRequests = totalHits + totalMisses;

    const hitRate = totalRequests > 0 ? totalHits / totalRequests : 0;

    // Mock response time calculation
    const averageResponseTime = hitRate > 0.8 ? 50 : hitRate > 0.6 ? 100 : 200;

    const cacheEfficiency = hitRate * 0.8 + 0.2; // Simplified efficiency calculation

    return {
      hitRate: Math.round(hitRate * 100) / 100,
      averageResponseTime,
      cacheEfficiency: Math.round(cacheEfficiency * 100) / 100
    };
  }
}