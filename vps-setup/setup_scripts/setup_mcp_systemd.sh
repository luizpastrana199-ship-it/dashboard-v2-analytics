#!/bin/bash
# setup_mcp_systemd.sh - MCP server systemd service configuration
# Creates and configures systemd service for Dashboard V2 MCP backend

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
SERVICE_NAME="dashboard-mcp"
SERVICE_USER="salesops"
SERVICE_GROUP="salesops"
MCP_DIR="/opt/salesops/dashboard-v2-mcp"
MCP_PORT="3000"
LOG_DIR="/var/log/dashboard-mcp"

log "Setting up systemd service for MCP backend..."

# Create service user if it doesn't exist
if ! id -u ${SERVICE_USER} >/dev/null 2>&1; then
    log "Creating service user: ${SERVICE_USER}"
    useradd -r -s /bin/bash -d ${MCP_DIR%/*} -c "Dashboard V2 MCP Service" ${SERVICE_USER}
    success "Service user created"
else
    log "Service user ${SERVICE_USER} already exists"
fi

# Create log directory
log "Creating log directory..."
mkdir -p ${LOG_DIR}
chown ${SERVICE_USER}:${SERVICE_GROUP} ${LOG_DIR}
chmod 755 ${LOG_DIR}

# Create MCP directory structure
log "Setting up MCP directory structure..."
mkdir -p ${MCP_DIR}
mkdir -p ${MCP_DIR}/logs
mkdir -p ${MCP_DIR}/data
mkdir -p ${MCP_DIR}/tmp

# Set ownership
chown -R ${SERVICE_USER}:${SERVICE_GROUP} ${MCP_DIR%/*}
chmod -R 755 ${MCP_DIR%/*}

# Create systemd service file
log "Creating systemd service file..."
cat > /etc/systemd/system/${SERVICE_NAME}.service << EOF
[Unit]
Description=Dashboard V2 MCP Backend with Claude Agent SDK
Documentation=https://github.com/dashboard-v2/mcp-backend
After=network.target network-online.target
Wants=network-online.target
After=ollama.service
Wants=ollama.service

[Service]
Type=simple
User=${SERVICE_USER}
Group=${SERVICE_GROUP}
WorkingDirectory=${MCP_DIR}

# Environment configuration
Environment=NODE_ENV=production
Environment=PORT=${MCP_PORT}
Environment=HOST=0.0.0.0
EnvironmentFile=-${MCP_DIR}/.env
EnvironmentFile=-${MCP_DIR}/.env.production

# Main service configuration
ExecStart=/usr/bin/node dist/server.js
ExecReload=/bin/kill -HUP \$MAINPID
ExecStop=/bin/kill -TERM \$MAINPID

# Restart configuration
Restart=always
RestartSec=10
StartLimitInterval=60
StartLimitBurst=3

# Process management
KillMode=mixed
KillSignal=SIGTERM
TimeoutStartSec=60
TimeoutStopSec=30

# Logging
StandardOutput=journal
StandardError=journal
SyslogIdentifier=${SERVICE_NAME}

# Security settings
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=${MCP_DIR} ${LOG_DIR} /tmp

# Network security
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictRealtime=true
RestrictNamespaces=true

# System call filtering
SystemCallArchitectures=native
SystemCallFilter=@system-service
SystemCallFilter=~@debug @mount @cpu-emulation @obsolete

# Resource limits
LimitNOFILE=65536
LimitNPROC=32768
MemoryLimit=1G
TasksMax=4096

# Additional security
CapabilityBoundingSet=
AmbientCapabilities=
DeviceAllow=/dev/null rw
DeviceAllow=/dev/zero rw
DeviceAllow=/dev/full rw
DeviceAllow=/dev/random r
DeviceAllow=/dev/urandom r
DevicePolicy=strict

[Install]
WantedBy=multi-user.target
EOF

# Create systemd environment file
log "Creating systemd environment file..."
cat > /etc/systemd/system/${SERVICE_NAME}.service.d/environment.conf << 'EOF'
[Service]
# Node.js specific environment variables
Environment=NODE_OPTIONS="--max-old-space-size=1024"
Environment=UV_THREADPOOL_SIZE=4

# MCP specific settings
Environment=MCP_SERVER_NAME="dashboard-v2-analytics"
Environment=MCP_LOG_LEVEL="info"

# Performance tuning
Environment=NODE_NO_WARNINGS=1
Environment=NPM_CONFIG_LOGLEVEL=warn
EOF

# Create the environment directory if it doesn't exist
mkdir -p /etc/systemd/system/${SERVICE_NAME}.service.d/

# Create health check script
log "Creating health check script..."
cat > /usr/local/bin/${SERVICE_NAME}-health << 'EOF'
#!/bin/bash
# Health check script for Dashboard MCP service

set -e

SERVICE_NAME="dashboard-mcp"
PORT="3000"
MAX_RETRIES=3
RETRY_DELAY=2

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() {
    echo -e "[$(date +'%Y-%m-%d %H:%M:%S')] $1"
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

# Check if service is active
check_service_status() {
    if systemctl is-active --quiet ${SERVICE_NAME}; then
        return 0
    else
        return 1
    fi
}

# Check if port is listening
check_port_listening() {
    if netstat -tlnp | grep -q ":${PORT}"; then
        return 0
    else
        return 1
    fi
}

# Check HTTP health endpoint
check_http_health() {
    local retry=0
    while [[ $retry -lt $MAX_RETRIES ]]; do
        if curl -f -s -m 5 http://localhost:${PORT}/health >/dev/null 2>&1; then
            return 0
        fi
        retry=$((retry + 1))
        sleep $RETRY_DELAY
    done
    return 1
}

# Main health check
main() {
    local exit_code=0

    log "Starting health check for ${SERVICE_NAME}..."

    # Check systemd service status
    if check_service_status; then
        success "Service is active"
    else
        error "Service is not active"
        exit_code=1
    fi

    # Check port
    if check_port_listening; then
        success "Port ${PORT} is listening"
    else
        error "Port ${PORT} is not listening"
        exit_code=1
    fi

    # Check HTTP endpoint
    if check_http_health; then
        success "HTTP health check passed"
    else
        error "HTTP health check failed"
        exit_code=1
    fi

    # Show recent logs if health check failed
    if [[ $exit_code -ne 0 ]]; then
        warning "Health check failed, showing recent logs:"
        journalctl -u ${SERVICE_NAME} --no-pager -n 10
    fi

    exit $exit_code
}

main "$@"
EOF

chmod +x /usr/local/bin/${SERVICE_NAME}-health

# Create service management script
log "Creating service management script..."
cat > /usr/local/bin/mcp-manage << 'EOF'
#!/bin/bash
# MCP service management script with enhanced features

SERVICE_NAME="dashboard-mcp"
MCP_DIR="/opt/salesops/dashboard-v2-mcp"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

show_usage() {
    echo "Usage: $0 {start|stop|restart|status|logs|health|deploy|rollback}"
    echo ""
    echo "Commands:"
    echo "  start     - Start the MCP service"
    echo "  stop      - Stop the MCP service"
    echo "  restart   - Restart the MCP service"
    echo "  status    - Show detailed service status"
    echo "  logs      - Show recent logs (tail -f)"
    echo "  health    - Run health checks"
    echo "  deploy    - Deploy new version (with backup)"
    echo "  rollback  - Rollback to previous version"
}

start_service() {
    log "Starting ${SERVICE_NAME} service..."
    systemctl start ${SERVICE_NAME}
    sleep 3

    if systemctl is-active --quiet ${SERVICE_NAME}; then
        success "Service started successfully"
        /usr/local/bin/${SERVICE_NAME}-health
    else
        error "Failed to start service"
        journalctl -u ${SERVICE_NAME} --no-pager -n 10
        exit 1
    fi
}

stop_service() {
    log "Stopping ${SERVICE_NAME} service..."
    systemctl stop ${SERVICE_NAME}

    if ! systemctl is-active --quiet ${SERVICE_NAME}; then
        success "Service stopped successfully"
    else
        error "Failed to stop service"
        exit 1
    fi
}

restart_service() {
    log "Restarting ${SERVICE_NAME} service..."
    systemctl restart ${SERVICE_NAME}
    sleep 3

    if systemctl is-active --quiet ${SERVICE_NAME}; then
        success "Service restarted successfully"
        /usr/local/bin/${SERVICE_NAME}-health
    else
        error "Failed to restart service"
        journalctl -u ${SERVICE_NAME} --no-pager -n 10
        exit 1
    fi
}

show_status() {
    echo "=== Service Status ==="
    systemctl --no-pager status ${SERVICE_NAME}

    echo ""
    echo "=== Port Status ==="
    netstat -tlnp | grep -E ":3000|:11434" || echo "No services listening on expected ports"

    echo ""
    echo "=== Resource Usage ==="
    if pgrep -f "node.*server.js" >/dev/null; then
        ps aux | grep -E "(node.*server|ollama)" | grep -v grep
    else
        echo "No Node.js processes found"
    fi

    echo ""
    echo "=== Recent Logs (last 5 lines) ==="
    journalctl -u ${SERVICE_NAME} --no-pager -n 5
}

show_logs() {
    log "Showing live logs for ${SERVICE_NAME}..."
    journalctl -u ${SERVICE_NAME} -f
}

run_health_check() {
    /usr/local/bin/${SERVICE_NAME}-health
}

deploy_version() {
    log "Deploying new version..."

    # Create backup
    if [[ -d ${MCP_DIR} ]]; then
        backup_dir="${MCP_DIR}-backup-$(date +%Y%m%d-%H%M%S)"
        cp -r ${MCP_DIR} ${backup_dir}
        log "Backup created: ${backup_dir}"
    fi

    # Stop service
    systemctl stop ${SERVICE_NAME}

    # Note: Actual deployment logic would go here
    # This is just a placeholder
    warning "Deployment logic not implemented in this script"
    warning "Use the main deployment script: build_and_deploy_mcp.sh"

    # Start service
    systemctl start ${SERVICE_NAME}
}

rollback_version() {
    log "Rolling back to previous version..."

    # Find latest backup
    latest_backup=$(ls -1d ${MCP_DIR}-backup-* 2>/dev/null | tail -1)

    if [[ -n "$latest_backup" ]]; then
        systemctl stop ${SERVICE_NAME}

        # Create backup of current version
        mv ${MCP_DIR} ${MCP_DIR}-rollback-$(date +%Y%m%d-%H%M%S)

        # Restore backup
        mv ${latest_backup} ${MCP_DIR}

        systemctl start ${SERVICE_NAME}
        success "Rollback completed"
    else
        error "No backup found for rollback"
        exit 1
    fi
}

# Main command handler
case "${1:-}" in
    start)
        start_service
        ;;
    stop)
        stop_service
        ;;
    restart)
        restart_service
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs
        ;;
    health)
        run_health_check
        ;;
    deploy)
        deploy_version
        ;;
    rollback)
        rollback_version
        ;;
    *)
        show_usage
        exit 1
        ;;
esac
EOF

chmod +x /usr/local/bin/mcp-manage

# Create log rotation configuration
log "Setting up log rotation..."
cat > /etc/logrotate.d/dashboard-mcp << 'EOF'
/var/log/dashboard-mcp/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0644 salesops salesops
    postrotate
        systemctl reload dashboard-mcp 2>/dev/null || true
    endscript
}

# Systemd journal logs for the service
/var/log/journal/*/*.journal {
    weekly
    rotate 4
    compress
    delaycompress
    missingok
    notifempty
}
EOF

# Set up monitoring with systemd timers
log "Setting up monitoring timer..."
cat > /etc/systemd/system/${SERVICE_NAME}-monitor.service << 'EOF'
[Unit]
Description=Dashboard MCP Health Monitor
After=dashboard-mcp.service

[Service]
Type=oneshot
ExecStart=/usr/local/bin/dashboard-mcp-health
User=root
StandardOutput=journal
StandardError=journal
EOF

cat > /etc/systemd/system/${SERVICE_NAME}-monitor.timer << 'EOF'
[Unit]
Description=Run Dashboard MCP health check every 5 minutes
Requires=dashboard-mcp-monitor.service

[Timer]
OnCalendar=*:0/5
Persistent=true

[Install]
WantedBy=timers.target
EOF

# Create backup script
log "Creating backup script..."
cat > /usr/local/bin/mcp-backup << 'EOF'
#!/bin/bash
# Automated backup script for MCP service

SERVICE_NAME="dashboard-mcp"
MCP_DIR="/opt/salesops/dashboard-v2-mcp"
BACKUP_DIR="/opt/backups/dashboard-mcp"
RETENTION_DAYS=7

# Create backup directory
mkdir -p ${BACKUP_DIR}

# Create backup
backup_name="mcp-backup-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czf ${BACKUP_DIR}/${backup_name} -C ${MCP_DIR%/*} $(basename ${MCP_DIR})

# Clean old backups
find ${BACKUP_DIR} -name "mcp-backup-*.tar.gz" -mtime +${RETENTION_DAYS} -delete

echo "Backup created: ${BACKUP_DIR}/${backup_name}"
EOF

chmod +x /usr/local/bin/mcp-backup

# Reload systemd and enable service
log "Reloading systemd and enabling service..."
systemctl daemon-reload
systemctl enable ${SERVICE_NAME}
systemctl enable ${SERVICE_NAME}-monitor.timer

# Create final status check
log "Verifying systemd configuration..."
if systemctl is-enabled --quiet ${SERVICE_NAME}; then
    success "Service enabled successfully"
else
    error "Failed to enable service"
    exit 1
fi

success "MCP systemd service setup completed successfully!"

log "Service Configuration Summary:"
echo "  - Service Name: ${SERVICE_NAME}"
echo "  - Service User: ${SERVICE_USER}"
echo "  - Working Directory: ${MCP_DIR}"
echo "  - Port: ${MCP_PORT}"
echo "  - Log Directory: ${LOG_DIR}"

log "Management Commands:"
echo "  - Start: systemctl start ${SERVICE_NAME}"
echo "  - Stop: systemctl stop ${SERVICE_NAME}"
echo "  - Restart: systemctl restart ${SERVICE_NAME}"
echo "  - Status: systemctl status ${SERVICE_NAME}"
echo "  - Logs: journalctl -u ${SERVICE_NAME} -f"
echo "  - Health: /usr/local/bin/${SERVICE_NAME}-health"
echo "  - Manage: /usr/local/bin/mcp-manage {start|stop|restart|status|logs|health}"

log "Monitoring:"
echo "  - Health checks run every 5 minutes"
echo "  - Logs rotated daily, kept for 7 days"
echo "  - Automated backups available via /usr/local/bin/mcp-backup"

warning "Remember to:"
echo "  1. Deploy MCP code to ${MCP_DIR}"
echo "  2. Configure environment variables in ${MCP_DIR}/.env.production"
echo "  3. Start the service: systemctl start ${SERVICE_NAME}"