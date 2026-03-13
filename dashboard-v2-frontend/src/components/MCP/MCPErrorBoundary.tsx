/**
 * MCP Error Boundary Component
 * Graceful error handling for MCP-related failures
 */
import React, { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import type { MCPError } from '../../types/mcp-types';

interface MCPErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  mcpError: MCPError | null;
}

interface MCPErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
  enableRecovery?: boolean;
  className?: string;
}

/**
 * Error boundary specifically designed for MCP integration errors
 */
export class MCPErrorBoundary extends Component<MCPErrorBoundaryProps, MCPErrorBoundaryState> {
  private retryCount = 0;
  private maxRetries = 3;

  constructor(props: MCPErrorBoundaryProps) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      mcpError: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<MCPErrorBoundaryState> {
    // Check if this is an MCP-specific error
    const mcpError = MCPErrorBoundary.extractMCPError(error);

    return {
      hasError: true,
      error,
      mcpError,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[MCPErrorBoundary] Error caught:', error);
    console.error('[MCPErrorBoundary] Error info:', errorInfo);

    this.setState({
      errorInfo,
    });

    // Call error callback if provided
    this.props.onError?.(error, errorInfo);

    // Track error (in a real app, you might send to error tracking service)
    this.trackError(error, errorInfo);
  }

  private static extractMCPError(error: Error): MCPError | null {
    // Try to extract MCP error information from the error
    if (error.message.includes('MCP')) {
      return {
        message: error.message,
        code: 500,
        details: error.stack,
      };
    }

    // Check if error has MCP-specific properties
    if ('code' in error && 'details' in error) {
      return error as unknown as MCPError;
    }

    return null;
  }

  private trackError(error: Error, errorInfo: ErrorInfo) {
    // In a real application, you would send this to your error tracking service
    const errorData = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      mcpError: this.state.mcpError,
      retryCount: this.retryCount,
    };

    console.warn('[MCPErrorBoundary] Error tracked:', errorData);
  }

  private getErrorSeverity(error: Error): 'low' | 'medium' | 'high' {
    const message = error.message.toLowerCase();

    if (message.includes('network') || message.includes('connection')) {
      return 'high';
    }
    if (message.includes('timeout') || message.includes('rate limit')) {
      return 'medium';
    }
    if (message.includes('validation') || message.includes('format')) {
      return 'low';
    }

    return 'medium';
  }

  private isRecoverable(error: Error): boolean {
    const message = error.message.toLowerCase();
    const recoverableErrors = [
      'network error',
      'timeout',
      'connection failed',
      'server error',
      'rate limited',
    ];

    return recoverableErrors.some(pattern => message.includes(pattern));
  }

  private handleRetry = () => {
    if (this.retryCount < this.maxRetries) {
      this.retryCount++;
      console.log(`[MCPErrorBoundary] Retry attempt ${this.retryCount}/${this.maxRetries}`);

      // Clear error state to retry
      this.setState({
        hasError: false,
        error: null,
        errorInfo: null,
        mcpError: null,
      });
    }
  };

  private handleReset = () => {
    this.retryCount = 0;
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      mcpError: null,
    });
  };

  private renderError() {
    const { error, mcpError, errorInfo } = this.state;
    const { showDetails = false, enableRecovery = true } = this.props;

    if (!error) return null;

    const severity = this.getErrorSeverity(error);
    const recoverable = this.isRecoverable(error) && enableRecovery;
    const canRetry = recoverable && this.retryCount < this.maxRetries;

    const severityColors = {
      low: 'border-yellow-200 bg-yellow-50 text-yellow-800',
      medium: 'border-orange-200 bg-orange-50 text-orange-800',
      high: 'border-red-200 bg-red-50 text-red-800',
    };

    const severityIcons = {
      low: '⚠️',
      medium: '🚨',
      high: '💥',
    };

    return (
      <div className={`border-l-4 p-6 rounded-lg ${severityColors[severity]}`}>
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <span className="text-2xl">{severityIcons[severity]}</span>
          </div>

          <div className="ml-4 flex-1">
            <h3 className="text-lg font-semibold mb-2">
              MCP Connection Error
            </h3>

            <div className="mb-4">
              <p className="text-sm mb-2">
                {mcpError?.message || error.message}
              </p>

              {mcpError && (
                <div className="text-xs opacity-75">
                  Error Code: {mcpError.code}
                </div>
              )}
            </div>

            {/* Error Actions */}
            <div className="flex space-x-3">
              {canRetry && (
                <button
                  onClick={this.handleRetry}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                >
                  Retry ({this.maxRetries - this.retryCount} attempts left)
                </button>
              )}

              <button
                onClick={this.handleReset}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm"
              >
                Reset
              </button>

              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 text-sm"
              >
                Reload Page
              </button>
            </div>

            {/* Detailed Error Information */}
            {showDetails && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium">
                  Technical Details
                </summary>
                <div className="mt-2 p-3 bg-gray-100 rounded text-xs font-mono">
                  <div className="mb-2">
                    <strong>Error:</strong> {error.message}
                  </div>
                  {error.stack && (
                    <div className="mb-2">
                      <strong>Stack:</strong>
                      <pre className="mt-1 whitespace-pre-wrap break-all">
                        {error.stack}
                      </pre>
                    </div>
                  )}
                  {errorInfo?.componentStack && (
                    <div className="mb-2">
                      <strong>Component Stack:</strong>
                      <pre className="mt-1 whitespace-pre-wrap break-all">
                        {errorInfo.componentStack}
                      </pre>
                    </div>
                  )}
                  {mcpError?.details && (
                    <div>
                      <strong>MCP Details:</strong>
                      <pre className="mt-1 whitespace-pre-wrap break-all">
                        {JSON.stringify(mcpError.details, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </details>
            )}

            {/* Recovery Suggestions */}
            {recoverable && (
              <div className="mt-4 p-3 bg-blue-50 rounded">
                <h4 className="text-sm font-medium text-blue-800 mb-2">
                  Recovery Suggestions:
                </h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Check your internet connection</li>
                  <li>• Verify that the MCP server is running</li>
                  <li>• Clear your browser cache and cookies</li>
                  <li>• Try refreshing the page</li>
                  {this.retryCount > 0 && (
                    <li>• The system will automatically retry the connection</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  render() {
    const { hasError } = this.state;
    const { children, fallback, className = '' } = this.props;

    if (hasError) {
      // Render custom fallback if provided
      if (fallback) {
        return (
          <div className={`mcp-error-boundary ${className}`}>
            {fallback}
          </div>
        );
      }

      // Render default error UI
      return (
        <div className={`mcp-error-boundary ${className}`}>
          {this.renderError()}
        </div>
      );
    }

    return children;
  }
}

/**
 * Hook for using error boundary functionality in functional components
 */
export const useMCPErrorHandler = () => {
  const [error, setError] = React.useState<Error | null>(null);

  const handleError = React.useCallback((error: Error) => {
    console.error('[useMCPErrorHandler] Error handled:', error);
    setError(error);
  }, []);

  const clearError = React.useCallback(() => {
    setError(null);
  }, []);

  return {
    error,
    hasError: error !== null,
    handleError,
    clearError,
  };
};

/**
 * Higher-order component for wrapping components with MCP error boundary
 */
export function withMCPErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  errorBoundaryProps?: Omit<MCPErrorBoundaryProps, 'children'>
) {
  const ComponentWithErrorBoundary = (props: P) => (
    <MCPErrorBoundary {...errorBoundaryProps}>
      <WrappedComponent {...props} />
    </MCPErrorBoundary>
  );

  ComponentWithErrorBoundary.displayName = `withMCPErrorBoundary(${WrappedComponent.displayName || WrappedComponent.name})`;

  return ComponentWithErrorBoundary;
}

/**
 * Simple error fallback component for common use cases
 */
export const MCPErrorFallback: React.FC<{
  error?: Error;
  onRetry?: () => void;
  onReset?: () => void;
  message?: string;
}> = ({
  error,
  onRetry,
  onReset,
  message = 'Something went wrong with the MCP connection'
}) => (
  <div className="flex flex-col items-center justify-center p-8 text-center">
    <div className="text-6xl mb-4">😔</div>
    <h2 className="text-xl font-semibold text-gray-900 mb-2">
      Oops! Something went wrong
    </h2>
    <p className="text-gray-600 mb-6 max-w-md">
      {message}
    </p>
    {error && (
      <p className="text-sm text-gray-500 mb-4 font-mono">
        {error.message}
      </p>
    )}
    <div className="flex space-x-3">
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Try Again
        </button>
      )}
      {onReset && (
        <button
          onClick={onReset}
          className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
        >
          Reset
        </button>
      )}
      <button
        onClick={() => window.location.reload()}
        className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
      >
        Reload Page
      </button>
    </div>
  </div>
);