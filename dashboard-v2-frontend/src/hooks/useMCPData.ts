/**
 * React Hooks for MCP Integration
 * Core hooks for connecting React components to MCP backend
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { getMCPApiService, MCPApiService } from '../services/mcp-api';
import type {
  MCPDataState,
  MCPConnectionState,
  MCPToolName,
  MCPResourceURI,
  MCPPromptName,
  MCPServiceConfig
} from '../types/mcp-types';

// Hook options type
interface UseMCPOptions {
  autoFetch?: boolean;
  refetchInterval?: number;
  enableCache?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
}

/**
 * Main MCP data hook for tool calls, resources, and prompts
 */
export function useMCPData<T = any>(
  type: 'tool' | 'resource' | 'prompt',
  name: MCPToolName | MCPResourceURI | MCPPromptName,
  args: any = {},
  options: UseMCPOptions = {}
) {
  const [state, setState] = useState<MCPDataState<T>>({
    data: null,
    loading: false,
    error: null,
    lastFetch: null,
    cached: false
  });

  const service = useRef<MCPApiService | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const {
    autoFetch = true,
    refetchInterval,
    enableCache = true,
    onSuccess,
    onError
  } = options;

  // Initialize service
  useEffect(() => {
    if (!service.current) {
      service.current = getMCPApiService();
    }
  }, []);

  // Fetch function
  const fetch = useCallback(async () => {
    if (!service.current) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      let result: T;

      switch (type) {
        case 'tool':
          result = await service.current.callTool<T>(name as MCPToolName, args);
          break;
        case 'resource':
          result = await service.current.getResource<T>(name as MCPResourceURI);
          break;
        case 'prompt':
          result = await service.current.invokePrompt<T>(name as MCPPromptName, args);
          break;
        default:
          throw new Error(`Unknown MCP type: ${type}`);
      }

      setState({
        data: result,
        loading: false,
        error: null,
        lastFetch: new Date(),
        cached: enableCache && service.current.getCacheStats().entries.some(key =>
          key.includes(name) && key.includes(JSON.stringify(args))
        )
      });

      onSuccess?.(result);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        lastFetch: new Date()
      }));

      onError?.(errorMessage);
      console.error(`[useMCPData] ${type} ${name} failed:`, error);
    }
  }, [type, name, JSON.stringify(args), enableCache, onSuccess, onError]);

  // Auto-fetch on mount and dependency changes
  useEffect(() => {
    if (autoFetch) {
      fetch();
    }
  }, [autoFetch, fetch]);

  // Setup refetch interval
  useEffect(() => {
    if (refetchInterval && refetchInterval > 0) {
      intervalRef.current = setInterval(fetch, refetchInterval);
      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [refetchInterval, fetch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    ...state,
    refetch: fetch,
    isStale: state.lastFetch && Date.now() - state.lastFetch.getTime() > 300000 // 5 minutes
  };
}

/**
 * Hook for MCP connection status
 */
export function useMCPConnection(): MCPConnectionState & {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  clearCache: () => void;
} {
  const [state, setState] = useState<MCPConnectionState>({
    status: 'disconnected',
    isConnected: false,
    lastConnected: null,
    error: null,
    retryCount: 0
  });

  const service = useRef<MCPApiService | null>(null);

  useEffect(() => {
    if (!service.current) {
      service.current = getMCPApiService();

      // Setup event listeners
      service.current.on('connected', () => {
        setState(prev => ({
          ...prev,
          status: 'connected',
          isConnected: true,
          lastConnected: new Date(),
          error: null,
          retryCount: 0
        }));
      });

      service.current.on('disconnected', () => {
        setState(prev => ({
          ...prev,
          status: 'disconnected',
          isConnected: false,
          error: null
        }));
      });

      service.current.on('connection-failed', () => {
        setState(prev => ({
          ...prev,
          status: 'error',
          isConnected: false,
          retryCount: prev.retryCount + 1
        }));
      });

      service.current.on('error', (error: any) => {
        setState(prev => ({
          ...prev,
          error: error.message || 'Connection error',
          status: 'error',
          isConnected: false
        }));
      });

      // Update initial status
      setState(prev => ({
        ...prev,
        status: service.current!.getConnectionStatus(),
        isConnected: service.current!.isConnected()
      }));
    }
  }, []);

  const connect = useCallback(async (): Promise<boolean> => {
    if (!service.current) return false;

    setState(prev => ({ ...prev, status: 'connecting' }));
    return await service.current.connect();
  }, []);

  const disconnect = useCallback(() => {
    if (service.current) {
      service.current.disconnect();
    }
  }, []);

  const clearCache = useCallback(() => {
    if (service.current) {
      service.current.clearCache();
    }
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    clearCache
  };
}

/**
 * Hook for MCP tools specifically
 */
export function useMCPTool<T = any>(
  name: MCPToolName,
  args: any = {},
  options: UseMCPOptions = {}
) {
  return useMCPData<T>('tool', name, args, options);
}

/**
 * Hook for MCP resources specifically
 */
export function useMCPResource<T = any>(
  uri: MCPResourceURI,
  options: UseMCPOptions = {}
) {
  return useMCPData<T>('resource', uri, {}, options);
}

/**
 * Hook for MCP prompts specifically
 */
export function useMCPPrompt<T = string>(
  name: MCPPromptName,
  args: any = {},
  options: UseMCPOptions = {}
) {
  return useMCPData<T>('prompt', name, args, options);
}

/**
 * Hook for multiple MCP calls
 */
export function useMCPBatch<T = any>(
  calls: Array<{
    type: 'tool' | 'resource' | 'prompt';
    name: string;
    args?: any;
  }>,
  options: UseMCPOptions = {}
) {
  const [state, setState] = useState<MCPDataState<T[]>>({
    data: null,
    loading: false,
    error: null,
    lastFetch: null,
    cached: false
  });

  const service = useRef<MCPApiService | null>(null);

  useEffect(() => {
    if (!service.current) {
      service.current = getMCPApiService();
    }
  }, []);

  const fetch = useCallback(async () => {
    if (!service.current) return;

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const promises = calls.map(async (call) => {
        switch (call.type) {
          case 'tool':
            return await service.current!.callTool(call.name as MCPToolName, call.args || {});
          case 'resource':
            return await service.current!.getResource(call.name as MCPResourceURI);
          case 'prompt':
            return await service.current!.invokePrompt(call.name as MCPPromptName, call.args || {});
          default:
            throw new Error(`Unknown type: ${call.type}`);
        }
      });

      const results = await Promise.all(promises);

      setState({
        data: results as T[],
        loading: false,
        error: null,
        lastFetch: new Date(),
        cached: false
      });

      options.onSuccess?.(results);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Batch operation failed';

      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        lastFetch: new Date()
      }));

      options.onError?.(errorMessage);
    }
  }, [calls, options.onSuccess, options.onError]);

  useEffect(() => {
    if (options.autoFetch !== false) {
      fetch();
    }
  }, [fetch, options.autoFetch]);

  return {
    ...state,
    refetch: fetch
  };
}

/**
 * Hook for MCP service configuration and management
 */
export function useMCPService(config?: MCPServiceConfig) {
  const [service, setService] = useState<MCPApiService | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const mcpService = config ? getMCPApiService(config) : getMCPApiService();
    setService(mcpService);
    setIsReady(true);
  }, [config]);

  return {
    service,
    isReady,
    clearCache: () => service?.clearCache(),
    getCacheStats: () => service?.getCacheStats(),
    getConnectionStatus: () => service?.getConnectionStatus()
  };
}