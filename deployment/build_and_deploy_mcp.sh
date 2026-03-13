#!/bin/bash
# build_and_deploy_mcp.sh - Complete MCP deployment automation
# This script handles the full deployment of the MCP backend to VPS

set -e  # Exit on any error
set -u  # Exit on undefined variables

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="/home/luiz"
MCP_SOURCE="${PROJECT_ROOT}/dashboard-v2-mcp"
VPS_SETUP_DIR="${PROJECT_ROOT}/vps-setup"

# Load VPS configuration
if [[ -f "${VPS_SETUP_DIR}/config.env" ]]; then
    source "${VPS_SETUP_DIR}/config.env"
else
    echo -e "${RED}Error: VPS config.env not found. Please run VPS provisioning first.${NC}"
    exit 1
fi

# MCP-specific configuration
MCP_PORT="3000"
MCP_REMOTE_DIR="/opt/salesops/dashboard-v2-mcp"
MCP_SERVICE_NAME="dashboard-mcp"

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

# Check prerequisites
check_prerequisites() {
    log "Checking MCP deployment prerequisites..."

    # Check if MCP source exists
    if [[ ! -d "${MCP_SOURCE}" ]]; then
        error "MCP source directory not found: ${MCP_SOURCE}"
        error "Please ensure the MCP backend has been created (Task 10)"
        exit 1
    fi

    # Check if VPS IP is configured
    if [[ "${VPS_IP}" == "[TO_BE_PROVIDED]" ]]; then
        error "VPS_IP not configured. Please update config.env with the actual VPS IP address."
        exit 1
    fi

    # Check if package.json exists
    if [[ ! -f "${MCP_SOURCE}/package.json" ]]; then
        error "package.json not found in MCP source directory"
        exit 1
    fi

    # Check SSH connectivity
    if ! ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "echo 'SSH connection test'" &>/dev/null; then
        error "Failed to connect to VPS at ${VPS_IP}"
        error "Please ensure VPS is accessible and SSH keys are configured"
        exit 1
    fi

    success "Prerequisites check completed"
}

# Build MCP locally
build_mcp_local() {
    log "Building MCP TypeScript project locally..."

    cd "${MCP_SOURCE}"

    # Install dependencies if node_modules doesn't exist
    if [[ ! -d "node_modules" ]]; then
        log "Installing npm dependencies..."
        npm install
    fi

    # Build TypeScript
    log "Compiling TypeScript..."
    npm run build

    if [[ ! -d "dist" ]]; then
        error "Build failed - dist directory not created"
        exit 1
    fi

    success "MCP build completed successfully"
    cd "${SCRIPT_DIR}"
}

# Prepare deployment package
prepare_deployment_package() {
    log "Preparing deployment package..."

    local temp_dir="/tmp/mcp-deployment-$(date +%s)"
    mkdir -p "${temp_dir}"

    cd "${MCP_SOURCE}"

    # Copy essential files
    cp -r dist/ "${temp_dir}/"
    cp package.json package-lock.json "${temp_dir}/"

    # Copy environment files
    if [[ -f ".env.production" ]]; then
        cp .env.production "${temp_dir}/.env"
    elif [[ -f ".env" ]]; then
        cp .env "${temp_dir}/.env.template"
        warning "Copied .env as template - you may need to adjust for production"
    fi

    # Copy any additional config files
    if [[ -f "tsconfig.json" ]]; then
        cp tsconfig.json "${temp_dir}/"
    fi

    # Create deployment archive
    cd "${temp_dir}"
    tar -czf "${temp_dir}/mcp-deployment.tar.gz" .

    # Set deployment package path for next steps
    export DEPLOYMENT_PACKAGE="${temp_dir}/mcp-deployment.tar.gz"

    success "Deployment package created: ${DEPLOYMENT_PACKAGE}"
    cd "${SCRIPT_DIR}"
}

# Setup VPS for MCP
setup_vps_mcp() {
    log "Setting up VPS for MCP deployment..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        # Create project directory
        mkdir -p ${MCP_REMOTE_DIR}

        # Create service user if doesn't exist
        if ! id -u ${REMOTE_USER} >/dev/null 2>&1; then
            useradd -r -s /bin/bash -d ${REMOTE_PROJECT_DIR} ${REMOTE_USER}
        fi

        # Set directory ownership
        chown -R ${REMOTE_USER}:${REMOTE_USER} ${MCP_REMOTE_DIR}

        echo 'VPS MCP setup completed'
    "

    success "VPS setup completed"
}

# Deploy MCP to VPS
deploy_mcp() {
    log "Deploying MCP to VPS..."

    # Upload deployment package
    log "Uploading deployment package..."
    scp ${SSH_OPTIONS} "${DEPLOYMENT_PACKAGE}" "${VPS_USER}@${VPS_IP}:/tmp/mcp-deployment.tar.gz"

    # Extract and setup on VPS
    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        cd ${MCP_REMOTE_DIR}

        # Backup existing deployment if exists
        if [[ -f package.json ]]; then
            echo 'Creating backup of existing deployment...'
            tar -czf backup-\$(date +%Y%m%d-%H%M%S).tar.gz . 2>/dev/null || true
        fi

        # Extract new deployment
        echo 'Extracting new deployment...'
        tar -xzf /tmp/mcp-deployment.tar.gz

        # Install production dependencies
        echo 'Installing production dependencies...'
        sudo -u ${REMOTE_USER} npm install --production

        # Set permissions
        chown -R ${REMOTE_USER}:${REMOTE_USER} .
        chmod +x dist/server.js 2>/dev/null || true

        # Clean up
        rm -f /tmp/mcp-deployment.tar.gz

        echo 'MCP deployment extraction completed'
    "

    success "MCP deployment completed"
}

# Configure production environment
configure_production_env() {
    log "Configuring production environment..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        cd ${MCP_REMOTE_DIR}

        # Create production .env if template exists
        if [[ -f .env.template && ! -f .env ]]; then
            cp .env.template .env
            echo 'Created .env from template - please review settings'
        fi

        # Set production-specific environment variables
        cat > .env.production << 'EOF'
NODE_ENV=production
PORT=${MCP_PORT}
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:3b
CLAUDE_API_KEY=\${CLAUDE_API_KEY}
VPS_IP=${VPS_IP}
EOF

        chown ${REMOTE_USER}:${REMOTE_USER} .env.production

        echo 'Production environment configured'
    "

    success "Production environment configuration completed"
}

# Setup systemd service
setup_systemd_service() {
    log "Setting up systemd service for MCP..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        cat > /etc/systemd/system/${MCP_SERVICE_NAME}.service << 'EOF'
[Unit]
Description=Dashboard V2 MCP Backend
After=network.target
Wants=network-online.target
After=ollama.service

[Service]
Type=simple
User=${REMOTE_USER}
WorkingDirectory=${MCP_REMOTE_DIR}
Environment=NODE_ENV=production
EnvironmentFile=${MCP_REMOTE_DIR}/.env.production
ExecStart=/usr/bin/node dist/server.js
Restart=always
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=${MCP_SERVICE_NAME}

# Security settings
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=${MCP_REMOTE_DIR}

[Install]
WantedBy=multi-user.target
EOF

        # Reload systemd and enable service
        systemctl daemon-reload
        systemctl enable ${MCP_SERVICE_NAME}

        echo 'Systemd service configured'
    "

    success "Systemd service setup completed"
}

# Start and verify MCP service
start_and_verify_service() {
    log "Starting MCP service..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        # Start the service
        systemctl start ${MCP_SERVICE_NAME}

        # Wait a moment for startup
        sleep 3

        # Check service status
        systemctl --no-pager status ${MCP_SERVICE_NAME}

        # Verify port is listening
        echo 'Checking if MCP port ${MCP_PORT} is listening...'
        netstat -tlnp | grep :${MCP_PORT} || {
            echo 'Port ${MCP_PORT} not found, checking service logs...'
            journalctl -u ${MCP_SERVICE_NAME} --no-pager -n 20
            exit 1
        }

        echo 'MCP service is running successfully'
    "

    success "MCP service started and verified"
}

# Test MCP health
test_mcp_health() {
    log "Testing MCP health..."

    # Test from VPS
    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        echo 'Testing MCP health endpoint...'
        curl -f http://localhost:${MCP_PORT}/health || {
            echo 'Health check failed, checking logs...'
            journalctl -u ${MCP_SERVICE_NAME} --no-pager -n 10
            exit 1
        }

        echo 'MCP health check passed'
    "

    # Test Ollama integration if available
    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        if systemctl is-active --quiet ollama; then
            echo 'Testing Ollama integration...'
            curl -f http://localhost:11434/api/tags >/dev/null 2>&1 && echo 'Ollama is accessible' || echo 'Ollama not accessible'
        else
            echo 'Ollama service not running - MCP will work without AI features'
        fi
    "

    success "MCP health tests completed"
}

# Cleanup temporary files
cleanup() {
    log "Cleaning up temporary files..."

    if [[ -n "${DEPLOYMENT_PACKAGE:-}" && -f "${DEPLOYMENT_PACKAGE}" ]]; then
        rm -f "${DEPLOYMENT_PACKAGE}"
        rm -rf "$(dirname "${DEPLOYMENT_PACKAGE}")"
    fi

    success "Cleanup completed"
}

# Main execution flow
main() {
    echo "🚀 Starting MCP Backend Deployment to VPS..."
    echo "Source: ${MCP_SOURCE}"
    echo "Target VPS: ${VPS_IP}"
    echo "Port: ${MCP_PORT}"
    echo ""

    # Execute deployment steps
    check_prerequisites
    build_mcp_local
    prepare_deployment_package
    setup_vps_mcp
    deploy_mcp
    configure_production_env
    setup_systemd_service
    start_and_verify_service
    test_mcp_health
    cleanup

    echo ""
    success "✅ MCP deployment completed successfully!"
    echo ""
    echo "MCP Backend is now running on:"
    echo "  🌐 VPS: http://${VPS_IP}:${MCP_PORT}"
    echo "  🔍 Health: http://${VPS_IP}:${MCP_PORT}/health"
    echo "  📊 Service: systemctl status ${MCP_SERVICE_NAME}"
    echo ""
    echo "Next steps:"
    echo "1. Configure SSH tunnels for external access (Task 6)"
    echo "2. Integrate React frontend with MCP backend (Task 12)"
    echo "3. Set up monitoring and alerts"
    echo ""
    echo "To manage the service:"
    echo "  Start: sudo systemctl start ${MCP_SERVICE_NAME}"
    echo "  Stop: sudo systemctl stop ${MCP_SERVICE_NAME}"
    echo "  Restart: sudo systemctl restart ${MCP_SERVICE_NAME}"
    echo "  Logs: sudo journalctl -u ${MCP_SERVICE_NAME} -f"
}

# Handle script interruption
trap 'error "Deployment interrupted"; cleanup; exit 1' INT TERM

# Run main function
main "$@"