# MCP Deployment Automation System
## Dashboard V2 - Complete VPS Deployment for MCP Backend

This deployment system provides complete automation for deploying the Dashboard V2 MCP backend with Claude Agent SDK to any VPS with zero manual intervention.

## 🎯 Overview

The MCP Deployment Automation system consists of:

- **Complete VPS Provisioning**: Automated server setup with all dependencies
- **MCP Backend Deployment**: TypeScript compilation and service deployment
- **Service Management**: Systemd services with health monitoring
- **Production Configuration**: Optimized settings for Claude Agent SDK + Ollama

## 📁 File Structure

```
/home/luiz/deployment/
├── build_and_deploy_mcp.sh        # Complete MCP deployment automation
├── sync_mcp_code.sh               # Incremental code sync for development
├── restart_mcp_services.sh        # Service management and monitoring
├── .env.mcp.production           # Production environment template
├── provision_vps_mcp.sh          # Enhanced VPS provisioning for MCP
└── README_MCP_DEPLOYMENT.md      # This documentation

/home/luiz/vps-setup/setup_scripts/
├── install_nodejs_mcp.sh         # Node.js + TypeScript + MCP tools
├── setup_mcp_systemd.sh          # Systemd service configuration
└── install_everything_mcp.sh     # Master VPS installation script
```

## 🚀 Quick Start

### 1. Configure VPS Connection

Update the VPS configuration:

```bash
# Edit the VPS configuration
nano /home/luiz/vps-setup/config.env

# Set your VPS IP address
VPS_IP="YOUR_VPS_IP_HERE"
```

### 2. Full Deployment (Recommended)

Deploy everything from scratch:

```bash
# Complete VPS provisioning + MCP deployment
cd /home/luiz/deployment
./provision_vps_mcp.sh full
```

### 3. Deploy MCP Backend Only

If VPS is already provisioned:

```bash
# Deploy MCP backend to existing VPS
./build_and_deploy_mcp.sh
```

### 4. Verify Deployment

```bash
# Check deployment status
./restart_mcp_services.sh status

# Run health checks
./restart_mcp_services.sh health
```

## 📋 Deployment Scripts

### `provision_vps_mcp.sh` - Complete VPS Setup

Enhanced VPS provisioning with MCP-specific configuration:

```bash
# Full deployment (provisioning + MCP)
./provision_vps_mcp.sh full

# Only provision VPS infrastructure
./provision_vps_mcp.sh provision-only

# Only deploy MCP backend
./provision_vps_mcp.sh deploy-only

# Verify existing deployment
./provision_vps_mcp.sh verify
```

**What it does:**
- ✅ Provisions fresh VPS with all dependencies
- ✅ Installs Node.js 20 + TypeScript + build tools
- ✅ Configures Ollama with qwen2.5:3b model
- ✅ Sets up Nginx reverse proxy
- ✅ Configures systemd services
- ✅ Deploys MCP backend code
- ✅ Verifies full installation

### `build_and_deploy_mcp.sh` - MCP Backend Deployment

Complete MCP backend deployment automation:

```bash
./build_and_deploy_mcp.sh
```

**What it does:**
- ✅ Builds TypeScript to JavaScript locally
- ✅ Creates deployment package
- ✅ Uploads code to VPS
- ✅ Installs production dependencies
- ✅ Configures environment variables
- ✅ Sets up systemd service
- ✅ Starts MCP server
- ✅ Verifies health endpoints

**Output:**
- MCP server running on port 3000
- Health endpoint: `http://VPS_IP/health`
- Service management via systemd
- Integration with Ollama AI

### `sync_mcp_code.sh` - Development Sync

Incremental code synchronization for development iterations:

```bash
./sync_mcp_code.sh
```

**What it does:**
- ✅ Builds only if source changed
- ✅ Syncs files efficiently with rsync
- ✅ Updates production dependencies
- ✅ Restarts service automatically
- ✅ Verifies deployment

**Use case:** Development workflow for rapid iterations

### `restart_mcp_services.sh` - Service Management

Comprehensive service management and monitoring:

```bash
# Restart MCP service (default)
./restart_mcp_services.sh

# Available commands
./restart_mcp_services.sh start     # Start service
./restart_mcp_services.sh stop      # Stop service
./restart_mcp_services.sh status    # Show detailed status
./restart_mcp_services.sh health    # Run health checks
./restart_mcp_services.sh logs      # Show live logs
./restart_mcp_services.sh full      # Restart MCP + Ollama
```

**Features:**
- ✅ Service status monitoring
- ✅ Health endpoint testing
- ✅ Resource usage monitoring
- ✅ Log analysis
- ✅ Ollama integration checks

## 🔧 Configuration

### Environment Variables

The production environment is configured via `.env.mcp.production`:

```bash
# Core settings
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Claude Agent SDK
CLAUDE_API_KEY=${CLAUDE_API_KEY}
CLAUDE_MODEL=claude-3-sonnet-20240229

# Ollama integration
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:3b

# Data sources
PIPEDRIVE_API_TOKEN=${PIPEDRIVE_API_TOKEN}
PIPEDRIVE_COMPANY_DOMAIN=${PIPEDRIVE_COMPANY_DOMAIN}

# Performance settings
CACHE_TTL=300
REQUEST_TIMEOUT=10000
MAX_CONCURRENT_REQUESTS=10
```

### VPS Configuration

Configure your VPS connection in `/home/luiz/vps-setup/config.env`:

```bash
# VPS Connection Details
VPS_IP="YOUR_VPS_IP_HERE"
VPS_USER="root"
SSH_KEY_PATH="$HOME/.ssh/id_rsa"
PROJECT_NAME="dashboard-v2"

# Service Configuration
DASHBOARD_PORT="5050"  # Legacy FastAPI (not used in MCP)
PROXY_PORT="5051"      # Proxy cache port
REACT_PORT="3000"      # React frontend
OLLAMA_PORT="11434"    # Ollama AI service
```

## 🎛️ Service Management

### Systemd Service

The MCP backend runs as a systemd service:

```bash
# Service management
sudo systemctl start dashboard-mcp
sudo systemctl stop dashboard-mcp
sudo systemctl restart dashboard-mcp
sudo systemctl status dashboard-mcp

# View logs
sudo journalctl -u dashboard-mcp -f
sudo journalctl -u dashboard-mcp --since "1 hour ago"
```

### Service Configuration

Located at `/etc/systemd/system/dashboard-mcp.service`:

- **User**: salesops (dedicated service user)
- **Port**: 3000
- **Working Directory**: /opt/salesops/dashboard-v2-mcp
- **Restart Policy**: Always restart on failure
- **Security**: Restricted permissions and capabilities
- **Dependencies**: Starts after Ollama service

### Health Monitoring

Automated health checks run every 5 minutes:

```bash
# Manual health check
/usr/local/bin/dashboard-mcp-health

# Service management with health checks
/usr/local/bin/mcp-manage status
```

## 🏗️ Architecture

### Deployment Architecture

```
Local Development          VPS Deployment
┌─────────────────┐       ┌──────────────────┐
│ dashboard-v2-mcp│  -->  │ /opt/salesops/   │
│ ├── src/        │       │ dashboard-v2-mcp │
│ ├── dist/       │       │ ├── dist/        │
│ ├── package.json│       │ ├── package.json │
│ └── .env        │       │ └── .env.prod    │
└─────────────────┘       └──────────────────┘
                                    │
                           ┌──────────────────┐
                           │ Systemd Service  │
                           │ dashboard-mcp    │
                           │ Port: 3000       │
                           └──────────────────┘
                                    │
                           ┌──────────────────┐
                           │ Nginx Reverse    │
                           │ Proxy Port: 80   │
                           └──────────────────┘
                                    │
                           ┌──────────────────┐
                           │ External Access  │
                           │ http://VPS_IP    │
                           └──────────────────┘
```

### Service Integration

```
┌─────────────────┐  HTTP  ┌──────────────────┐
│ React Frontend  │ -----> │ MCP Backend      │
│ Port: 3001      │        │ Port: 3000       │
└─────────────────┘        └──────────────────┘
                                    │ API calls
                           ┌──────────────────┐
                           │ Ollama AI        │
                           │ Port: 11434      │
                           │ Model: qwen2.5:3b│
                           └──────────────────┘
                                    │
                           ┌──────────────────┐
                           │ Pipedrive API    │
                           │ External Service │
                           └──────────────────┘
```

## 🛠️ Troubleshooting

### Common Issues

1. **SSH Connection Failed**
   ```bash
   # Check VPS connectivity
   ping YOUR_VPS_IP
   ssh -v root@YOUR_VPS_IP

   # Verify SSH key
   ssh-add -l
   ```

2. **MCP Service Won't Start**
   ```bash
   # Check service logs
   sudo journalctl -u dashboard-mcp -n 50

   # Verify dependencies
   node --version
   npm --version

   # Check file permissions
   ls -la /opt/salesops/dashboard-v2-mcp/
   ```

3. **Health Check Failed**
   ```bash
   # Test port connectivity
   netstat -tlnp | grep :3000

   # Test health endpoint directly
   curl http://localhost:3000/health

   # Check Ollama integration
   curl http://localhost:11434/api/tags
   ```

4. **Build Failed**
   ```bash
   # Check TypeScript compilation
   cd /home/luiz/dashboard-v2-mcp
   npm run build

   # Verify dependencies
   npm install
   npm audit fix
   ```

### Log Locations

- **MCP Service**: `journalctl -u dashboard-mcp`
- **Nginx**: `/var/log/nginx/error.log`
- **Ollama**: `journalctl -u ollama`
- **System**: `/var/log/syslog`

### Recovery Procedures

1. **Service Recovery**
   ```bash
   # Full service restart
   ./restart_mcp_services.sh full

   # Redeploy if needed
   ./sync_mcp_code.sh
   ```

2. **Rollback Deployment**
   ```bash
   # Use backup (if available)
   ssh root@VPS_IP "
     cd /opt/salesops/
     mv dashboard-v2-mcp dashboard-v2-mcp-failed
     mv dashboard-v2-mcp-backup-* dashboard-v2-mcp
     systemctl restart dashboard-mcp
   "
   ```

## 🔒 Security

### Production Security

- **Service User**: Dedicated `salesops` user with restricted permissions
- **Systemd Security**: NoNewPrivileges, PrivateTmp, ProtectSystem
- **Firewall**: UFW configured with minimal required ports
- **Updates**: Automated security updates enabled
- **SSL/TLS**: Ready for certificate deployment (Task 6)

### Environment Variables

Secure handling of sensitive data:

- **API Keys**: Never committed to version control
- **Tokens**: Set during deployment from secure source
- **Secrets**: Use environment files with restricted permissions

## 🔄 Development Workflow

### Typical Development Cycle

1. **Develop Locally**
   ```bash
   cd /home/luiz/dashboard-v2-mcp
   npm run dev  # Development server
   ```

2. **Test Changes**
   ```bash
   npm run build  # Verify TypeScript compilation
   npm test       # Run tests
   ```

3. **Deploy to VPS**
   ```bash
   cd /home/luiz/deployment
   ./sync_mcp_code.sh  # Quick sync for development
   ```

4. **Verify Deployment**
   ```bash
   ./restart_mcp_services.sh health
   ```

### Full Redeployment

For major changes or fresh deployment:

```bash
# Complete redeployment
./build_and_deploy_mcp.sh

# Or full provisioning if VPS setup changed
./provision_vps_mcp.sh full
```

## 📊 Performance

### Optimized Configuration

- **Node.js**: Memory limit 1GB, optimized garbage collection
- **TypeScript**: Production build with minification
- **Caching**: Intelligent caching with TTL
- **Resources**: CPU/memory limits via systemd
- **Monitoring**: Health checks every 5 minutes

### Expected Performance

- **Startup Time**: < 10 seconds
- **Response Time**: < 100ms for health endpoint
- **Memory Usage**: < 512MB typical
- **CPU Usage**: < 20% typical load

## 🎯 Integration Points

### Task Dependencies

This deployment system integrates with:

- ✅ **Task 1**: VPS Provisioning Scripts (base infrastructure)
- ✅ **Task 2**: Remote VPS Installation Scripts (system setup)
- ✅ **Task 10**: MCP Backend Foundation (source code)
- ⏳ **Task 6**: SSH Tunnel Automation (external access)
- ⏳ **Task 12**: React Frontend Integration (frontend connection)

### API Integration

Ready for integration with:

- **Claude Agent SDK**: AI-powered analytics
- **Ollama**: Local AI model inference
- **Pipedrive API**: Data source integration
- **React Frontend**: API endpoints for dashboard

## 🚀 Next Steps

After successful deployment:

1. **Configure External Access** (Task 6)
   - Set up SSH tunnels for public access
   - Configure domain and SSL certificates

2. **Frontend Integration** (Task 12)
   - Connect React frontend to MCP backend
   - Set up API endpoints and data flow

3. **Monitoring & Alerts**
   - Set up advanced monitoring
   - Configure alert notifications

4. **Production Hardening**
   - SSL/TLS certificates
   - Advanced firewall rules
   - Backup strategies

---

## 📞 Support

For issues with this deployment system:

1. Check the troubleshooting section above
2. Review service logs for specific errors
3. Verify all prerequisites are met
4. Ensure VPS connectivity and permissions

The deployment system is designed for zero-touch automation while providing comprehensive monitoring and management capabilities for production use.