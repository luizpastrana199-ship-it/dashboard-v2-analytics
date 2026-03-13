import { Resource } from '../types/mcp-mock.js';
import { PipedriveClient } from '../lib/pipedrive-client.js';
import { DashboardDatabase } from '../lib/in-memory-database.js';
import type { Deal, Pipeline, Stage, User } from '../types/mcp-types.js';

export class PipedriveResources {
  private pipedriveClient: PipedriveClient;
  private database: DashboardDatabase;

  constructor(pipedriveClient: PipedriveClient, database: DashboardDatabase) {
    this.pipedriveClient = pipedriveClient;
    this.database = database;
  }

  getResources(): Resource[] {
    return [
      {
        uri: 'pipedrive://deals/active',
        name: 'Active Deals',
        description: 'All currently active deals in Pipedrive with complete metadata',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://deals/recent',
        name: 'Recent Deals',
        description: 'Recently updated deals ordered by last activity',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://pipelines/all',
        name: 'All Pipelines',
        description: 'Complete pipeline configurations with stages and settings',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://stages/all',
        name: 'All Stages',
        description: 'All pipeline stages with conversion probabilities and settings',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://users/active',
        name: 'Active Users',
        description: 'All active users with roles and contact information',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://deals/won',
        name: 'Won Deals',
        description: 'Successfully closed deals for analysis and patterns',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://deals/lost',
        name: 'Lost Deals',
        description: 'Lost deals for failure analysis and learning',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://deals/by-pipeline/{pipelineId}',
        name: 'Pipeline Deals',
        description: 'All deals in a specific pipeline',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://deals/by-stage/{stageId}',
        name: 'Stage Deals',
        description: 'All deals currently in a specific stage',
        mimeType: 'application/json'
      },
      {
        uri: 'pipedrive://deals/by-user/{userId}',
        name: 'User Deals',
        description: 'All deals assigned to a specific user',
        mimeType: 'application/json'
      }
    ];
  }

  async handleResourceRequest(uri: string): Promise<any> {
    try {
      this.database.trackEvent('resource_request', { uri });

      // Parse the URI to determine what resource is being requested
      const parsedUri = this.parseResourceUri(uri);

      switch (parsedUri.resource) {
        case 'deals':
          return await this.handleDealsResource(parsedUri);
        case 'pipelines':
          return await this.handlePipelinesResource(parsedUri);
        case 'stages':
          return await this.handleStagesResource(parsedUri);
        case 'users':
          return await this.handleUsersResource(parsedUri);
        default:
          throw new Error(`Unknown resource: ${parsedUri.resource}`);
      }
    } catch (error) {
      console.error(`[PipedriveResources] Error handling ${uri}:`, error);
      throw error;
    }
  }

  private parseResourceUri(uri: string): {
    resource: string;
    subResource: string;
    id?: string;
    query?: Record<string, string>;
  } {
    const url = new URL(uri);
    const pathParts = url.pathname.split('/').filter(Boolean);

    return {
      resource: pathParts[0] || '',
      subResource: pathParts[1] || '',
      id: pathParts[2] || undefined,
      query: Object.fromEntries(url.searchParams)
    };
  }

  private async handleDealsResource(parsed: {
    resource: string;
    subResource: string;
    id?: string;
    query?: Record<string, string>;
  }): Promise<any> {
    const cacheKey = `resource_deals_${parsed.subResource}_${parsed.id || 'all'}`;

    // Try cache first (shorter TTL for real-time data)
    const cached = this.database.getCache(cacheKey);
    if (cached) {
      console.log(`[PipedriveResources] Returning cached deals: ${parsed.subResource}`);
      return {
        uri: `pipedrive://deals/${parsed.subResource}${parsed.id ? `/${parsed.id}` : ''}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let deals: Deal[] = [];
    let metadata: any = {};

    switch (parsed.subResource) {
      case 'active':
        deals = await this.pipedriveClient.getDeals({ status: 'open' });
        metadata = {
          total: deals.length,
          totalValue: deals.reduce((sum, deal) => sum + (deal.value || 0), 0),
          averageValue: deals.length ? deals.reduce((sum, deal) => sum + (deal.value || 0), 0) / deals.length : 0
        };
        break;

      case 'recent':
        const limit = parsed.query?.limit ? parseInt(parsed.query.limit) : 50;
        deals = await this.pipedriveClient.getRecentDeals(limit);
        metadata = {
          total: deals.length,
          limit,
          orderBy: 'update_time DESC'
        };
        break;

      case 'won':
        deals = await this.pipedriveClient.getDeals({ status: 'won' });
        metadata = {
          total: deals.length,
          totalValue: deals.reduce((sum, deal) => sum + (deal.value || 0), 0),
          averageValue: deals.length ? deals.reduce((sum, deal) => sum + (deal.value || 0), 0) / deals.length : 0
        };
        break;

      case 'lost':
        deals = await this.pipedriveClient.getDeals({ status: 'lost' });
        metadata = {
          total: deals.length,
          lostValue: deals.reduce((sum, deal) => sum + (deal.value || 0), 0)
        };
        break;

      case 'by-pipeline':
        if (!parsed.id) throw new Error('Pipeline ID required');
        deals = await this.pipedriveClient.getDealsForPipeline(parseInt(parsed.id));
        metadata = {
          pipelineId: parseInt(parsed.id),
          total: deals.length,
          totalValue: deals.reduce((sum, deal) => sum + (deal.value || 0), 0)
        };
        break;

      case 'by-stage':
        if (!parsed.id) throw new Error('Stage ID required');
        const allDeals = await this.pipedriveClient.getDeals({ status: 'open' });
        deals = allDeals.filter(deal => deal.stage_id === parseInt(parsed.id!));
        metadata = {
          stageId: parseInt(parsed.id),
          total: deals.length,
          totalValue: deals.reduce((sum, deal) => sum + (deal.value || 0), 0)
        };
        break;

      case 'by-user':
        if (!parsed.id) throw new Error('User ID required');
        deals = await this.pipedriveClient.getDeals({ user_id: parseInt(parsed.id), status: 'all_not_deleted' });
        metadata = {
          userId: parseInt(parsed.id),
          total: deals.length,
          open: deals.filter(d => d.status === 'open').length,
          won: deals.filter(d => d.status === 'won').length,
          lost: deals.filter(d => d.status === 'lost').length
        };
        break;

      default:
        throw new Error(`Unknown deals subresource: ${parsed.subResource}`);
    }

    const result = {
      uri: `pipedrive://deals/${parsed.subResource}${parsed.id ? `/${parsed.id}` : ''}`,
      data: deals,
      metadata,
      cached: false,
      timestamp: new Date().toISOString(),
      count: deals.length
    };

    // Cache for 2 minutes (deals change frequently)
    this.database.setCache(cacheKey, result, 120);

    return result;
  }

  private async handlePipelinesResource(parsed: {
    resource: string;
    subResource: string;
    id?: string;
  }): Promise<any> {
    const cacheKey = `resource_pipelines_${parsed.subResource}_${parsed.id || 'all'}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return {
        uri: `pipedrive://pipelines/${parsed.subResource}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let pipelines: Pipeline[] = [];
    let metadata: any = {};

    switch (parsed.subResource) {
      case 'all':
        pipelines = await this.pipedriveClient.getPipelines();
        metadata = {
          total: pipelines.length,
          active: pipelines.filter(p => p.active).length,
          inactive: pipelines.filter(p => !p.active).length
        };
        break;

      default:
        throw new Error(`Unknown pipelines subresource: ${parsed.subResource}`);
    }

    const result = {
      uri: `pipedrive://pipelines/${parsed.subResource}`,
      data: pipelines,
      metadata,
      cached: false,
      timestamp: new Date().toISOString(),
      count: pipelines.length
    };

    // Cache pipelines for 10 minutes (they don't change often)
    this.database.setCache(cacheKey, result, 600);

    return result;
  }

  private async handleStagesResource(parsed: {
    resource: string;
    subResource: string;
    id?: string;
  }): Promise<any> {
    const cacheKey = `resource_stages_${parsed.subResource}_${parsed.id || 'all'}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return {
        uri: `pipedrive://stages/${parsed.subResource}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let stages: Stage[] = [];
    let metadata: any = {};

    switch (parsed.subResource) {
      case 'all':
        stages = await this.pipedriveClient.getStages();
        metadata = {
          total: stages.length,
          active: stages.filter(s => s.active_flag).length,
          inactive: stages.filter(s => !s.active_flag).length,
          byPipeline: this.groupStagesByPipeline(stages)
        };
        break;

      default:
        throw new Error(`Unknown stages subresource: ${parsed.subResource}`);
    }

    const result = {
      uri: `pipedrive://stages/${parsed.subResource}`,
      data: stages,
      metadata,
      cached: false,
      timestamp: new Date().toISOString(),
      count: stages.length
    };

    // Cache stages for 10 minutes
    this.database.setCache(cacheKey, result, 600);

    return result;
  }

  private async handleUsersResource(parsed: {
    resource: string;
    subResource: string;
    id?: string;
  }): Promise<any> {
    const cacheKey = `resource_users_${parsed.subResource}_${parsed.id || 'all'}`;

    const cached = this.database.getCache(cacheKey);
    if (cached) {
      return {
        uri: `pipedrive://users/${parsed.subResource}`,
        data: cached,
        cached: true,
        timestamp: new Date().toISOString()
      };
    }

    let users: User[] = [];
    let metadata: any = {};

    switch (parsed.subResource) {
      case 'active':
        users = await this.pipedriveClient.getUsers();
        const activeUsers = users.filter(u => u.active_flag);
        metadata = {
          total: users.length,
          active: activeUsers.length,
          inactive: users.length - activeUsers.length,
          roles: this.groupUsersByRole(activeUsers)
        };
        users = activeUsers; // Return only active users
        break;

      default:
        throw new Error(`Unknown users subresource: ${parsed.subResource}`);
    }

    const result = {
      uri: `pipedrive://users/${parsed.subResource}`,
      data: users,
      metadata,
      cached: false,
      timestamp: new Date().toISOString(),
      count: users.length
    };

    // Cache users for 15 minutes
    this.database.setCache(cacheKey, result, 900);

    return result;
  }

  // Helper methods for metadata generation

  private groupStagesByPipeline(stages: Stage[]): Record<number, number> {
    const grouped: Record<number, number> = {};
    for (const stage of stages) {
      grouped[stage.pipeline_id] = (grouped[stage.pipeline_id] || 0) + 1;
    }
    return grouped;
  }

  private groupUsersByRole(users: User[]): Record<number, number> {
    const grouped: Record<number, number> = {};
    for (const user of users) {
      grouped[user.role_id] = (grouped[user.role_id] || 0) + 1;
    }
    return grouped;
  }

  // Utility methods for resource discovery and introspection

  async getResourceInfo(uri: string): Promise<{
    uri: string;
    available: boolean;
    description: string;
    lastUpdated?: string;
    cacheStatus: 'hit' | 'miss' | 'expired';
    estimatedSize: number;
  }> {
    const parsed = this.parseResourceUri(uri);
    const cacheKey = `resource_${parsed.resource}_${parsed.subResource}_${parsed.id || 'all'}`;

    const cached = this.database.getCache(cacheKey);
    const cacheStatus = cached ? 'hit' : 'miss';

    // Find matching resource definition
    const resources = this.getResources();
    const resourceDef = resources.find(r => r.uri === uri || r.uri.includes(parsed.resource));

    return {
      uri,
      available: !!resourceDef,
      description: resourceDef?.description || 'Unknown resource',
      lastUpdated: cached?.timestamp,
      cacheStatus,
      estimatedSize: cached ? JSON.stringify(cached).length : 0
    };
  }

  async getResourceStats(): Promise<{
    totalResources: number;
    cachedResources: number;
    cacheHitRate: number;
    averageResponseTime: number;
  }> {
    // This would be enhanced with actual metrics tracking
    const resources = this.getResources();

    return {
      totalResources: resources.length,
      cachedResources: 0, // Would track actual cached resources
      cacheHitRate: 0.75, // Mock hit rate
      averageResponseTime: 150 // Mock response time in ms
    };
  }

  // Method to preload frequently accessed resources
  async preloadResources(uris: string[]): Promise<void> {
    console.log(`[PipedriveResources] Preloading ${uris.length} resources...`);

    const promises = uris.map(async uri => {
      try {
        await this.handleResourceRequest(uri);
        console.log(`[PipedriveResources] Preloaded: ${uri}`);
      } catch (error) {
        console.warn(`[PipedriveResources] Failed to preload ${uri}:`, error);
      }
    });

    await Promise.allSettled(promises);
    console.log(`[PipedriveResources] Preloading complete`);
  }

  // Method to refresh cached resources
  async refreshCache(uri?: string): Promise<number> {
    if (uri) {
      // Refresh specific resource
      const parsed = this.parseResourceUri(uri);
      const cacheKey = `resource_${parsed.resource}_${parsed.subResource}_${parsed.id || 'all'}`;
      this.database.setCache(cacheKey, null, 0); // Clear cache
      await this.handleResourceRequest(uri); // Reload
      return 1;
    } else {
      // Refresh all cached resources
      const cleanedCount = this.database.cleanupExpiredEntries();
      console.log(`[PipedriveResources] Cleaned ${cleanedCount} expired cache entries`);
      return cleanedCount;
    }
  }
}