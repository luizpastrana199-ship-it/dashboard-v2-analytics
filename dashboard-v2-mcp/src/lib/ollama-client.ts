import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import type { MCPServerConfig } from '../types/mcp-types.js';

export interface OllamaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OllamaResponse {
  model: string;
  created_at: string;
  message: {
    role: string;
    content: string;
  };
  done: boolean;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
}

export interface OllamaGenerateRequest {
  model: string;
  prompt: string;
  system?: string;
  stream?: boolean;
  raw?: boolean;
  format?: 'json';
  options?: {
    temperature?: number;
    top_p?: number;
    top_k?: number;
    repeat_penalty?: number;
    seed?: number;
    stop?: string[];
    num_predict?: number;
  };
}

export interface OllamaChatRequest {
  model: string;
  messages: OllamaMessage[];
  stream?: boolean;
  format?: 'json';
  options?: {
    temperature?: number;
    top_p?: number;
    top_k?: number;
    repeat_penalty?: number;
    seed?: number;
    stop?: string[];
    num_predict?: number;
  };
}

export class OllamaClient {
  private primaryClient: AxiosInstance;
  private vpsClient?: AxiosInstance;
  private config: MCPServerConfig['ollamaConfig'];

  constructor(config: MCPServerConfig['ollamaConfig']) {
    this.config = config;

    // Primary Ollama client (usually local)
    this.primaryClient = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // VPS fallback client (optional)
    if (config.vpsUrl && config.useVPS) {
      this.vpsClient = axios.create({
        baseURL: config.vpsUrl,
        timeout: config.timeout,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor for logging
    const requestInterceptor = (config: any) => {
      console.log(`[Ollama] ${config.method?.toUpperCase()} ${config.url}`);
      return config;
    };

    // Response interceptor for error handling
    const responseErrorInterceptor = (error: AxiosError) => {
      console.error(`[Ollama Error] ${error.message}`);
      if (error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${JSON.stringify(error.response.data)}`);
      }
      return Promise.reject(error);
    };

    this.primaryClient.interceptors.request.use(requestInterceptor);
    this.primaryClient.interceptors.response.use(undefined, responseErrorInterceptor);

    if (this.vpsClient) {
      this.vpsClient.interceptors.request.use(requestInterceptor);
      this.vpsClient.interceptors.response.use(undefined, responseErrorInterceptor);
    }
  }

  async generate(request: OllamaGenerateRequest, useVPS: boolean = false): Promise<OllamaResponse> {
    const client = (useVPS && this.vpsClient) ? this.vpsClient : this.primaryClient;
    const model = (useVPS && this.config.vpsModel) ? this.config.vpsModel : this.config.model;

    const payload = {
      ...request,
      model,
      stream: false, // Always use non-streaming for MCP tools
    };

    try {
      const response = await client!.post('/api/generate', payload);
      return response.data;
    } catch (error) {
      if (useVPS || !this.vpsClient) {
        throw error;
      }

      // Fallback to VPS if primary fails
      console.warn('[Ollama] Primary failed, trying VPS fallback...');
      return this.generate(request, true);
    }
  }

  async chat(request: OllamaChatRequest, useVPS: boolean = false): Promise<OllamaResponse> {
    const client = (useVPS && this.vpsClient) ? this.vpsClient : this.primaryClient;
    const model = (useVPS && this.config.vpsModel) ? this.config.vpsModel : this.config.model;

    const payload = {
      ...request,
      model,
      stream: false, // Always use non-streaming for MCP tools
    };

    try {
      const response = await client!.post('/api/chat', payload);
      return response.data;
    } catch (error) {
      if (useVPS || !this.vpsClient) {
        throw error;
      }

      // Fallback to VPS if primary fails
      console.warn('[Ollama] Primary failed, trying VPS fallback...');
      return this.chat(request, true);
    }
  }

  // Analyze Pipedrive deals with AI
  async analyzeDeal(dealData: any, prompt: string): Promise<string> {
    const systemPrompt = `You are an AI sales analyst expert at analyzing Pipedrive deal data.
    Provide actionable insights, probability assessments, and recommendations based on the data provided.
    Always respond with structured, professional analysis in clear English.`;

    const userPrompt = `${prompt}

Deal Data:
${JSON.stringify(dealData, null, 2)}

Please provide a comprehensive analysis.`;

    const response = await this.chat({
      model: this.config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      options: {
        temperature: 0.3, // Lower temperature for more consistent analysis
        num_predict: 2000,
      }
    });

    return response.message.content;
  }

  // Analyze pipeline health with AI
  async analyzePipelineHealth(pipelineData: any, dealsData: any[]): Promise<string> {
    const systemPrompt = `You are an AI sales pipeline analyst. Analyze pipeline health, identify bottlenecks,
    and provide actionable recommendations to improve sales performance. Focus on conversion rates,
    deal velocity, and stage-specific issues.`;

    const userPrompt = `Analyze this pipeline health data:

Pipeline Info:
${JSON.stringify(pipelineData, null, 2)}

Recent Deals:
${JSON.stringify(dealsData.slice(0, 20), null, 2)}

Provide analysis covering:
1. Overall pipeline health score (1-10)
2. Stage-specific bottlenecks
3. Conversion rate issues
4. Deal velocity problems
5. Specific actionable recommendations`;

    const response = await this.chat({
      model: this.config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      options: {
        temperature: 0.3,
        num_predict: 3000,
      }
    });

    return response.message.content;
  }

  // Generate smart recommendations
  async generateRecommendations(context: string, data: any): Promise<string> {
    const systemPrompt = `You are an AI sales consultant. Generate specific, actionable recommendations
    to improve sales performance. Each recommendation should be clear, measurable, and implementable.
    Prioritize recommendations by impact and effort required.`;

    const userPrompt = `Context: ${context}

Data for analysis:
${JSON.stringify(data, null, 2)}

Generate 5 prioritized recommendations with:
1. Specific action to take
2. Expected impact (High/Medium/Low)
3. Implementation effort (High/Medium/Low)
4. Success metrics to track
5. Timeline for implementation`;

    const response = await this.chat({
      model: this.config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      options: {
        temperature: 0.4, // Slightly higher for creative recommendations
        num_predict: 2500,
      }
    });

    return response.message.content;
  }

  // Predict deal outcome
  async predictDealOutcome(dealData: any, historicalData: any[]): Promise<{
    probability: number;
    confidence: number;
    factors: Array<{ factor: string; impact: number; description: string }>;
    recommendation: string;
  }> {
    const systemPrompt = `You are an AI deal prediction expert. Analyze deal data against historical patterns
    to predict close probability. Respond ONLY with valid JSON in the exact format specified.`;

    const userPrompt = `Analyze this deal against historical data:

Current Deal:
${JSON.stringify(dealData, null, 2)}

Historical Similar Deals (last 20):
${JSON.stringify(historicalData.slice(0, 20), null, 2)}

Respond with ONLY a JSON object in this exact format:
{
  "probability": 0.75,
  "confidence": 0.85,
  "factors": [
    {
      "factor": "Deal age",
      "impact": 0.2,
      "description": "Deal has been in pipeline for optimal duration"
    }
  ],
  "recommendation": "Focus on addressing pricing concerns and schedule decision-maker meeting"
}`;

    const response = await this.chat({
      model: this.config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      format: 'json',
      options: {
        temperature: 0.2, // Very low for consistent predictions
        num_predict: 1500,
      }
    });

    try {
      return JSON.parse(response.message.content);
    } catch (error) {
      console.error('[Ollama] Failed to parse prediction JSON:', error);
      // Fallback response
      return {
        probability: 0.5,
        confidence: 0.3,
        factors: [
          {
            factor: "Insufficient data",
            impact: 0,
            description: "Unable to analyze due to data parsing error"
          }
        ],
        recommendation: "Manual review required - AI analysis failed"
      };
    }
  }

  // Health check
  async healthCheck(): Promise<{ status: string; model: string; version?: string }> {
    try {
      const response = await this.primaryClient.post('/api/generate', {
        model: this.config.model,
        prompt: 'Hello',
        stream: false,
        options: { num_predict: 5 }
      });

      return {
        status: 'healthy',
        model: this.config.model,
        version: response.data.model
      };
    } catch (error) {
      // Try VPS fallback
      if (this.vpsClient) {
        try {
          const response = await this.vpsClient.post('/api/generate', {
            model: this.config.vpsModel || this.config.model,
            prompt: 'Hello',
            stream: false,
            options: { num_predict: 5 }
          });

          return {
            status: 'healthy_vps',
            model: this.config.vpsModel || this.config.model,
            version: response.data.model
          };
        } catch (vpsError) {
          return {
            status: 'unhealthy',
            model: this.config.model
          };
        }
      }

      return {
        status: 'unhealthy',
        model: this.config.model
      };
    }
  }

  // Get available models
  async getAvailableModels(): Promise<string[]> {
    try {
      const response = await this.primaryClient.get('/api/tags');
      return response.data.models?.map((m: any) => m.name) || [];
    } catch (error) {
      if (this.vpsClient) {
        try {
          const response = await this.vpsClient.get('/api/tags');
          return response.data.models?.map((m: any) => m.name) || [];
        } catch (vpsError) {
          return [];
        }
      }
      return [];
    }
  }
}