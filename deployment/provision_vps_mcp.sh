#!/bin/bash
# provision_vps_mcp.sh - VPS provisioning specifically for MCP backend deployment
# Extended version of the original provision_vps.sh with MCP-specific enhancements

set -e  # Exit on any error
set -u  # Exit on undefined variables

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VPS_SETUP_DIR="/home/luiz/vps-setup"

# Load VPS configuration
if [[ -f "${VPS_SETUP_DIR}/config.env" ]]; then
    source "${VPS_SETUP_DIR}/config.env"
else
    echo "Error: VPS config.env not found at ${VPS_SETUP_DIR}/config.env"
    exit 1
fi

# MCP-specific configuration
MCP_SOURCE_DIR="/home/luiz/dashboard-v2-mcp"
DEPLOYMENT_MODE="${1:-full}"  # full, provision-only, deploy-only

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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
    echo "Usage: $0 [MODE]"
    echo ""
    echo "Modes:"
    echo "  full           - Complete VPS provisioning + MCP deployment (default)"
    echo "  provision-only - Only provision VPS infrastructure"
    echo "  deploy-only    - Only deploy MCP backend (assumes VPS is provisioned)"
    echo "  verify         - Verify existing deployment"
    echo ""
    echo "Examples:"
    echo "  $0                    # Full provisioning and deployment"
    echo "  $0 provision-only     # Only set up VPS infrastructure"
    echo "  $0 deploy-only        # Only deploy MCP code"
}

# Enhanced prerequisite checks for MCP
check_prerequisites() {
    log "Checking MCP deployment prerequisites..."

    # Check VPS configuration
    if [[ "${VPS_IP}" == "[TO_BE_PROVIDED]" ]]; then
        error "VPS_IP not configured. Please update ${VPS_SETUP_DIR}/config.env with the actual VPS IP address."
        exit 1
    fi

    # Check SSH key
    if [[ ! -f "${SSH_KEY_PATH}" ]]; then
        error "SSH key not found at ${SSH_KEY_PATH}"
        error "Please generate an SSH key pair first: ssh-keygen -t rsa -b 4096"
        exit 1
    fi

    # Check MCP source directory
    if [[ ! -d "${MCP_SOURCE_DIR}" ]]; then
        error "MCP source directory not found: ${MCP_SOURCE_DIR}"
        error "Please ensure the MCP backend has been created (Task 10)"
        exit 1
    fi

    # Check essential MCP files
    if [[ ! -f "${MCP_SOURCE_DIR}/package.json" ]]; then
        error "package.json not found in MCP source directory"
        exit 1
    fi

    # Check VPS setup scripts
    if [[ ! -d "${VPS_SETUP_DIR}/setup_scripts" ]]; then
        error "VPS setup scripts not found at ${VPS_SETUP_DIR}/setup_scripts"
        error "Please ensure VPS setup scripts are available (Task 2)"
        exit 1
    fi

    # Check deployment scripts
    if [[ ! -f "${SCRIPT_DIR}/build_and_deploy_mcp.sh" ]]; then
        error "MCP deployment script not found: ${SCRIPT_DIR}/build_and_deploy_mcp.sh"
        exit 1
    fi

    success "Prerequisites check completed"
}

# Test SSH connectivity with enhanced error reporting
test_ssh_connection() {
    log "Testing SSH connection to ${VPS_IP}..."

    if ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "echo 'SSH connection test successful'" 2>/dev/null; then
        success "SSH connection established successfully"
        return 0
    else
        error "Failed to connect to VPS at ${VPS_IP}"
        error "Please ensure:"
        error "  1. VPS is running and accessible"
        error "  2. SSH key is properly configured on the VPS"
        error "  3. Root SSH access is enabled"
        error "  4. Port 22 is open in firewall"

        # Additional diagnostics
        log "Running connection diagnostics..."
        ping -c 3 "${VPS_IP}" && success "VPS is reachable via ping" || warning "VPS not responding to ping"

        return 1
    fi
}

# Upload MCP-enhanced setup files
upload_setup_files() {
    log "Uploading MCP setup files to VPS..."

    # Create remote directories
    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        mkdir -p /root/dashboard-v2-setup
        mkdir -p /root/dashboard-v2-setup/deployment
    "

    # Upload VPS setup scripts
    log "Uploading VPS setup scripts..."
    scp ${SSH_OPTIONS} -r "${VPS_SETUP_DIR}/setup_scripts/" "${VPS_USER}@${VPS_IP}:/root/dashboard-v2-setup/"

    # Upload MCP-specific deployment scripts
    log "Uploading MCP deployment scripts..."
    scp ${SSH_OPTIONS} "${SCRIPT_DIR}"/*.sh "${VPS_USER}@${VPS_IP}:/root/dashboard-v2-setup/deployment/"
    scp ${SSH_OPTIONS} "${SCRIPT_DIR}/.env.mcp.production" "${VPS_USER}@${VPS_IP}:/root/dashboard-v2-setup/deployment/"

    # Upload configuration
    log "Uploading configuration files..."
    scp ${SSH_OPTIONS} "${VPS_SETUP_DIR}/config.env" "${VPS_USER}@${VPS_IP}:/root/dashboard-v2-setup/"

    success "Setup files uploaded successfully"
}

# Execute VPS provisioning
execute_vps_provisioning() {
    log "Executing VPS provisioning for MCP backend..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        cd /root/dashboard-v2-setup

        # Make scripts executable
        chmod +x setup_scripts/*.sh
        chmod +x deployment/*.sh

        # Run MCP-specific installation
        if [[ -f setup_scripts/install_everything_mcp.sh ]]; then
            echo 'Running MCP-specific VPS setup...'
            VPS_IP='${VPS_IP}' PROJECT_NAME='${PROJECT_NAME}' bash setup_scripts/install_everything_mcp.sh
        else
            echo 'MCP-specific installer not found, using standard installer...'
            VPS_IP='${VPS_IP}' PROJECT_NAME='${PROJECT_NAME}' bash setup_scripts/install_everything.sh

            # Install MCP-specific components manually
            if [[ -f setup_scripts/install_nodejs_mcp.sh ]]; then
                bash setup_scripts/install_nodejs_mcp.sh
            fi

            if [[ -f setup_scripts/setup_mcp_systemd.sh ]]; then
                bash setup_scripts/setup_mcp_systemd.sh
            fi
        fi

        echo 'VPS provisioning completed'
    "

    if [[ $? -eq 0 ]]; then
        success "VPS provisioning completed successfully"
    else
        error "VPS provisioning failed"
        return 1
    fi
}

# Deploy MCP backend
deploy_mcp_backend() {
    log "Deploying MCP backend to VPS..."

    # Run the MCP deployment script
    cd "${SCRIPT_DIR}"
    bash build_and_deploy_mcp.sh

    success "MCP backend deployment completed"
}

# Verify complete installation
verify_installation() {
    log "Verifying MCP installation on VPS..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        echo '=== System Status ==='
        uptime
        free -h
        df -h / | tail -1

        echo ''
        echo '=== Service Status ==='
        systemctl --no-pager status dashboard-mcp || echo 'MCP service not yet started'
        systemctl --no-pager status ollama || echo 'Ollama service not found'
        systemctl --no-pager status nginx || echo 'Nginx service not found'

        echo ''
        echo '=== Listening Ports ==='
        netstat -tlnp | grep -E ':(80|3000|11434)' || echo 'Services may not be running yet'

        echo ''
        echo '=== MCP Directory Structure ==='
        if [[ -d /opt/salesops/dashboard-v2-mcp ]]; then
            ls -la /opt/salesops/dashboard-v2-mcp/
        else
            echo 'MCP directory not yet created'
        fi

        echo ''
        echo '=== Available Models (Ollama) ==='
        if command -v ollama >/dev/null 2>&1; then
            ollama list 2>/dev/null || echo 'No models installed yet'
        else
            echo 'Ollama not yet installed'
        fi

        echo ''
        echo '=== Node.js Environment ==='
        if command -v node >/dev/null 2>&1; then
            echo \"Node.js: \$(node --version)\"
            echo \"npm: \$(npm --version)\"
            echo \"TypeScript: \$(tsc --version 2>/dev/null || echo 'Not installed')\"
        else
            echo 'Node.js not yet installed'
        fi

        echo '=== Verification completed ==='
    "

    success "Installation verification completed"
}

# Test MCP deployment
test_mcp_deployment() {
    log "Testing MCP deployment..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        echo '=== MCP Service Test ==='

        # Check if service is running
        if systemctl is-active --quiet dashboard-mcp; then
            echo '✅ MCP service is active'

            # Test health endpoint
            if curl -f -s http://localhost:3000/health >/dev/null 2>&1; then
                echo '✅ MCP health endpoint responding'
            else
                echo '❌ MCP health endpoint not responding'
                echo 'Recent logs:'
                journalctl -u dashboard-mcp --no-pager -n 10
            fi
        else
            echo '❌ MCP service is not active'
            systemctl --no-pager status dashboard-mcp || true
        fi

        echo ''
        echo '=== Ollama Integration Test ==='
        if curl -f -s http://localhost:11434/api/tags >/dev/null 2>&1; then
            echo '✅ Ollama API accessible'
            echo 'Available models:'
            curl -s http://localhost:11434/api/tags | grep -o '\"name\":\"[^\"]*\"' | cut -d'\"' -f4 || echo 'Error parsing models'
        else
            echo '❌ Ollama API not accessible'
        fi

        echo ''
        echo '=== External Access Test ==='
        if curl -f -s http://localhost/health >/dev/null 2>&1; then
            echo '✅ Nginx proxy working'
        else
            echo '❌ Nginx proxy not working'
        fi
    "

    success "MCP deployment testing completed"
}

# Show deployment summary
show_deployment_summary() {
    echo ""
    success "🎉 MCP Backend Deployment Summary"
    echo ""
    log "Target VPS: ${VPS_IP}"
    log "Deployment Mode: ${DEPLOYMENT_MODE}"
    log "MCP Source: ${MCP_SOURCE_DIR}"
    echo ""
    log "Services Configuration:"
    echo "  🔹 MCP Backend: Port 3000"
    echo "  🔹 Ollama AI: Port 11434"
    echo "  🔹 Nginx Proxy: Port 80"
    echo ""
    log "Management Commands:"
    echo "  🔧 Service: systemctl {start|stop|restart|status} dashboard-mcp"
    echo "  📊 Health: curl http://${VPS_IP}/health"
    echo "  📋 Logs: ssh ${VPS_USER}@${VPS_IP} 'journalctl -u dashboard-mcp -f'"
    echo "  🛠️  Manage: ssh ${VPS_USER}@${VPS_IP} '/usr/local/bin/mcp-manage status'"
    echo ""
    log "Next Steps:"
    echo "  1. Configure SSH tunnels for external access (Task 6)"
    echo "  2. Set up React frontend integration (Task 12)"
    echo "  3. Configure monitoring and alerts"
    echo "  4. Set up SSL/TLS certificates for production"
    echo ""
    log "Deployment URLs:"
    echo "  🌐 Direct: http://${VPS_IP}"
    echo "  🔍 Health: http://${VPS_IP}/health"
    echo "  🤖 Ollama: http://${VPS_IP}:11434 (if firewall allows)"
}

# Main execution flow
main() {
    echo "🚀 Starting MCP Backend VPS Deployment..."
    echo "Target VPS: ${VPS_IP}"
    echo "Deployment Mode: ${DEPLOYMENT_MODE}"
    echo "MCP Source: ${MCP_SOURCE_DIR}"
    echo ""

    case "${DEPLOYMENT_MODE}" in
        "full")
            log "Running full deployment (provisioning + MCP deployment)..."
            check_prerequisites
            test_ssh_connection
            upload_setup_files
            execute_vps_provisioning
            deploy_mcp_backend
            verify_installation
            test_mcp_deployment
            ;;
        "provision-only")
            log "Running VPS provisioning only..."
            check_prerequisites
            test_ssh_connection
            upload_setup_files
            execute_vps_provisioning
            verify_installation
            ;;
        "deploy-only")
            log "Running MCP deployment only..."
            check_prerequisites
            test_ssh_connection
            deploy_mcp_backend
            test_mcp_deployment
            ;;
        "verify")
            log "Running verification only..."
            check_prerequisites
            test_ssh_connection
            verify_installation
            test_mcp_deployment
            ;;
        "help"|"-h"|"--help")
            show_usage
            exit 0
            ;;
        *)
            error "Unknown deployment mode: ${DEPLOYMENT_MODE}"
            show_usage
            exit 1
            ;;
    esac

    show_deployment_summary
    success "✅ MCP Backend VPS deployment completed successfully!"
}

# Handle script interruption
trap 'error "Deployment interrupted"; exit 1' INT TERM

# Run main function
main