#!/bin/bash
# test_connection.sh - Test SSH connectivity to VPS
# Usage: ./test_connection.sh [VPS_IP]

set -e

# Load configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/config.env"

# Override VPS_IP if provided as argument
if [[ $# -gt 0 ]]; then
    VPS_IP="$1"
fi

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

echo "🔍 Testing SSH connection to VPS..."
echo "Target: ${VPS_IP}"
echo ""

# Test SSH connectivity
if [[ "${VPS_IP}" == "[TO_BE_PROVIDED]" ]]; then
    echo -e "${RED}❌ VPS_IP not configured${NC}"
    echo "Please update config.env with the actual VPS IP address"
    echo "Or run: ./test_connection.sh YOUR_VPS_IP"
    exit 1
fi

echo "Testing connection..."
if ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null root@"${VPS_IP}" "echo 'Connection test successful'" 2>/dev/null; then
    echo -e "${GREEN}✅ SSH connection successful${NC}"
    echo ""
    echo "VPS is ready for provisioning!"
    echo "Run: ./provision_vps.sh"
else
    echo -e "${RED}❌ SSH connection failed${NC}"
    echo ""
    echo "Troubleshooting steps:"
    echo "1. Verify VPS IP address is correct"
    echo "2. Ensure VPS is running and accessible"
    echo "3. Check SSH key is installed on VPS:"
    echo "   ssh-copy-id root@${VPS_IP}"
    echo "4. Verify root SSH access is enabled on VPS"
    exit 1
fi