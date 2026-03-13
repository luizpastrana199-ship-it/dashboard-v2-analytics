#!/bin/bash
# sync_mcp_code.sh - Sync MCP codebase to VPS
# This script syncs only the MCP source code for development iterations

set -e  # Exit on any error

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
    echo -e "${RED}Error: VPS config.env not found${NC}"
    exit 1
fi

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

# Check if MCP backend has changed
check_for_changes() {
    log "Checking for changes in MCP backend..."

    if [[ ! -d "${MCP_SOURCE}" ]]; then
        error "MCP source directory not found: ${MCP_SOURCE}"
        exit 1
    fi

    cd "${MCP_SOURCE}"

    # Check if there are any changes to sync
    local files_changed=false
    if [[ -n "$(git status --porcelain 2>/dev/null)" ]]; then
        files_changed=true
        warning "Uncommitted changes detected in MCP source"
    fi

    # Check if dist directory is newer than src
    if [[ ! -d "dist" ]]; then
        log "No dist directory found, build required"
        return 0
    fi

    if [[ "src" -nt "dist" ]]; then
        log "Source files newer than dist, rebuild required"
        return 0
    fi

    success "Change check completed"
    cd "${SCRIPT_DIR}"
}

# Build MCP incrementally
build_mcp() {
    log "Building MCP TypeScript project..."

    cd "${MCP_SOURCE}"

    # Install/update dependencies if package.json changed
    if [[ "package.json" -nt "node_modules" ]] || [[ ! -d "node_modules" ]]; then
        log "Installing/updating dependencies..."
        npm install
    fi

    # Build TypeScript
    log "Compiling TypeScript..."
    npm run build

    if [[ ! -f "dist/server.js" ]]; then
        error "Build failed - dist/server.js not created"
        exit 1
    fi

    success "MCP build completed"
    cd "${SCRIPT_DIR}"
}

# Sync source files to VPS
sync_source_files() {
    log "Syncing source files to VPS..."

    cd "${MCP_SOURCE}"

    # Create rsync exclude file
    cat > /tmp/mcp-sync-exclude << 'EOF'
node_modules/
.git/
.env
.env.local
.env.development
npm-debug.log*
yarn-debug.log*
yarn-error.log*
*.log
.DS_Store
.vscode/
.idea/
coverage/
test/
*.test.ts
*.test.js
EOF

    # Sync files using rsync for efficiency
    rsync -avz \
        --exclude-from=/tmp/mcp-sync-exclude \
        --delete-after \
        --progress \
        -e "ssh ${SSH_OPTIONS}" \
        . "${VPS_USER}@${VPS_IP}:${MCP_REMOTE_DIR}/"

    # Clean up
    rm -f /tmp/mcp-sync-exclude

    success "Source sync completed"
    cd "${SCRIPT_DIR}"
}

# Install production dependencies on VPS
install_vps_dependencies() {
    log "Installing production dependencies on VPS..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        cd ${MCP_REMOTE_DIR}

        # Install only production dependencies
        sudo -u ${REMOTE_USER} npm install --production --no-optional

        # Set proper ownership
        chown -R ${REMOTE_USER}:${REMOTE_USER} node_modules

        echo 'Dependencies installation completed'
    "

    success "VPS dependencies installed"
}

# Restart MCP service
restart_service() {
    log "Restarting MCP service..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        # Check if service exists
        if systemctl list-unit-files | grep -q ${MCP_SERVICE_NAME}; then
            systemctl restart ${MCP_SERVICE_NAME}
            sleep 2

            # Verify service is running
            systemctl --no-pager status ${MCP_SERVICE_NAME}

            echo 'Service restart completed'
        else
            echo 'Service ${MCP_SERVICE_NAME} not found - run full deployment first'
            exit 1
        fi
    "

    success "Service restart completed"
}

# Verify deployment
verify_sync() {
    log "Verifying sync deployment..."

    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        cd ${MCP_REMOTE_DIR}

        # Check if main files exist
        if [[ ! -f dist/server.js ]]; then
            echo 'Error: dist/server.js not found'
            exit 1
        fi

        if [[ ! -f package.json ]]; then
            echo 'Error: package.json not found'
            exit 1
        fi

        # Test health endpoint
        sleep 3
        curl -f http://localhost:3000/health >/dev/null 2>&1 && \
            echo 'Health check passed' || \
            echo 'Health check failed - checking logs...'

        # Show recent logs
        journalctl -u ${MCP_SERVICE_NAME} --no-pager -n 5
    "

    success "Verification completed"
}

# Main execution function
main() {
    echo "🔄 Syncing MCP Backend Code to VPS..."
    echo "Source: ${MCP_SOURCE}"
    echo "Target: ${VPS_IP}:${MCP_REMOTE_DIR}"
    echo ""

    # Execute sync steps
    check_for_changes
    build_mcp
    sync_source_files
    install_vps_dependencies
    restart_service
    verify_sync

    echo ""
    success "✅ MCP code sync completed successfully!"
    echo ""
    echo "🔍 To check service status:"
    echo "  ssh ${VPS_USER}@${VPS_IP} 'systemctl status ${MCP_SERVICE_NAME}'"
    echo ""
    echo "📋 To view logs:"
    echo "  ssh ${VPS_USER}@${VPS_IP} 'journalctl -u ${MCP_SERVICE_NAME} -f'"
}

# Handle script interruption
trap 'error "Sync interrupted"; exit 1' INT TERM

# Run main function
main "$@"