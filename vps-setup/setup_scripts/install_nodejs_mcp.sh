#!/bin/bash
# install_nodejs_mcp.sh - Node.js + TypeScript + build tools for MCP deployment
# Enhanced Node.js installation specifically for MCP backend requirements

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# Configuration
NODE_VERSION="20"
NPM_VERSION="latest"
YARN_VERSION="latest"

log "Starting Node.js MCP installation..."

# Remove existing Node.js installations to avoid conflicts
log "Cleaning up existing Node.js installations..."
apt remove -y nodejs npm node-gyp nodejs-dev node-gyp-dev 2>/dev/null || true
apt autoremove -y

# Install Node.js using NodeSource repository
log "Adding NodeSource repository..."
curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -

log "Installing Node.js ${NODE_VERSION}..."
apt update
apt install -y nodejs

# Verify Node.js installation
node_version=$(node --version)
npm_version=$(npm --version)
log "Node.js version: ${node_version}"
log "npm version: ${npm_version}"

# Update npm to latest version
log "Updating npm to latest version..."
npm install -g npm@${NPM_VERSION}

# Install Yarn package manager
log "Installing Yarn package manager..."
npm install -g yarn@${YARN_VERSION}

# Install essential build tools for native modules
log "Installing build tools and dependencies..."
apt install -y \
    build-essential \
    python3 \
    python3-pip \
    make \
    g++ \
    libnss3-dev \
    libatk-bridge2.0-dev \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    libgbm1 \
    libxss1 \
    libasound2

# Install TypeScript globally
log "Installing TypeScript compiler..."
npm install -g typescript@latest

# Install essential global packages for MCP development
log "Installing essential global packages..."
npm install -g \
    tsx@latest \
    ts-node@latest \
    pm2@latest \
    nodemon@latest

# Install MCP-specific development tools
log "Installing MCP-specific tools..."
npm install -g \
    @typescript-eslint/parser@latest \
    @typescript-eslint/eslint-plugin@latest \
    prettier@latest \
    eslint@latest

# Set up npm configuration for production deployments
log "Configuring npm for production use..."
npm config set fund false
npm config set audit-level moderate
npm config set production true
npm config set optional false

# Create npm cache and log directories with proper permissions
log "Setting up npm directories..."
mkdir -p /opt/npm-cache
mkdir -p /var/log/npm
npm config set cache /opt/npm-cache
chown -R nobody:nogroup /opt/npm-cache
chmod 755 /opt/npm-cache

# Set up Node.js environment variables
log "Configuring Node.js environment..."
cat > /etc/environment << 'EOF'
NODE_ENV=production
NPM_CONFIG_LOGLEVEL=warn
NPM_CONFIG_PROGRESS=false
UV_THREADPOOL_SIZE=4
EOF

# Configure Node.js memory limits for VPS
cat > /etc/profile.d/nodejs-limits.sh << 'EOF'
# Node.js memory and performance settings for VPS
export NODE_OPTIONS="--max-old-space-size=1024"
export UV_THREADPOOL_SIZE=4
export NODE_ENV=production
EOF

chmod +x /etc/profile.d/nodejs-limits.sh

# Install PM2 ecosystem configuration
log "Setting up PM2 ecosystem..."
cat > /opt/pm2-ecosystem.config.js << 'EOF'
module.exports = {
  apps: [
    {
      name: 'dashboard-mcp',
      script: 'dist/server.js',
      cwd: '/opt/salesops/dashboard-v2-mcp',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      log_file: '/var/log/dashboard-mcp/combined.log',
      out_file: '/var/log/dashboard-mcp/out.log',
      error_file: '/var/log/dashboard-mcp/error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      watch: false,
      ignore_watch: [
        'node_modules',
        'logs',
        '*.log'
      ],
      max_memory_restart: '512M',
      restart_delay: 4000,
      max_restarts: 10,
      min_uptime: '10s',
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 8000
    }
  ]
};
EOF

# Create PM2 log directory
mkdir -p /var/log/dashboard-mcp
chown -R salesops:salesops /var/log/dashboard-mcp

# Verify installations
log "Verifying installations..."
echo "Node.js: $(node --version)"
echo "npm: $(npm --version)"
echo "Yarn: $(yarn --version)"
echo "TypeScript: $(tsc --version)"
echo "tsx: $(tsx --version 2>/dev/null || echo 'tsx installed')"
echo "PM2: $(pm2 --version)"

# Test TypeScript compilation
log "Testing TypeScript compilation..."
cat > /tmp/test.ts << 'EOF'
interface TestInterface {
  message: string;
}

const test: TestInterface = {
  message: "TypeScript compilation test successful"
};

console.log(test.message);
EOF

if tsc /tmp/test.ts --outDir /tmp && node /tmp/test.js; then
    success "TypeScript compilation test passed"
else
    error "TypeScript compilation test failed"
    exit 1
fi

# Clean up test files
rm -f /tmp/test.ts /tmp/test.js

# Configure system limits for Node.js
log "Configuring system limits..."
cat >> /etc/security/limits.conf << 'EOF'
# Node.js limits for MCP backend
salesops soft nofile 65536
salesops hard nofile 65536
salesops soft nproc 32768
salesops hard nproc 32768
EOF

# Set up logrotate for Node.js logs
log "Setting up log rotation..."
cat > /etc/logrotate.d/nodejs-mcp << 'EOF'
/var/log/dashboard-mcp/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0644 salesops salesops
    postrotate
        /bin/systemctl reload dashboard-mcp || true
    endscript
}
EOF

# Install and configure Node.js health monitoring
log "Setting up Node.js health monitoring..."
cat > /usr/local/bin/nodejs-health-check << 'EOF'
#!/bin/bash
# Node.js health check script

NODE_PROCESS=$(pgrep -f "node.*server.js" | head -1)

if [[ -n "$NODE_PROCESS" ]]; then
    # Check memory usage
    MEM_USAGE=$(ps -p $NODE_PROCESS -o %mem --no-headers | tr -d ' ')
    MEM_USAGE_INT=${MEM_USAGE%.*}

    # Check if memory usage is above 80%
    if [[ $MEM_USAGE_INT -gt 80 ]]; then
        echo "WARNING: High memory usage: ${MEM_USAGE}%"
        logger "Node.js MCP server high memory usage: ${MEM_USAGE}%"
    fi

    # Check if process is responding
    if curl -f http://localhost:3000/health >/dev/null 2>&1; then
        echo "OK: Node.js MCP server is healthy"
        exit 0
    else
        echo "ERROR: Node.js MCP server health check failed"
        logger "Node.js MCP server health check failed"
        exit 1
    fi
else
    echo "ERROR: Node.js MCP server process not found"
    logger "Node.js MCP server process not found"
    exit 1
fi
EOF

chmod +x /usr/local/bin/nodejs-health-check

# Set up cron job for health monitoring (every 5 minutes)
cat > /etc/cron.d/nodejs-mcp-health << 'EOF'
# Node.js MCP health monitoring
*/5 * * * * root /usr/local/bin/nodejs-health-check >/dev/null 2>&1
EOF

# Create npm start script for easier service management
log "Creating service management scripts..."
cat > /usr/local/bin/mcp-service << 'EOF'
#!/bin/bash
# MCP service management script

MCP_DIR="/opt/salesops/dashboard-v2-mcp"
SERVICE_USER="salesops"

case "$1" in
    start)
        echo "Starting MCP service..."
        cd $MCP_DIR
        sudo -u $SERVICE_USER npm start
        ;;
    stop)
        echo "Stopping MCP service..."
        pkill -f "node.*server.js" || true
        ;;
    restart)
        echo "Restarting MCP service..."
        $0 stop
        sleep 2
        $0 start
        ;;
    status)
        if pgrep -f "node.*server.js" >/dev/null; then
            echo "MCP service is running"
            /usr/local/bin/nodejs-health-check
        else
            echo "MCP service is not running"
        fi
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|status}"
        exit 1
        ;;
esac
EOF

chmod +x /usr/local/bin/mcp-service

success "Node.js MCP installation completed successfully!"

log "Installation Summary:"
echo "  - Node.js: $(node --version)"
echo "  - npm: $(npm --version)"
echo "  - TypeScript: $(tsc --version)"
echo "  - PM2: $(pm2 --version)"
echo "  - Global packages: tsx, ts-node, pm2, nodemon, eslint, prettier"
echo "  - Health monitoring: /usr/local/bin/nodejs-health-check"
echo "  - Service management: /usr/local/bin/mcp-service"
echo "  - Log rotation configured"
echo "  - System limits configured"

log "Next steps:"
echo "  1. Deploy MCP backend code to /opt/salesops/dashboard-v2-mcp"
echo "  2. Install project dependencies: npm install --production"
echo "  3. Build TypeScript: npm run build"
echo "  4. Start service: systemctl start dashboard-mcp"