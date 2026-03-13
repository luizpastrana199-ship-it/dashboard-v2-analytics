#!/bin/bash
# provision_vps.sh - Complete VPS setup automation for Dashboard V2
# This script provisions a new VPS with zero-touch deployment

set -e  # Exit on any error
set -u  # Exit on undefined variables

# Load configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config.env"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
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
    log "Checking prerequisites..."

    # Check if VPS_IP is set
    if [[ "${VPS_IP}" == "[TO_BE_PROVIDED]" ]]; then
        error "VPS_IP not configured. Please update config.env with the actual VPS IP address."
        exit 1
    fi

    # Check SSH key exists
    if [[ ! -f "${SSH_KEY_PATH}" ]]; then
        error "SSH key not found at ${SSH_KEY_PATH}"
        error "Please generate an SSH key pair first: ssh-keygen -t rsa -b 4096"
        exit 1
    fi

    # Check if setup scripts exist
    if [[ ! -d "${SCRIPT_DIR}/../setup_scripts" ]]; then
        error "setup_scripts directory not found. This will be created by Task 2."
        error "Please run Task 2 first to create the remote installation scripts."
        exit 1
    fi

    # Check if requirements.txt exists
    if [[ ! -f "${SCRIPT_DIR}/../requirements.txt" ]]; then
        warning "requirements.txt not found. This will be created by Task 4."
    fi

    success "Prerequisites check completed"
}

# Test SSH connectivity
test_ssh_connection() {
    log "Testing SSH connection to ${VPS_IP}..."

    if ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "echo 'SSH connection successful'" 2>/dev/null; then
        success "SSH connection established successfully"
        return 0
    else
        error "Failed to connect to VPS at ${VPS_IP}"
        error "Please ensure:"
        error "  1. VPS is running and accessible"
        error "  2. SSH key is properly configured on the VPS"
        error "  3. Root SSH access is enabled"
        return 1
    fi
}

# Upload project files to VPS
upload_files() {
    log "Uploading project files to VPS..."

    # Create remote directories
    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "mkdir -p /root/dashboard-v2-setup"

    # Upload setup scripts
    if [[ -d "${SCRIPT_DIR}/../setup_scripts" ]]; then
        log "Uploading setup scripts..."
        scp ${SSH_OPTIONS} -r "${SCRIPT_DIR}/../setup_scripts/" "${VPS_USER}@${VPS_IP}:/root/dashboard-v2-setup/"
        success "Setup scripts uploaded"
    fi

    # Upload requirements.txt if it exists
    if [[ -f "${SCRIPT_DIR}/../requirements.txt" ]]; then
        log "Uploading requirements.txt..."
        scp ${SSH_OPTIONS} "${SCRIPT_DIR}/../requirements.txt" "${VPS_USER}@${VPS_IP}:/root/dashboard-v2-setup/"
        success "requirements.txt uploaded"
    fi

    # Upload config files
    log "Uploading configuration files..."
    scp ${SSH_OPTIONS} "${SCRIPT_DIR}/config.env" "${VPS_USER}@${VPS_IP}:/root/dashboard-v2-setup/"

    success "All files uploaded successfully"
}

# Execute remote setup
execute_remote_setup() {
    log "Executing remote installation on VPS..."

    # Make setup script executable and run it
    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        cd /root/dashboard-v2-setup
        chmod +x setup_scripts/install_everything.sh
        VPS_IP='${VPS_IP}' PROJECT_NAME='${PROJECT_NAME}' bash setup_scripts/install_everything.sh
    "

    if [[ $? -eq 0 ]]; then
        success "Remote setup completed successfully"
    else
        error "Remote setup failed"
        return 1
    fi
}

# Verify installation
verify_installation() {
    log "Verifying installation..."

    # Test if services are running
    ssh ${SSH_OPTIONS} "${VPS_USER}@${VPS_IP}" "
        # Check if systemd services are active (this will be defined in Task 2)
        echo 'Checking system status...'
        systemctl --no-pager status || true

        # Check if ports are listening
        echo 'Checking listening ports...'
        netstat -tlnp | grep -E ':(5050|11434|3000)' || true

        echo 'Verification completed'
    "

    success "Installation verification completed"
}

# Main execution flow
main() {
    echo "🚀 Starting automated VPS setup for Dashboard V2..."
    echo "Target VPS: ${VPS_IP}"
    echo "Project: ${PROJECT_NAME}"
    echo ""

    # Execute setup steps
    check_prerequisites
    test_ssh_connection
    upload_files
    execute_remote_setup
    verify_installation

    echo ""
    success "✅ VPS setup completed successfully!"
    echo ""
    echo "Next steps:"
    echo "1. Configure your local environment to connect to the new VPS"
    echo "2. Test the dashboard endpoints"
    echo "3. Set up SSH tunnels for public access"
    echo ""
    echo "Dashboard V2 should be accessible at:"
    echo "  - FastAPI: http://${VPS_IP}:${DASHBOARD_PORT}"
    echo "  - React Frontend: http://${VPS_IP}:${REACT_PORT}"
    echo "  - Ollama API: http://${VPS_IP}:${OLLAMA_PORT}"
}

# Handle script interruption
trap 'error "Setup interrupted"; exit 1' INT TERM

# Run main function
main "$@"