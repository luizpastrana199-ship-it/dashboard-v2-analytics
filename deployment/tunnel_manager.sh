#!/bin/bash
# Tunnel Manager - Control V1 and V2 SSH Tunnels
# Task 6: Create SSH Tunnel Automation for V2
# Manages both FastAPI (V1) and MCP (V2) tunnel systems

set -euo pipefail

# Configuration
V1_TUNNEL_SCRIPT="/home/luiz/create_ssh_tunnel_enhanced.sh"
V2_TUNNEL_SCRIPT="/home/luiz/deployment/create_ssh_tunnel_v2.sh"
COMPARE_SCRIPT="/home/luiz/deployment/compare_urls.sh"

V1_LOG="/tmp/ssh_tunnel.log"
V2_LOG="/tmp/ssh_tunnel_v2.log"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

log() {
    echo -e "${BLUE}[TUNNEL-MGR]${NC} $1"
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

section() {
    echo -e "${CYAN}$1${NC}"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
}

# Show usage information
show_usage() {
    echo "Dashboard Tunnel Manager - V1 (FastAPI) + V2 (MCP)"
    echo
    echo "Uso: $0 [COMANDO]"
    echo
    echo "Comandos:"
    echo "  start-v1     - Iniciar apenas túnel V1 (FastAPI)"
    echo "  start-v2     - Iniciar apenas túnel V2 (MCP)"
    echo "  start-both   - Iniciar ambos os túneis (padrão)"
    echo "  stop-v1      - Parar apenas túnel V1"
    echo "  stop-v2      - Parar apenas túnel V2"
    echo "  stop-all     - Parar todos os túneis"
    echo "  status       - Ver status dos túneis"
    echo "  compare      - Mostrar URLs para comparação"
    echo "  restart      - Reiniciar ambos os túneis"
    echo "  logs         - Monitorar logs dos túneis"
    echo
    echo "Exemplos:"
    echo "  $0                    # Iniciar ambos os túneis"
    echo "  $0 start-v2           # Apenas V2 para demonstração"
    echo "  $0 compare            # URLs lado a lado"
    echo "  $0 logs               # Monitorar atividade"
}

# Check if tunnel process is running
is_tunnel_running() {
    local version="$1"
    case "$version" in
        "v1")
            pgrep -f "ssh.*serveo.*localhost:5051" >/dev/null 2>&1
            ;;
        "v2")
            pgrep -f "ssh.*serveo.*187.77.237.110:3000" >/dev/null 2>&1
            ;;
        *)
            return 1
            ;;
    esac
}

# Get tunnel URL from log
get_tunnel_url() {
    local version="$1"
    local logfile

    case "$version" in
        "v1")
            logfile="$V1_LOG"
            ;;
        "v2")
            logfile="$V2_LOG"
            ;;
        *)
            echo "URL não disponível"
            return 1
            ;;
    esac

    if [[ -f "$logfile" ]]; then
        grep -oE "https://[a-zA-Z0-9.-]+\.serveousercontent\.com" "$logfile" 2>/dev/null | tail -1 || echo "URL não encontrada"
    else
        echo "Log não encontrado"
    fi
}

# Show tunnel status
show_status() {
    section "📊 Status dos Túneis"
    echo

    # V1 Status
    if is_tunnel_running "v1"; then
        local v1_url=$(get_tunnel_url "v1")
        success "V1 (FastAPI) - Ativo"
        echo "   URL: $v1_url"
        echo "   Backend: WSL2 Proxy (porta 5051)"
        echo "   Log: $V1_LOG"
    else
        warning "V1 (FastAPI) - Inativo"
    fi

    echo

    # V2 Status
    if is_tunnel_running "v2"; then
        local v2_url=$(get_tunnel_url "v2")
        success "V2 (MCP) - Ativo"
        echo "   URL: $v2_url"
        echo "   Backend: VPS MCP Server (porta 3000)"
        echo "   Log: $V2_LOG"
    else
        warning "V2 (MCP) - Inativo"
    fi

    echo

    # Summary
    local active_count=0
    is_tunnel_running "v1" && ((active_count++))
    is_tunnel_running "v2" && ((active_count++))

    echo "📈 Resumo: $active_count/2 túneis ativos"
}

# Start V1 tunnel
start_v1() {
    section "🚀 Iniciando Túnel V1 (FastAPI)"

    if is_tunnel_running "v1"; then
        warning "Túnel V1 já está rodando"
        return 0
    fi

    if [[ ! -f "$V1_TUNNEL_SCRIPT" ]]; then
        error "Script do túnel V1 não encontrado: $V1_TUNNEL_SCRIPT"
        return 1
    fi

    log "Executando script do túnel V1..."
    bash "$V1_TUNNEL_SCRIPT"
}

# Start V2 tunnel
start_v2() {
    section "🚀 Iniciando Túnel V2 (MCP)"

    if is_tunnel_running "v2"; then
        warning "Túnel V2 já está rodando"
        return 0
    fi

    if [[ ! -f "$V2_TUNNEL_SCRIPT" ]]; then
        error "Script do túnel V2 não encontrado: $V2_TUNNEL_SCRIPT"
        return 1
    fi

    log "Executando script do túnel V2..."
    bash "$V2_TUNNEL_SCRIPT"
}

# Stop tunnels
stop_v1() {
    log "Parando túnel V1..."
    pkill -f "ssh.*serveo.*localhost:5051" 2>/dev/null || true
    success "Túnel V1 parado"
}

stop_v2() {
    log "Parando túnel V2..."
    pkill -f "ssh.*serveo.*187.77.237.110:3000" 2>/dev/null || true
    success "Túnel V2 parado"
}

stop_all() {
    section "🛑 Parando Todos os Túneis"
    stop_v1
    stop_v2
    success "Todos os túneis parados"
}

# Start both tunnels
start_both() {
    section "🚀 Iniciando Sistema Completo (V1 + V2)"
    echo

    start_v1
    echo
    start_v2
    echo

    # Wait a bit and show comparison
    sleep 3
    if [[ -f "$COMPARE_SCRIPT" ]]; then
        bash "$COMPARE_SCRIPT"
    fi
}

# Restart all tunnels
restart() {
    section "🔄 Reiniciando Sistema de Túneis"
    stop_all
    sleep 5
    start_both
}

# Show comparison
show_comparison() {
    if [[ -f "$COMPARE_SCRIPT" ]]; then
        bash "$COMPARE_SCRIPT"
    else
        error "Script de comparação não encontrado: $COMPARE_SCRIPT"
        echo
        echo "URLs atuais:"
        echo "V1: $(get_tunnel_url "v1")"
        echo "V2: $(get_tunnel_url "v2")"
    fi
}

# Monitor logs
monitor_logs() {
    section "📊 Monitoramento de Logs"
    echo
    echo "Pressione Ctrl+C para sair"
    echo "Monitorando:"
    echo "- V1: $V1_LOG"
    echo "- V2: $V2_LOG"
    echo

    # Use multitail if available, otherwise tail
    if command -v multitail >/dev/null 2>&1; then
        multitail -f "$V1_LOG" -f "$V2_LOG" 2>/dev/null || {
            echo "Usando tail básico..."
            tail -f "$V1_LOG" "$V2_LOG" 2>/dev/null
        }
    else
        tail -f "$V1_LOG" "$V2_LOG" 2>/dev/null || {
            warning "Logs não encontrados ainda"
            echo "Inicie os túneis primeiro"
        }
    fi
}

# Main function
main() {
    local command="${1:-start-both}"

    case "$command" in
        "start-v1")
            start_v1
            ;;
        "start-v2")
            start_v2
            ;;
        "start-both"|"start")
            start_both
            ;;
        "stop-v1")
            stop_v1
            ;;
        "stop-v2")
            stop_v2
            ;;
        "stop-all"|"stop")
            stop_all
            ;;
        "status")
            show_status
            ;;
        "compare")
            show_comparison
            ;;
        "restart")
            restart
            ;;
        "logs"|"monitor")
            monitor_logs
            ;;
        "help"|"-h"|"--help")
            show_usage
            ;;
        *)
            error "Comando desconhecido: $command"
            echo
            show_usage
            exit 1
            ;;
    esac
}

# Execute if run directly
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi