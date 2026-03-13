import axios, { AxiosInstance, AxiosError } from 'axios';
import type { Deal, Pipeline, Stage, User, MCPServerConfig } from '../types/mcp-types.js';

export interface PipedriveAPIResponse<T> {
  success: boolean;
  data: T;
  additional_data?: {
    pagination?: {
      start: number;
      limit: number;
      more_items_in_collection: boolean;
      next_start?: number;
    };
  };
}

export interface PipedriveListParams {
  limit?: number;
  start?: number;
  status?: 'open' | 'won' | 'lost' | 'deleted' | 'all_not_deleted';
  filter_id?: number;
  user_id?: number;
  stage_id?: number;
  pipeline_id?: number;
  sort?: string;
}

export class PipedriveClient {
  private client: AxiosInstance;
  private config: MCPServerConfig['pipedriveConfig'];
  private rateLimitQueue: Array<() => void> = [];
  private rateLimitCount = 0;
  private rateLimitWindow = 60000; // 1 minute

  constructor(config: MCPServerConfig['pipedriveConfig']) {
    this.config = config;

    this.client = axios.create({
      baseURL: `https://${config.companyDomain}.pipedrive.com/api/v1`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
      params: {
        api_token: config.apiKey,
      },
    });

    this.setupInterceptors();
    this.setupRateLimit();
  }

  private setupInterceptors(): void {
    // Request interceptor for logging and rate limiting
    this.client.interceptors.request.use(
      (config) => {
        console.log(`[Pipedrive] ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => {
        // Track successful requests
        this.rateLimitCount++;
        return response;
      },
      (error: AxiosError) => {
        console.error(`[Pipedrive Error] ${error.message}`);

        if (error.response) {
          const status = error.response.status;
          const data = error.response.data as any;

          console.error(`Status: ${status}`);

          // Handle rate limiting
          if (status === 429) {
            console.warn('[Pipedrive] Rate limit exceeded, backing off...');
            // Return a promise that resolves after backoff period
            return new Promise((resolve) => {
              setTimeout(() => {
                resolve(this.client.request(error.config!));
              }, 5000); // 5 second backoff
            });
          }

          // Handle API errors
          if (data?.error) {
            console.error(`Error: ${data.error}`);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private setupRateLimit(): void {
    // Reset rate limit counter every minute
    setInterval(() => {
      this.rateLimitCount = 0;
    }, this.rateLimitWindow);
  }

  private async waitForRateLimit(): Promise<void> {
    if (this.rateLimitCount >= this.config.rateLimitPerMinute) {
      console.warn('[Pipedrive] Rate limit reached, waiting...');
      await new Promise(resolve => setTimeout(resolve, 1000));
      return this.waitForRateLimit();
    }
  }

  // Deals API
  async getDeals(params: PipedriveListParams = {}): Promise<Deal[]> {
    await this.waitForRateLimit();

    const defaultParams = {
      limit: 500,
      status: 'all_not_deleted' as const,
      ...params
    };

    try {
      const response = await this.client.get<PipedriveAPIResponse<Deal[]>>('/deals', {
        params: defaultParams
      });

      if (!response.data.success) {
        throw new Error('Pipedrive API returned unsuccessful response');
      }

      let deals = response.data.data || [];

      // Handle pagination if there are more items
      if (response.data.additional_data?.pagination?.more_items_in_collection) {
        const nextStart = response.data.additional_data.pagination.next_start;
        if (nextStart !== undefined) {
          const nextDeals = await this.getDeals({ ...params, start: nextStart });
          deals = [...deals, ...nextDeals];
        }
      }

      return deals;
    } catch (error) {
      console.error('[Pipedrive] Failed to fetch deals:', error);
      throw error;
    }
  }

  async getDeal(dealId: number): Promise<Deal> {
    await this.waitForRateLimit();

    const response = await this.client.get<PipedriveAPIResponse<Deal>>(`/deals/${dealId}`);

    if (!response.data.success) {
      throw new Error(`Failed to fetch deal ${dealId}`);
    }

    return response.data.data;
  }

  async getRecentDeals(limit: number = 50): Promise<Deal[]> {
    return this.getDeals({
      limit,
      sort: 'update_time DESC',
      status: 'all_not_deleted'
    });
  }

  async getDealsForPipeline(pipelineId: number): Promise<Deal[]> {
    return this.getDeals({
      pipeline_id: pipelineId,
      status: 'all_not_deleted'
    });
  }

  // Pipelines API
  async getPipelines(): Promise<Pipeline[]> {
    await this.waitForRateLimit();

    const response = await this.client.get<PipedriveAPIResponse<Pipeline[]>>('/pipelines');

    if (!response.data.success) {
      throw new Error('Failed to fetch pipelines');
    }

    return response.data.data || [];
  }

  async getPipeline(pipelineId: number): Promise<Pipeline> {
    await this.waitForRateLimit();

    const response = await this.client.get<PipedriveAPIResponse<Pipeline>>(`/pipelines/${pipelineId}`);

    if (!response.data.success) {
      throw new Error(`Failed to fetch pipeline ${pipelineId}`);
    }

    return response.data.data;
  }

  // Stages API
  async getStages(pipelineId?: number): Promise<Stage[]> {
    await this.waitForRateLimit();

    const params = pipelineId ? { pipeline_id: pipelineId } : {};
    const response = await this.client.get<PipedriveAPIResponse<Stage[]>>('/stages', { params });

    if (!response.data.success) {
      throw new Error('Failed to fetch stages');
    }

    return response.data.data || [];
  }

  async getStagesForPipeline(pipelineId: number): Promise<Stage[]> {
    return this.getStages(pipelineId);
  }

  // Users API
  async getUsers(): Promise<User[]> {
    await this.waitForRateLimit();

    const response = await this.client.get<PipedriveAPIResponse<User[]>>('/users');

    if (!response.data.success) {
      throw new Error('Failed to fetch users');
    }

    return response.data.data || [];
  }

  async getUser(userId: number): Promise<User> {
    await this.waitForRateLimit();

    const response = await this.client.get<PipedriveAPIResponse<User>>(`/users/${userId}`);

    if (!response.data.success) {
      throw new Error(`Failed to fetch user ${userId}`);
    }

    return response.data.data;
  }

  // Analytics methods
  async getDealsByStage(pipelineId?: number): Promise<Record<number, Deal[]>> {
    const deals = pipelineId
      ? await this.getDealsForPipeline(pipelineId)
      : await this.getDeals({ status: 'open' });

    const dealsByStage: Record<number, Deal[]> = {};

    for (const deal of deals) {
      if (!dealsByStage[deal.stage_id]) {
        dealsByStage[deal.stage_id] = [];
      }
      dealsByStage[deal.stage_id].push(deal);
    }

    return dealsByStage;
  }

  async getDealsMetrics(timeRange: '7d' | '30d' | '90d' | '1y' = '30d'): Promise<{
    total: number;
    won: number;
    lost: number;
    open: number;
    totalValue: number;
    averageDealValue: number;
    winRate: number;
  }> {
    const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : 365;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const deals = await this.getDeals({ status: 'all_not_deleted' });

    // Filter deals by date range
    const recentDeals = deals.filter(deal => {
      const dealDate = new Date(deal.update_time);
      return dealDate >= cutoffDate;
    });

    const won = recentDeals.filter(deal => deal.status === 'won');
    const lost = recentDeals.filter(deal => deal.status === 'lost');
    const open = recentDeals.filter(deal => deal.status === 'open');

    const totalValue = recentDeals.reduce((sum, deal) => sum + (deal.value || 0), 0);
    const averageDealValue = recentDeals.length > 0 ? totalValue / recentDeals.length : 0;
    const winRate = (won.length + lost.length) > 0 ? won.length / (won.length + lost.length) : 0;

    return {
      total: recentDeals.length,
      won: won.length,
      lost: lost.length,
      open: open.length,
      totalValue,
      averageDealValue,
      winRate
    };
  }

  async getPipelineMetrics(): Promise<Array<{
    pipelineId: number;
    pipelineName: string;
    totalDeals: number;
    totalValue: number;
    averageAge: number;
    conversionRate: number;
  }>> {
    const [pipelines, deals] = await Promise.all([
      this.getPipelines(),
      this.getDeals({ status: 'all_not_deleted' })
    ]);

    return pipelines.map(pipeline => {
      const pipelineDeals = deals.filter(deal => deal.pipeline_id === pipeline.id);
      const openDeals = pipelineDeals.filter(deal => deal.status === 'open');
      const closedDeals = pipelineDeals.filter(deal => deal.status === 'won' || deal.status === 'lost');
      const wonDeals = pipelineDeals.filter(deal => deal.status === 'won');

      const totalValue = pipelineDeals.reduce((sum, deal) => sum + (deal.value || 0), 0);

      // Calculate average age in days
      const now = new Date();
      const averageAge = openDeals.length > 0
        ? openDeals.reduce((sum, deal) => {
            const addDate = new Date(deal.add_time);
            const ageInDays = (now.getTime() - addDate.getTime()) / (1000 * 60 * 60 * 24);
            return sum + ageInDays;
          }, 0) / openDeals.length
        : 0;

      const conversionRate = closedDeals.length > 0 ? wonDeals.length / closedDeals.length : 0;

      return {
        pipelineId: pipeline.id,
        pipelineName: pipeline.name,
        totalDeals: pipelineDeals.length,
        totalValue,
        averageAge,
        conversionRate
      };
    });
  }

  // Get similar deals for AI analysis
  async getSimilarDeals(deal: Deal, limit: number = 20): Promise<Deal[]> {
    const allDeals = await this.getDeals({ status: 'all_not_deleted' });

    // Score deals by similarity (same pipeline, similar value range, etc.)
    const scored = allDeals
      .filter(d => d.id !== deal.id)
      .map(d => ({
        deal: d,
        score: this.calculateSimilarityScore(deal, d)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return scored.map(s => s.deal);
  }

  private calculateSimilarityScore(deal1: Deal, deal2: Deal): number {
    let score = 0;

    // Same pipeline (high weight)
    if (deal1.pipeline_id === deal2.pipeline_id) score += 5;

    // Similar value (medium weight)
    const value1 = deal1.value || 0;
    const value2 = deal2.value || 0;
    if (value1 > 0 && value2 > 0) {
      const ratio = Math.min(value1, value2) / Math.max(value1, value2);
      score += ratio * 3;
    }

    // Same owner (low weight)
    if (deal1.owner_id === deal2.owner_id) score += 1;

    // Same organization (medium weight)
    if (deal1.org_id && deal2.org_id && deal1.org_id === deal2.org_id) score += 2;

    return score;
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    try {
      await this.client.get('/users/me');
      return {
        status: 'healthy',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString()
      };
    }
  }
}