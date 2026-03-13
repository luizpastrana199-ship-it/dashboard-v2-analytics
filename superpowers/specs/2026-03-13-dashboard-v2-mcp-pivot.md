# Dashboard V2 - MCP Architecture Pivot

**Date**: 2026-03-13
**Updated**: Architecture pivot from FastAPI to MCP (Model Context Protocol)
**Reason**: MCP provides superior AI integration, structured protocols, and modern 2026 architecture

## 🎯 **Pivot Decision: FastAPI → MCP Backend**

### Why MCP is Superior for Dashboard V2:
- **Native AI Integration**: Structured protocols for Ollama qwen2.5:3b
- **Modern Architecture**: 2026 standard for AI-powered applications
- **Type-Safe**: Built-in protocol validation and error handling
- **Developer Experience**: Better debugging, testing, and scalability
- **Resource Management**: Automatic handling of AI model resources
- **Claude Agent SDK**: First-class support for advanced AI workflows

## 🏗️ **New MCP Architecture**

### MCP Server Components:
```
┌─────────────────────────────────────────────────┐
│                MCP Server                       │
├─────────────────────────────────────────────────┤
│ Tools:                                          │
│  • get_dashboard_data                           │
│  • predict_deal_outcome                         │
│  • generate_recommendations                     │
│  • analyze_pipeline_health                      │
│  • get_deal_insights                            │
├─────────────────────────────────────────────────┤
│ Resources:                                      │
│  • pipedrive://deals/*                          │
│  • analytics://kpis                             │
│  • predictions://models/*                       │
│  • recommendations://active                     │
├─────────────────────────────────────────────────┤
│ Prompts:                                        │
│  • deal-analysis                                │
│  • pipeline-forecast                            │
│  • risk-assessment                              │
│  • action-recommendations                       │
└─────────────────────────────────────────────────┘
```

### Integration Flow:
```
React Frontend ←→ MCP Client ←→ MCP Server ←→ Ollama qwen2.5:3b
                                     ↓
                              Pipedrive API
                                     ↓
                              SQLite Cache
```

## 📋 **Updated Implementation Tasks**

### ✅ **Completed (No Changes)**
- Task 1: VPS Provisioning Scripts
- Task 2: Remote VPS Installation Scripts
- Task 3: React Frontend Foundation

### 🔄 **Updated Tasks (MCP Architecture)**

#### Task 10: Build MCP Backend Foundation with Claude Agent SDK
**Goal**: Replace FastAPI with modern MCP server using Claude Agent SDK

**Files to Create:**
- `dashboard-v2-mcp/package.json` - MCP server with Claude Agent SDK
- `dashboard-v2-mcp/src/server.ts` - Main MCP server implementation
- `dashboard-v2-mcp/src/tools/dashboard-tools.ts` - MCP tools for dashboard data
- `dashboard-v2-mcp/src/tools/prediction-tools.ts` - AI prediction tools
- `dashboard-v2-mcp/src/tools/recommendation-tools.ts` - Smart recommendation tools
- `dashboard-v2-mcp/src/resources/pipedrive-resources.ts` - Data resources
- `dashboard-v2-mcp/src/prompts/analysis-prompts.ts` - AI analysis prompts
- `dashboard-v2-mcp/src/lib/ollama-client.ts` - Ollama integration
- `dashboard-v2-mcp/src/lib/pipedrive-client.ts` - Pipedrive API client
- `dashboard-v2-mcp/src/lib/database.ts` - SQLite caching layer

**Key Features:**
- MCP protocol compliance with tool/resource/prompt support
- Ollama qwen2.5:3b integration for AI analysis
- Pipedrive API integration with intelligent caching
- Deal prediction engine using ML + LLM hybrid approach
- Smart recommendation system with actionable insights
- Pipeline analytics with forecasting capabilities

#### Task 11: Create MCP Deployment Automation for V2
**Goal**: Deploy MCP server to VPS with proper configuration

**Files to Create:**
- `deployment/build_and_deploy_mcp.sh` - MCP-specific deployment
- `deployment/sync_mcp_code.sh` - Code sync for MCP server
- `deployment/restart_mcp_services.sh` - Service management
- `vps-setup/setup_scripts/install_nodejs_mcp.sh` - Node.js + TypeScript for MCP
- `vps-setup/setup_scripts/setup_mcp_systemd.sh` - MCP server systemd service

**Integration Points:**
- Uses existing VPS provisioning from Tasks 1-2
- Leverages Ollama installation from Task 2
- Creates MCP server systemd service on port 3000
- Configures environment for Claude Agent SDK

#### Task 12: Integrate React Frontend with MCP Backend
**Goal**: Connect React frontend to MCP backend via structured protocols

**Files to Create:**
- `dashboard-v2-frontend/src/lib/mcp-client.ts` - MCP client implementation
- `dashboard-v2-frontend/src/hooks/useMCPData.ts` - React hooks for MCP
- `dashboard-v2-frontend/src/services/mcp-api.ts` - MCP service layer
- `dashboard-v2-frontend/src/types/mcp-types.ts` - MCP protocol types

**Key Features:**
- WebSocket/HTTP connection to MCP server
- Structured queries via MCP resources
- Tool invocations for AI predictions
- Real-time updates via MCP protocol
- Error handling and retry logic
- Type-safe MCP communication

### 🚀 **Preserved Tasks (Frontend Enhancement)**
- Task 7: Shadcn/ui Component Setup (unchanged)
- Task 8: Dashboard Layout and KPI Cards (unchanged - just connects to MCP instead of REST)
- Task 6: SSH Tunnel Automation (unchanged - tunnels MCP server port 3000)

## 🔧 **Technical Implementation Details**

### MCP Server Stack:
- **Runtime**: Node.js + TypeScript
- **MCP Framework**: Claude Agent SDK (@anthropic-ai/claude-agent-sdk)
- **AI Integration**: Ollama client for qwen2.5:3b
- **Data Layer**: SQLite with better-sqlite3
- **API Integration**: Pipedrive REST API with intelligent caching
- **ML Pipeline**: scikit-learn equivalent (ML.js or Python subprocess)

### Protocol Definitions:

#### MCP Tools:
```typescript
// dashboard-tools.ts
{
  "get_dashboard_data": {
    "description": "Get comprehensive dashboard analytics",
    "parameters": {
      "refresh": "boolean",
      "timeframe": "string"
    }
  },
  "predict_deal_outcome": {
    "description": "Predict deal close probability with AI",
    "parameters": {
      "deal_id": "number",
      "include_factors": "boolean"
    }
  }
}
```

#### MCP Resources:
```typescript
// pipedrive-resources.ts
{
  "pipedrive://deals/active": "Active deals with metadata",
  "pipedrive://pipelines/all": "All pipeline configurations",
  "analytics://kpis/current": "Real-time KPI calculations",
  "predictions://models/latest": "Latest ML model performance"
}
```

#### MCP Prompts:
```typescript
// analysis-prompts.ts
{
  "deal-analysis": "Analyze deal {deal_id} for close probability and risk factors",
  "pipeline-forecast": "Generate pipeline forecast for {timeframe} with confidence intervals",
  "action-recommendations": "Generate prioritized action recommendations for {context}"
}
```

## ⚡ **Performance & Scalability**

### Advantages of MCP Architecture:
- **Structured Communication**: No REST endpoint versioning issues
- **Type Safety**: Protocol-level validation prevents errors
- **Resource Efficiency**: Automatic connection pooling and caching
- **AI-First Design**: Native support for LLM workflows
- **Development Speed**: Built-in tooling and debugging support
- **Scalability**: Protocol-based architecture scales better than REST

### Expected Performance:
- **MCP Protocol Overhead**: ~5-10ms per request
- **AI Analysis**: 50-200ms (same as FastAPI approach)
- **Total Response Time**: <100ms target (matching V1 performance)
- **Concurrent Connections**: 100+ (Node.js async advantages)

## 🎉 **V1 vs V2 Comparison (Updated)**

| Aspect | V1 (Current) | V2 (MCP Architecture) |
|--------|--------------|----------------------|
| **Backend** | Python FastAPI + Cache | Node.js MCP Server + Agent SDK |
| **AI Integration** | Direct HTTP calls to Ollama | MCP tools + prompts + resources |
| **Protocol** | REST API | Model Context Protocol |
| **Type Safety** | Pydantic models | MCP protocol validation |
| **Developer Experience** | Manual API design | Structured protocols |
| **AI Workflows** | Custom implementation | Claude Agent SDK |
| **Scalability** | Process-based | Event-driven async |
| **2026 Standards** | 2023 architecture | Cutting-edge MCP protocol |

## 🚀 **Sprint Timeline (Updated)**

### **Week 1:**
- ✅ Task 1-3: VPS + React foundation (COMPLETED)
- 🚧 Task 10: MCP Backend Foundation (IN PROGRESS)
- ⏳ Task 11: MCP Deployment Automation

### **Week 2:**
- ⏳ Task 12: React + MCP Integration
- ⏳ Task 7-8: UI Components + Dashboard Layout
- ⏳ Task 6: SSH Tunnels (port 3000 for MCP)
- 🎯 Final comparison V1 vs V2

## ✅ **Next Steps**

1. **Implement Task 10**: MCP Backend Foundation with Claude Agent SDK
2. **Update VPS scripts**: Ensure Node.js + TypeScript support for MCP
3. **Deploy MCP server**: Test protocol communication
4. **Frontend integration**: Connect React to MCP backend
5. **Dashboard enhancement**: Complete with Shadcn/ui components
6. **Side-by-side demo**: V1 (FastAPI) vs V2 (MCP) comparison

---

**Note**: This pivot to MCP represents a more modern, AI-native architecture that better showcases 2026 development practices compared to traditional REST APIs. The MCP protocol provides structured, type-safe communication that's specifically designed for AI-powered applications like Dashboard V2.
