#!/bin/bash
# install_everything_mcp.sh - Master VPS setup script for MCP backend
# Enhanced version specifically for Dashboard V2 MCP deployment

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

echo "🚀 Starting complete VPS setup for Dashboard V2 MCP Backend..."

# Update system first
log "Updating system packages..."
apt update && apt upgrade -y

# Install essential system packages
log "Installing essential system packages..."
apt install -y \
    curl \
    wget \
    git \
    nginx \
    postgresql \
    postgresql-contrib \
    python3-pip \
    build-essential \
    software-properties-common \
    apt-transport-https \
    ca-certificates \
    gnupg \
    lsb-release \
    htop \
    nano \
    vim \
    unzip \
    zip \
    rsync \
    netstat-nat \
    net-tools \
    systemd \
    systemctl \
    cron

success "Essential packages installed"

# Install Python and dependencies
log "Setting up Python environment..."
if [[ -f "install_python.sh" ]]; then
    bash install_python.sh
else
    warning "install_python.sh not found, running basic Python setup..."
    apt install -y python3 python3-pip python3-venv
    pip3 install --upgrade pip
fi

# Install Node.js with MCP-specific configuration
log "Setting up Node.js for MCP..."
if [[ -f "install_nodejs_mcp.sh" ]]; then
    bash install_nodejs_mcp.sh
else
    error "install_nodejs_mcp.sh not found - this is required for MCP deployment"
    exit 1
fi

# Install Ollama for AI capabilities
log "Setting up Ollama..."
if [[ -f "install_ollama.sh" ]]; then
    bash install_ollama.sh
else
    warning "install_ollama.sh not found, installing Ollama manually..."
    curl -fsSL https://ollama.ai/install.sh | sh

    # Start Ollama service
    systemctl enable ollama
    systemctl start ollama

    # Install qwen2.5:3b model
    sleep 10
    ollama pull qwen2.5:3b
fi

# Setup MCP systemd service
log "Setting up MCP systemd service..."
if [[ -f "setup_mcp_systemd.sh" ]]; then
    bash setup_mcp_systemd.sh
else
    error "setup_mcp_systemd.sh not found - this is required for MCP deployment"
    exit 1
fi

# Configure Nginx for MCP backend
log "Configuring Nginx for MCP backend..."
cat > /etc/nginx/sites-available/dashboard-mcp << 'EOF'
server {
    listen 80;
    server_name _;

    # Main MCP backend proxy
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Timeout settings for MCP protocol
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://localhost:3000/health;
        access_log off;
    }

    # Static files (if any)
    location /static/ {
        alias /opt/salesops/dashboard-v2-mcp/static/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Hide nginx version
    server_tokens off;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/javascript
        application/xml+rss
        application/json;
}
EOF

# Enable the site
ln -sf /etc/nginx/sites-available/dashboard-mcp /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test nginx configuration
nginx -t

# Restart nginx
systemctl restart nginx
systemctl enable nginx

# Configure firewall (if ufw is available)
log "Configuring firewall..."
if command -v ufw >/dev/null; then
    ufw --force reset
    ufw allow ssh
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 3000/tcp  # MCP backend
    ufw allow 11434/tcp # Ollama
    ufw --force enable
    success "Firewall configured"
else
    warning "UFW not available, skipping firewall configuration"
fi

# Setup monitoring and health checks
log "Setting up monitoring..."

# Install htop and other monitoring tools
apt install -y htop iotop iftop

# Create system monitoring script
cat > /usr/local/bin/system-monitor << 'EOF'
#!/bin/bash
# System monitoring script

echo "=== System Status Report ==="
echo "Date: $(date)"
echo ""

echo "=== System Load ==="
uptime

echo ""
echo "=== Memory Usage ==="
free -h

echo ""
echo "=== Disk Usage ==="
df -h

echo ""
echo "=== Services Status ==="
systemctl is-active dashboard-mcp && echo "✅ MCP: Running" || echo "❌ MCP: Stopped"
systemctl is-active ollama && echo "✅ Ollama: Running" || echo "❌ Ollama: Stopped"
systemctl is-active nginx && echo "✅ Nginx: Running" || echo "❌ Nginx: Stopped"

echo ""
echo "=== Network Ports ==="
netstat -tlnp | grep -E ":80|:443|:3000|:11434"

echo ""
echo "=== Top Processes ==="
ps aux --sort=-%cpu | head -10

EOF

chmod +x /usr/local/bin/system-monitor

# Setup automated updates
log "Setting up automated security updates..."
apt install -y unattended-upgrades

cat > /etc/apt/apt.conf.d/50unattended-upgrades << 'EOF'
Unattended-Upgrade::Allowed-Origins {
    "${distro_id}:${distro_codename}-security";
};

Unattended-Upgrade::Package-Blacklist {
    "nodejs";
    "npm";
    "ollama";
};

Unattended-Upgrade::Automatic-Reboot "false";
Unattended-Upgrade::Mail "";
Unattended-Upgrade::MailOnlyOnError "true";
EOF

# Enable unattended upgrades
echo 'APT::Periodic::Update-Package-Lists "1";' > /etc/apt/apt.conf.d/20auto-upgrades
echo 'APT::Periodic::Unattended-Upgrade "1";' >> /etc/apt/apt.conf.d/20auto-upgrades

# Create post-installation summary
log "Creating post-installation summary..."

cat > /root/dashboard-mcp-installation-summary.txt << EOF
Dashboard V2 MCP Backend Installation Summary
============================================

Date: $(date)
Server: $(hostname -f)
OS: $(lsb_release -d | cut -f2)

Installed Components:
- Node.js: $(node --version)
- npm: $(npm --version)
- TypeScript: $(tsc --version)
- Python: $(python3 --version)
- Nginx: $(nginx -v 2>&1 | grep version)
- PostgreSQL: $(psql --version)
- Git: $(git --version)

Services Configuration:
- MCP Service: dashboard-mcp (Port 3000)
- Ollama Service: ollama (Port 11434)
- Nginx Proxy: Port 80 -> MCP Backend
- PostgreSQL: Available for data storage

Key Directories:
- MCP Backend: /opt/salesops/dashboard-v2-mcp
- Logs: /var/log/dashboard-mcp
- Nginx Config: /etc/nginx/sites-available/dashboard-mcp

Management Commands:
- Service: systemctl {start|stop|restart|status} dashboard-mcp
- Health: /usr/local/bin/dashboard-mcp-health
- Management: /usr/local/bin/mcp-manage
- System Monitor: /usr/local/bin/system-monitor

Next Steps:
1. Deploy MCP backend code to /opt/salesops/dashboard-v2-mcp
2. Configure environment variables (.env.production)
3. Start the MCP service
4. Test health endpoints
5. Configure SSH tunnels for external access

Security:
- Firewall configured (UFW)
- Automated security updates enabled
- Service running with restricted permissions
- Nginx security headers configured

For support and troubleshooting, check:
- Service logs: journalctl -u dashboard-mcp -f
- Nginx logs: tail -f /var/log/nginx/error.log
- System status: /usr/local/bin/system-monitor
EOF

# Show final status
log "Installation completed! Showing system status..."
echo ""
success "✅ Dashboard V2 MCP Backend VPS setup completed successfully!"
echo ""

log "System Status:"
systemctl is-active nginx && echo "  ✅ Nginx: Running" || echo "  ❌ Nginx: Failed"
systemctl is-active ollama && echo "  ✅ Ollama: Running" || echo "  ❌ Ollama: Failed"
systemctl is-enabled dashboard-mcp && echo "  ✅ MCP Service: Enabled" || echo "  ⚠️  MCP Service: Not enabled"

echo ""
log "Key Information:"
echo "  📁 MCP Directory: /opt/salesops/dashboard-v2-mcp"
echo "  🔌 MCP Port: 3000"
echo "  🤖 Ollama Port: 11434"
echo "  🌐 Nginx Port: 80"
echo "  📊 System Monitor: /usr/local/bin/system-monitor"
echo "  📋 Installation Summary: /root/dashboard-mcp-installation-summary.txt"

echo ""
log "Next Steps:"
echo "  1. Deploy MCP backend: Use build_and_deploy_mcp.sh"
echo "  2. Configure environment: Set up .env.production"
echo "  3. Start service: systemctl start dashboard-mcp"
echo "  4. Test deployment: curl http://localhost:3000/health"
echo "  5. Configure tunnels: Set up external access"

warning "⚠️  Remember to secure your VPS:"
echo "  - Change default passwords"
echo "  - Configure SSH key authentication"
echo "  - Review firewall rules"
echo "  - Set up SSL/TLS certificates for production"

echo ""
log "🎉 VPS is ready for MCP backend deployment!"