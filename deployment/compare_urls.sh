#!/bin/bash
# URL Comparison Script - V1 vs V2 Dashboard URLs
# Task 6: Create SSH Tunnel Automation for V2
# Display side-by-side URLs for V1 (FastAPI) and V2 (MCP) comparison

set -euo pipefail

# Configuration
V1_LOG="/tmp/ssh_tunnel.log"
V2_LOG="/tmp/ssh_tunnel_v2.log"
V2_URL_CACHE="/tmp/v2_tunnel_url.txt"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m'

# Unicode symbols for better visual
ARROW="→"
CHECK="✅"
CROSS="❌"
ROCKET="🚀"
DASHBOARD="📊"
LINK="🔗"

# Get URL from log file
get_url_from_log() {
    local logfile="$1"
    if [[ -f "$logfile" ]]; then
        grep -oE "https://[a-zA-Z0-9.-]+\.serveousercontent\.com" "$logfile" 2>/dev/null | tail -1
    fi
}

# Test URL accessibility
test_url() {
    local url="$1"
    local endpoint="${2:-/health}"

    if [[ -n "$url" ]]; then
        if curl -s -m 10 "${url}${endpoint}" >/dev/null 2>&1; then
            echo "${CHECK}"
        else
            echo "${CROSS}"
        fi
    else
        echo "${CROSS}"
    fi
}

# Get response time
get_response_time() {
    local url="$1"
    local endpoint="${2:-/health}"

    if [[ -n "$url" ]]; then
        local time=$(curl -s -w "%{time_total}" -o /dev/null -m 10 "${url}${endpoint}" 2>/dev/null || echo "timeout")
        if [[ "$time" != "timeout" ]]; then
            printf "%.3fs" "$time"
        else
            echo "timeout"
        fi
    else
        echo "N/A"
    fi
}

# Show header
show_header() {
    echo -e "${CYAN}${DASHBOARD} Dashboard URLs - Comparação V1 vs V2${NC}"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo
}

# Show system info
show_system_info() {
    echo -e "${BLUE}Sistema de Túneis:${NC}"
    echo "├─ V1: FastAPI + WSL2 Proxy (porta 5051)"
    echo "├─ V2: MCP + VPS Direct (porta 3000)"
    echo "└─ Provedor: Serveo.net SSH Tunnels"
    echo
}

# Main comparison display
show_comparison() {
    local v1_url=$(get_url_from_log "$V1_LOG")
    local v2_url=$(get_url_from_log "$V2_LOG")

    # Check cache for V2 URL if not in log
    if [[ -z "$v2_url" && -f "$V2_URL_CACHE" ]]; then
        v2_url=$(cat "$V2_URL_CACHE" 2>/dev/null || true)
    fi

    # Test connectivity
    local v1_status=$(test_url "$v1_url")
    local v2_status=$(test_url "$v2_url")

    local v1_time=$(get_response_time "$v1_url")
    local v2_time=$(get_response_time "$v2_url")

    # Display comparison table
    echo -e "${MAGENTA}${LINK} URLs Públicas:${NC}"
    echo "┌─────────────────────────────────────────────────────────────────────────┐"

    if [[ -n "$v1_url" ]]; then
        echo -e "│ ${GREEN}V1 (FastAPI)${NC} ${v1_status}                                                     │"
        echo -e "│ ${ARROW} ${v1_url}     │"
        echo -e "│ ${BLUE}Response: ${v1_time}${NC} | ${BLUE}Arquitetura: WSL2 Proxy${NC}                          │"
    else
        echo -e "│ ${YELLOW}V1 (FastAPI) - Túnel não ativo${NC}                                        │"
    fi

    echo "├─────────────────────────────────────────────────────────────────────────┤"

    if [[ -n "$v2_url" ]]; then
        echo -e "│ ${GREEN}V2 (MCP)${NC} ${v2_status}                                                         │"
        echo -e "│ ${ARROW} ${v2_url}     │"
        echo -e "│ ${BLUE}Response: ${v2_time}${NC} | ${BLUE}Arquitetura: MCP + Claude SDK${NC}                    │"
    else
        echo -e "│ ${YELLOW}V2 (MCP) - Túnel não ativo${NC}                                            │"
    fi

    echo "└─────────────────────────────────────────────────────────────────────────┘"
    echo
}

# Show endpoints for testing
show_endpoints() {
    local v1_url=$(get_url_from_log "$V1_LOG")
    local v2_url=$(get_url_from_log "$V2_LOG")

    # Check cache for V2 URL
    if [[ -z "$v2_url" && -f "$V2_URL_CACHE" ]]; then
        v2_url=$(cat "$V2_URL_CACHE" 2>/dev/null || true)
    fi

    echo -e "${BLUE}${ROCKET} Endpoints para Teste:${NC}"
    echo

    if [[ -n "$v1_url" ]]; then
        echo -e "${GREEN}V1 (FastAPI) Endpoints:${NC}"
        echo "├─ Health Check: ${v1_url}/health"
        echo "├─ Dashboard: ${v1_url}/"
        echo "├─ Analytics: ${v1_url}/worst-cases"
        echo "└─ Summary: ${v1_url}/dashboard/alertas/worst-cases"
        echo
    fi

    if [[ -n "$v2_url" ]]; then
        echo -e "${GREEN}V2 (MCP) Endpoints:${NC}"
        echo "├─ Health Check: ${v2_url}/health"
        echo "├─ Dashboard: ${v2_url}/"
        echo "├─ API: ${v2_url}/api/dashboard"
        echo "└─ Predictions: ${v2_url}/api/predictions"
        echo
    fi
}

# Show quick test commands
show_test_commands() {
    local v1_url=$(get_url_from_log "$V1_LOG")
    local v2_url=$(get_url_from_log "$V2_URL_CACHE")

    echo -e "${YELLOW}⚡ Testes Rápidos:${NC}"

    if [[ -n "$v1_url" ]]; then
        echo "# Testar V1 (FastAPI)"
        echo "curl -s \"${v1_url}/health\" | jq ."
        echo
    fi

    if [[ -n "$v2_url" ]]; then
        echo "# Testar V2 (MCP)"
        echo "curl -s \"${v2_url}/health\" | jq ."
        echo
    fi
}

# Show browser links
show_browser_access() {
    local v1_url=$(get_url_from_log "$V1_LOG")
    local v2_url=$(get_url_from_log "$V2_LOG")

    if [[ -z "$v2_url" && -f "$V2_URL_CACHE" ]]; then
        v2_url=$(cat "$V2_URL_CACHE" 2>/dev/null || true)
    fi

    echo -e "${CYAN}🌐 Acesso via Browser:${NC}"
    echo

    if [[ -n "$v1_url" ]]; then
        echo -e "${GREEN}V1 Dashboard (Tradicional):${NC} ${v1_url}"
    fi

    if [[ -n "$v2_url" ]]; then
        echo -e "${GREEN}V2 Dashboard (Moderno):${NC} ${v2_url}"
    fi

    if [[ -n "$v1_url" || -n "$v2_url" ]]; then
        echo
        echo "💡 Abra ambas as URLs em abas separadas para comparação lado a lado!"
    fi
}

# Show management commands
show_management() {
    echo -e "${YELLOW}🔧 Gerenciamento de Túneis:${NC}"
    echo "├─ Status: /home/luiz/deployment/tunnel_manager.sh status"
    echo "├─ Restart: /home/luiz/deployment/tunnel_manager.sh restart"
    echo "├─ Stop All: /home/luiz/deployment/tunnel_manager.sh stop-all"
    echo "└─ Logs: /home/luiz/deployment/tunnel_manager.sh logs"
}

# Main function
main() {
    show_header
    show_system_info
    show_comparison
    show_endpoints
    show_browser_access
    echo
    show_test_commands
    show_management

    # Summary message
    local v1_url=$(get_url_from_log "$V1_LOG")
    local v2_url=$(get_url_from_log "$V2_LOG")

    if [[ -z "$v2_url" && -f "$V2_URL_CACHE" ]]; then
        v2_url=$(cat "$V2_URL_CACHE" 2>/dev/null || true)
    fi

    echo
    if [[ -n "$v1_url" && -n "$v2_url" ]]; then
        echo -e "${GREEN}${CHECK} Ambos os dashboards estão acessíveis publicamente!${NC}"
        echo -e "  Compare as funcionalidades lado a lado para demonstração."
    elif [[ -n "$v1_url" || -n "$v2_url" ]]; then
        echo -e "${YELLOW}⚠️  Apenas um dashboard está ativo.${NC}"
        echo -e "  Execute: /home/luiz/deployment/tunnel_manager.sh start-both"
    else
        echo -e "${RED}${CROSS} Nenhum túnel ativo.${NC}"
        echo -e "  Execute: /home/luiz/deployment/tunnel_manager.sh start-both"
    fi
}

# Execute if run directly
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi