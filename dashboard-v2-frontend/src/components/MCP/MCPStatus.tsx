/**
 * MCP Connection Status Component
 * Displays real-time connection status and provides connection controls
 */
import React from 'react';
import { useMCPConnection } from '../../hooks/useMCPData';

interface MCPStatusProps {
  showDetails?: boolean;
  showControls?: boolean;
  className?: string;
  onStatusChange?: (status: string) => void;
}

export const MCPStatus: React.FC<MCPStatusProps> = ({
  showDetails = false,
  showControls = false,
  className = '',
  onStatusChange
}) => {
  const {
    status,
    isConnected,
    lastConnected,
    error,
    retryCount,
    connect,
    disconnect,
    clearCache
  } = useMCPConnection();

  React.useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);

  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'connecting':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'connected':
        return '🟢';
      case 'connecting':
        return '🟡';
      case 'error':
        return '🔴';
      default:
        return '⚫';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'connected':
        return 'Connected';
      case 'connecting':
        return 'Connecting...';
      case 'error':
        return 'Connection Error';
      default:
        return 'Disconnected';
    }
  };

  const handleConnect = async () => {
    try {
      await connect();
    } catch (error) {
      console.error('Failed to connect:', error);
    }
  };

  const handleDisconnect = () => {
    disconnect();
  };

  const handleClearCache = () => {
    clearCache();
  };

  return (
    <div className={`mcp-status ${className}`}>
      {/* Basic Status Display */}
      <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm border ${getStatusColor()}`}>
        <span className="mr-2">{getStatusIcon()}</span>
        <span className="font-medium">MCP {getStatusText()}</span>
        {retryCount > 0 && status === 'error' && (
          <span className="ml-2 text-xs opacity-75">
            (Retry {retryCount})
          </span>
        )}
      </div>

      {/* Detailed Information */}
      {showDetails && (
        <div className="mt-2 text-xs text-gray-600 space-y-1">
          {lastConnected && (
            <div>
              Last connected: {lastConnected.toLocaleTimeString()}
            </div>
          )}
          {error && (
            <div className="text-red-600">
              Error: {error}
            </div>
          )}
          {isConnected && (
            <div className="text-green-600">
              Connected to MCP server
            </div>
          )}
        </div>
      )}

      {/* Connection Controls */}
      {showControls && (
        <div className="mt-3 flex space-x-2">
          {!isConnected ? (
            <button
              onClick={handleConnect}
              disabled={status === 'connecting'}
              className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status === 'connecting' ? 'Connecting...' : 'Connect'}
            </button>
          ) : (
            <button
              onClick={handleDisconnect}
              className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
            >
              Disconnect
            </button>
          )}

          <button
            onClick={handleClearCache}
            className="px-3 py-1 bg-orange-500 text-white rounded text-sm hover:bg-orange-600"
          >
            Clear Cache
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Compact MCP Status Indicator (for header/navbar)
 */
export const MCPStatusIndicator: React.FC<{
  onClick?: () => void;
  className?: string;
}> = ({ onClick, className = '' }) => {
  const { status, isConnected } = useMCPConnection();

  const getIndicatorColor = () => {
    switch (status) {
      case 'connected':
        return 'bg-green-400';
      case 'connecting':
        return 'bg-yellow-400 animate-pulse';
      case 'error':
        return 'bg-red-400';
      default:
        return 'bg-gray-400';
    }
  };

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center space-x-2 ${className}`}
      title={`MCP Status: ${status}`}
    >
      <div className={`w-2 h-2 rounded-full ${getIndicatorColor()}`} />
      <span className="text-xs text-gray-600 hidden sm:inline">
        MCP {isConnected ? 'Connected' : 'Offline'}
      </span>
    </button>
  );
};

/**
 * MCP Status Banner (for alerts)
 */
export const MCPStatusBanner: React.FC<{
  showWhenConnected?: boolean;
  dismissible?: boolean;
  onDismiss?: () => void;
}> = ({
  showWhenConnected = false,
  dismissible = true,
  onDismiss
}) => {
  const { status, isConnected, error } = useMCPConnection();
  const [dismissed, setDismissed] = React.useState(false);

  // Don't show banner if connected and showWhenConnected is false
  if (isConnected && !showWhenConnected) {
    return null;
  }

  // Don't show if dismissed
  if (dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  const getBannerStyle = () => {
    switch (status) {
      case 'connected':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'connecting':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  const getBannerMessage = () => {
    switch (status) {
      case 'connected':
        return 'Connected to MCP server. Real-time data is available.';
      case 'connecting':
        return 'Connecting to MCP server...';
      case 'error':
        return error ? `MCP Connection Error: ${error}` : 'Failed to connect to MCP server. Some features may be unavailable.';
      default:
        return 'MCP server is offline. Running in fallback mode.';
    }
  };

  return (
    <div className={`border-l-4 p-4 ${getBannerStyle()}`} role="alert">
      <div className="flex justify-between items-start">
        <div className="flex">
          <div className="flex-shrink-0">
            <span className="text-lg">
              {status === 'connected' ? '✅' : status === 'error' ? '❌' : '⚠️'}
            </span>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium">
              MCP Connection Status
            </p>
            <p className="mt-1 text-sm">
              {getBannerMessage()}
            </p>
          </div>
        </div>
        {dismissible && (
          <button
            onClick={handleDismiss}
            className="ml-3 inline-flex text-gray-400 hover:text-gray-600 focus:outline-none"
          >
            <span className="sr-only">Dismiss</span>
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * MCP Health Dashboard
 */
export const MCPHealthDashboard: React.FC = () => {
  const {
    status,
    isConnected,
    lastConnected,
    error,
    retryCount,
    connect,
    disconnect,
    clearCache
  } = useMCPConnection();

  const [showAdvanced, setShowAdvanced] = React.useState(false);

  return (
    <div className="mcp-health-dashboard bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          MCP Server Health
        </h3>
        <MCPStatusIndicator />
      </div>

      {/* Main Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Connection Status</div>
          <div className={`text-lg font-semibold mt-1 ${
            isConnected ? 'text-green-600' : 'text-red-600'
          }`}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Last Connected</div>
          <div className="text-lg font-semibold mt-1 text-gray-900">
            {lastConnected ? lastConnected.toLocaleString() : 'Never'}
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Retry Count</div>
          <div className="text-lg font-semibold mt-1 text-gray-900">
            {retryCount}
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <div className="flex items-center">
            <span className="text-red-600 mr-2">⚠️</span>
            <div>
              <div className="font-medium text-red-800">Connection Error</div>
              <div className="text-sm text-red-600 mt-1">{error}</div>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex space-x-3 mb-4">
        {!isConnected ? (
          <button
            onClick={connect}
            disabled={status === 'connecting'}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'connecting' ? 'Connecting...' : 'Reconnect'}
          </button>
        ) : (
          <button
            onClick={disconnect}
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Disconnect
          </button>
        )}

        <button
          onClick={clearCache}
          className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
        >
          Clear Cache
        </button>

        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
        >
          {showAdvanced ? 'Hide' : 'Show'} Advanced
        </button>
      </div>

      {/* Advanced Information */}
      {showAdvanced && (
        <div className="border-t pt-4">
          <h4 className="font-medium text-gray-900 mb-3">Advanced Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="font-medium text-gray-700">Connection Details</div>
              <div className="mt-1 text-gray-600">
                <div>Status: {status}</div>
                <div>Connected: {isConnected ? 'Yes' : 'No'}</div>
                <div>Retries: {retryCount}</div>
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-700">Last Activity</div>
              <div className="mt-1 text-gray-600">
                <div>Last Connected: {lastConnected?.toLocaleString() || 'Never'}</div>
                <div>Error: {error || 'None'}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};