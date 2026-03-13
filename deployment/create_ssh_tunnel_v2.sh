#!/bin/bash
# SSH Tunnel Creator for Dashboard V2 (MCP Backend)
# Task 6: Create SSH Tunnel Automation for V2
# Adapted for MCP architecture on port 3000

set -euo pipefail

# Configuration
VPS_IP="187.77.237.110"  # Use existing VPS for V2 deployment
MCP_PORT="3000"
TUNNEL_LOG="/tmp/ssh_tunnel_v2.log"
HEALTH_ENDPOINT="/health"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${BLUE}[V2-TUNNEL]${NC} $1"
}

success() {
    echo -e "${GREEN}✅${NC} $1"
}

warning() {
    echo -e "${YELLOW}⚠️${NC} $1"
}

error() {
    echo -e "${RED}❌${NC} $1"
}

# Function to check VPS connection
check_vps_connection() {
    log "Verificando conectividade com VPS ${VPS_IP}..."
    if ! ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no root@${VPS_IP} "echo 'VPS connected'" >/dev/null 2>&1; then
        error "Não foi possível conectar ao VPS ${VPS_IP}"
        error "Verifique se a chave SSH está configurada e o VPS está acessível"
        exit 1
    fi
    success "Conexão VPS confirmada"
}

# Function to check MCP server health
check_mcp_health() {
    log "Verificando status do MCP Server na porta ${MCP_PORT}..."

    # Check if port is listening on VPS
    if ! ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no root@${VPS_IP} "netstat -tlnp | grep :${MCP_PORT}" >/dev/null 2>&1; then
        error "MCP Server não está rodando na porta ${MCP_PORT} no VPS"
        error "Execute o deployment do MCP primeiro:"
        error "  cd /home/luiz/deployment && ./build_and_deploy_mcp.sh"
        exit 1
    fi

    # Try to access health endpoint
    local health_check
    if health_check=$(ssh root@${VPS_IP} "curl -s -m 5 http://localhost:${MCP_PORT}${HEALTH_ENDPOINT}" 2>/dev/null); then
        success "MCP Server respondendo no health check"
        log "Health response: ${health_check}"
    else
        warning "MCP Server na porta ${MCP_PORT} mas health endpoint não responde"
        warning "Continuando com criação do túnel..."
    fi
}

# Function to kill existing V2 tunnels
kill_existing_tunnels() {
    log "Encerrando túneis SSH V2 existentes..."
    pkill -f "ssh.*serveo.*${VPS_IP}:${MCP_PORT}" 2>/dev/null || true
    sleep 2
    success "Túneis existentes encerrados"
}

# Function to create SSH tunnel
create_tunnel() {
    log "Criando túnel SSH para Dashboard V2 (MCP)..."
    log "Mapeamento: Público → ${VPS_IP}:${MCP_PORT}"

    # Clear previous log
    > ${TUNNEL_LOG}

    # Create SSH tunnel with output capture
    ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=60 \
        -R 80:${VPS_IP}:${MCP_PORT} serveo.net 2>&1 | tee ${TUNNEL_LOG} &

    local ssh_pid=$!
    log "SSH tunnel processo: ${ssh_pid}"

    # Wait for tunnel to establish
    log "Aguardando estabelecimento do túnel..."
    local attempts=0
    local max_attempts=20
    local tunnel_url=""

    while [ $attempts -lt $max_attempts ] && [ -z "$tunnel_url" ]; do
        sleep 3
        tunnel_url=$(grep -oE "https://[a-zA-Z0-9.-]+\.serveousercontent\.com" ${TUNNEL_LOG} 2>/dev/null | tail -1 || true)
        attempts=$((attempts + 1))

        if [ $attempts -eq 5 ]; then
            log "Aguardando resposta do Serveo.net..."
        fi
    done

    if [ -n "$tunnel_url" ]; then
        success "Túnel SSH V2 criado com sucesso!"
        echo
        echo "🌐 Dashboard V2 (MCP Backend)"
        echo "├─ URL Pública: ${tunnel_url}"
        echo "├─ Backend: MCP Server (${VPS_IP}:${MCP_PORT})"
        echo "└─ Arquitetura: React + MCP + Claude Agent SDK"
        echo

        # Test public connectivity
        log "Testando conectividade pública..."
        sleep 5

        if curl -s -m 15 "${tunnel_url}${HEALTH_ENDPOINT}" >/dev/null 2>&1; then
            success "Conectividade pública V2 confirmada"
            echo
            echo "📊 Endpoints V2 disponíveis:"
            echo "   • ${tunnel_url}${HEALTH_ENDPOINT}"
            echo "   • ${tunnel_url}/"
            echo "   • ${tunnel_url}/api/dashboard"
            echo "   • ${tunnel_url}/api/predictions"
        else
            warning "Túnel criado mas conectividade ainda não disponível"
            warning "Aguarde alguns segundos e teste novamente"
        fi

        # Save URL for comparison script
        echo "${tunnel_url}" > /tmp/v2_tunnel_url.txt

        return 0
    else
        error "Não foi possível extrair URL do túnel V2"
        echo "📋 Log do SSH:"
        cat ${TUNNEL_LOG}
        return 1
    fi
}

# Function to show monitoring info
show_monitoring_info() {
    echo
    echo "⚙️  Monitoramento Dashboard V2:"
    echo "├─ Log do túnel: tail -f ${TUNNEL_LOG}"
    echo "├─ Parar túnel: pkill -f 'ssh.*serveo.*${VPS_IP}:${MCP_PORT}'"
    echo "├─ Status MCP: ssh root@${VPS_IP} 'pm2 status dashboard-mcp'"
    echo "└─ Logs MCP: ssh root@${VPS_IP} 'pm2 logs dashboard-mcp'"
    echo
    echo "🔄 Para comparar V1 vs V2:"
    echo "   cd /home/luiz/deployment && ./compare_urls.sh"
}

# Main execution
main() {
    echo "🚀 Dashboard V2 - SSH Tunnel Automation"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo

    # Check prerequisites
    check_vps_connection
    check_mcp_health

    # Create tunnel
    kill_existing_tunnels

    if create_tunnel; then
        show_monitoring_info
        success "Dashboard V2 SSH tunnel configurado com sucesso!"
    else
        error "Falha na criação do túnel V2"
        exit 1
    fi
}

# Execute if run directly
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi