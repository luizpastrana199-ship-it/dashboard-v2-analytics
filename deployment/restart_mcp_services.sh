#!/bin/bash
# restart_mcp_services.sh - Service management for MCP server
# This script provides comprehensive service management and health monitoring

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VPS_SETUP_DIR="/home/luiz/vps-setup"

# Load VPS configuration
if [[ -f "${VPS_SETUP_DIR}/config.env" ]]; then
    source "${VPS_SETUP_DIR}/config.env"
else
    echo -e "${RED}Error: VPS config.env not found${NC}"
    exit 1
fi

MCP_SERVICE_NAME="dashboard-mcp"
MCP_PORT="3000"
OLLAMA_SERVICE_NAME="ollama"
OLLAMA_PORT="11434"

# Logging functions
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Show usage
show_usage() {
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  start     - Start MCP service"
    echo "  stop      - Stop MCP service"
    echo "  restart   - Restart MCP service (default)"
    echo "  status    - Show service status"
    echo "  health    - Check service health"
    echo "  logs      - Show recent logs"
    echo "  full      - Full service restart (MCP + Ollama)"
    echo ""
    echo "Examples:"
    echo "  $0              # Restart MCP service"
    echo "  $0 status       # Show service status"
    echo "  $0 full         # Restart both MCP and Ollama"
}

# Check VPS connectivity
check_connectivity() {
    if ! ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "echo 'Connected'" &>/dev/null; then
        error "Failed to connect to VPS at ${VPS_IP}"
        exit 1
    fi
}

# Start MCP service
start_mcp_service() {
    log "Starting MCP service..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        systemctl start ${MCP_SERVICE_NAME}
        sleep 2
        systemctl --no-pager status ${MCP_SERVICE_NAME}
    "

    success "MCP service started"
}

# Stop MCP service
stop_mcp_service() {
    log "Stopping MCP service..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        systemctl stop ${MCP_SERVICE_NAME}
        systemctl --no-pager status ${MCP_SERVICE_NAME}
    "

    success "MCP service stopped"
}

# Restart MCP service
restart_mcp_service() {
    log "Restarting MCP service..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        systemctl restart ${MCP_SERVICE_NAME}
        sleep 3
        systemctl --no-pager status ${MCP_SERVICE_NAME}
    "

    success "MCP service restarted"
}

# Show service status
show_service_status() {
    log "Checking service status..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        echo '=== MCP Service Status ==='
        systemctl --no-pager status ${MCP_SERVICE_NAME} || true

        echo ''
        echo '=== Ollama Service Status ==='
        systemctl --no-pager status ${OLLAMA_SERVICE_NAME} || true

        echo ''
        echo '=== Listening Ports ==='
        netstat -tlnp | grep -E ':${MCP_PORT}|:${OLLAMA_PORT}' || echo 'No services listening on expected ports'

        echo ''
        echo '=== System Resources ==='
        free -h
        df -h / | tail -1
        uptime
    "
}

# Check service health
check_service_health() {
    log "Performing health checks..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        echo '=== MCP Health Check ==='
        if curl -s -f http://localhost:${MCP_PORT}/health; then
            echo -e '\n✅ MCP health check passed'
        else
            echo -e '\n❌ MCP health check failed'
            echo 'Recent MCP logs:'
            journalctl -u ${MCP_SERVICE_NAME} --no-pager -n 10
        fi

        echo ''
        echo '=== Ollama Health Check ==='
        if curl -s -f http://localhost:${OLLAMA_PORT}/api/tags >/dev/null 2>&1; then
            echo '✅ Ollama is accessible'
            echo 'Available models:'
            curl -s http://localhost:${OLLAMA_PORT}/api/tags | grep -o '\"name\":\"[^\"]*\"' | cut -d'\"' -f4 || echo 'No models found'
        else
            echo '❌ Ollama not accessible'
        fi

        echo ''
        echo '=== Process Check ==='
        ps aux | grep -E '(node|ollama)' | grep -v grep || echo 'No Node.js or Ollama processes found'
    "
}

# Show service logs
show_service_logs() {
    log "Showing recent service logs..."

    local lines="${1:-50}"

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        echo '=== Recent MCP Logs (last ${lines} lines) ==='
        journalctl -u ${MCP_SERVICE_NAME} --no-pager -n ${lines}

        echo ''
        echo '=== Recent Ollama Logs (last 20 lines) ==='
        journalctl -u ${OLLAMA_SERVICE_NAME} --no-pager -n 20 || echo 'Ollama logs not available'
    "
}

# Full service restart (including dependencies)
full_service_restart() {
    log "Performing full service restart..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        echo 'Stopping MCP service...'
        systemctl stop ${MCP_SERVICE_NAME} || true

        echo 'Restarting Ollama service...'
        systemctl restart ${OLLAMA_SERVICE_NAME} || true
        sleep 5

        echo 'Starting MCP service...'
        systemctl start ${MCP_SERVICE_NAME}
        sleep 3

        echo 'Checking services status...'
        systemctl --no-pager status ${OLLAMA_SERVICE_NAME} || true
        systemctl --no-pager status ${MCP_SERVICE_NAME} || true

        echo 'Verifying ports are listening...'
        netstat -tlnp | grep -E ':${MCP_PORT}|:${OLLAMA_PORT}' || echo 'Services may still be starting...'
    "

    success "Full service restart completed"
}

# Interactive service monitor
interactive_monitor() {
    log "Starting interactive service monitor..."
    log "Press Ctrl+C to exit"

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        while true; do
            clear
            echo '=== Dashboard V2 MCP Service Monitor ==='
            echo \"Last updated: \$(date)\"
            echo ''

            # Service status
            echo '--- Service Status ---'
            systemctl is-active ${MCP_SERVICE_NAME} && echo '✅ MCP: Running' || echo '❌ MCP: Stopped'
            systemctl is-active ${OLLAMA_SERVICE_NAME} && echo '✅ Ollama: Running' || echo '❌ Ollama: Stopped'

            echo ''
            echo '--- Port Status ---'
            netstat -tlnp | grep -q :${MCP_PORT} && echo '✅ MCP Port ${MCP_PORT}: Listening' || echo '❌ MCP Port ${MCP_PORT}: Not listening'
            netstat -tlnp | grep -q :${OLLAMA_PORT} && echo '✅ Ollama Port ${OLLAMA_PORT}: Listening' || echo '❌ Ollama Port ${OLLAMA_PORT}: Not listening'

            echo ''
            echo '--- Recent Logs (last 5 lines) ---'
            journalctl -u ${MCP_SERVICE_NAME} --no-pager -n 5 --no-hostname | tail -5 || echo 'No logs available'

            echo ''
            echo 'Press Ctrl+C to exit monitor'
            sleep 10
        done
    "
}

# Main execution function
main() {
    local command="${1:-restart}"

    echo "🔧 MCP Service Management Tool"
    echo "Target VPS: ${VPS_IP}"
    echo "Command: ${command}"
    echo ""

    # Check connectivity first
    check_connectivity

    case "${command}" in
        "start")
            start_mcp_service
            ;;
        "stop")
            stop_mcp_service
            ;;
        "restart")
            restart_mcp_service
            ;;
        "status")
            show_service_status
            ;;
        "health")
            check_service_health
            ;;
        "logs")
            show_service_logs "${2:-50}"
            ;;
        "full")
            full_service_restart
            ;;
        "monitor")
            interactive_monitor
            ;;
        "help"|"-h"|"--help")
            show_usage
            exit 0
            ;;
        *)
            warning "Unknown command: ${command}"
            show_usage
            exit 1
            ;;
    esac

    echo ""
    success "✅ Operation completed"

    # Show quick status after any operation
    if [[ "${command}" != "status" && "${command}" != "monitor" ]]; then
        echo ""
        log "Quick status check:"
        ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
            systemctl is-active ${MCP_SERVICE_NAME} && echo '✅ MCP service is active' || echo '❌ MCP service is inactive'
            netstat -tlnp | grep -q :${MCP_PORT} && echo '✅ Port ${MCP_PORT} is listening' || echo '❌ Port ${MCP_PORT} not listening'
        "
    fi
}

# Handle script interruption
trap 'error "Operation interrupted"; exit 1' INT TERM

# Run main function with all arguments
main "$@"