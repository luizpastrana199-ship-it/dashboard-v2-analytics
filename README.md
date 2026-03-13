# Dashboard V2 - Sistema Completo de Analytics com IA

Sistema avançado de dashboard para análise de pipeline de vendas com integração de IA, arquitetura MCP (Model Context Protocol) e interface moderna em React.

## 🎯 Funcionalidades Principais

### 🤖 IA Avançada
- **Predições de Fechamento**: Análise probabilística usando Ollama qwen2.5:3b
- **Recomendações Inteligentes**: Sugestões de ações baseadas em dados históricos
- **Análise de Anomalias**: Detecção automática de padrões irregulares
- **Forecasting**: Projeções de receita com intervalos de confiança

### 🎨 Interface Moderna
- **React + TypeScript**: Frontend totalmente tipado e moderno
- **Shadcn/ui + Tailwind**: Componentes elegantes e responsivos
- **Localização PT-BR**: Interface completamente em português brasileiro
- **Dark/Light Mode**: Suporte a temas claro e escuro
- **Responsivo**: Funciona perfeitamente em desktop e mobile

### 🏗️ Arquitetura MCP
- **Claude Agent SDK**: Integração nativa com protocolos de IA
- **14+ Ferramentas MCP**: Tools estruturados para análise de dados
- **10+ Resources**: Recursos organizados por contexto
- **10+ Prompts**: Prompts especializados para diferentes análises

## 🚀 Stack Tecnológico

### Frontend
- **React 18** com TypeScript
- **Vite** para build otimizado
- **Tailwind CSS** para estilização
- **Shadcn/ui** para componentes
- **Recharts + D3.js** para visualizações

### Backend MCP
- **Node.js + TypeScript**
- **Claude Agent SDK** para protocolos MCP
- **Ollama** com modelo qwen2.5:3b
- **SQLite** para cache inteligente

### DevOps
- **Automação VPS** completa
- **SSH Tunnels** para acesso público
- **Systemd Services** para gerenciamento
- **Deploy Zero-Config** via scripts

## 📁 Estrutura do Projeto

```
dashboard-v2-repo/
├── dashboard-v2-frontend/     # React + TypeScript frontend
├── dashboard-v2-mcp/          # MCP backend com Claude Agent SDK
├── deployment/                # Scripts de deploy automático
├── docs/                      # Documentação e especificações
├── vps-setup/                 # Scripts de provisionamento VPS
└── README.md
```

## 🛠️ Instalação e Deploy

### 1. Deploy Completo (Recomendado)
```bash
# Configurar VPS IP
edit vps-setup/config.env

# Deploy automático completo
./deployment/provision_vps_mcp.sh
```

### 2. Desenvolvimento Local
```bash
# Frontend
cd dashboard-v2-frontend
npm install
npm run dev

# Backend MCP
cd dashboard-v2-mcp
npm install
npm run dev
```

### 3. Acesso Público
```bash
# Criar túnel SSH público
./deployment/create_ssh_tunnel_v2.sh
```

## 🎯 Comparação V1 vs V2

| Aspecto | V1 (Atual) | V2 (Este Repo) |
|---------|-----------|----------------|
| **Backend** | Python FastAPI | Node.js MCP + Claude SDK |
| **Frontend** | HTML/JS básico | React + TypeScript moderno |
| **IA** | qwen2.5:1.5b básico | qwen2.5:3b + protocolos MCP |
| **UI** | Interface simples | Shadcn/ui profissional |
| **Deploy** | Manual | 100% automatizado |
| **Arquitetura** | REST tradicional | MCP protocol 2026 |

## 📊 Funcionalidades de IA

### Análise Preditiva
- Score de fechamento (0-100) para cada deal
- Análise de fatores de risco e oportunidade
- Projeções de receita por período
- Detecção de gargalos no pipeline

### Recomendações Acionáveis
- Sugestões de contato por prioridade
- Alertas de SLA em risco
- Oportunidades de upsell identificadas
- Otimização de estratégias por pipeline

### Analytics Avançado
- Heatmaps de performance por vendedor
- Análise de sazonalidade
- Comparações período a período
- Métricas de saúde do pipeline

## 🔧 Configuração

### Variáveis de Ambiente
```bash
# MCP Server
MCP_PORT=3000
OLLAMA_URL=http://localhost:11434
MODEL_NAME=qwen2.5:3b

# Database
DATABASE_URL=./cache/dashboard.db
CACHE_TTL=300

# APIs
PIPEDRIVE_API_TOKEN=your_token_here
PIPEDRIVE_DOMAIN=your_domain
```

### Serviços
- **dashboard-mcp**: Serviço principal MCP
- **ollama**: Servidor de IA local
- **nginx**: Proxy reverso (opcional)

## 📈 Performance

- **Build**: ~467KB bundle otimizado
- **API**: <100ms response time
- **IA**: <500ms para predições
- **Cache**: TTL inteligente por endpoint

## 🔐 Segurança

- **Validação**: Input sanitization completa
- **Rate Limiting**: Proteção contra abuso
- **CORS**: Configuração segura
- **Logs**: Auditoria completa de operações

## 🌐 Deploy em Produção

### VPS Requirements
- **CPU**: 2 cores (mínimo)
- **RAM**: 4GB (para modelo qwen2.5:3b)
- **Storage**: 40GB SSD
- **OS**: Ubuntu 22.04 LTS

### Arquitetura de Deploy
```
Internet → SSH Tunnel → VPS → MCP Server → Ollama
                              ↓
                        SQLite Cache ← Pipedrive API
```

## 🤝 Contribuição

Este é um sistema proprietário de analytics empresarial. Desenvolvido com foco em performance, usabilidade e integração de IA avançada.

## 📄 Licença

Proprietary - Todos os direitos reservados.

---

**Dashboard V2** - Sistema de próxima geração para analytics empresarial com IA integrada.