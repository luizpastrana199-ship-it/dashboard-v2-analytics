# Dashboard V2 - Design Specification

**Date**: 2026-03-13
**Project**: Dashboard V2 - Sistema Completo de Analytics com IA Avançada
**Status**: Approved for Implementation
**Timeline**: Sprint Intensivo 1-2 semanas

## Executive Summary

Dashboard V2 é um sistema completo de analytics para comparação lado a lado com o V1 atual (187.77.237.110), focado em **IA avançada**, **visualizações modernas** e **UX renovada**. O objetivo é demonstrar evolução tecnológica mantendo compatibilidade de dados e performance.

## Design Decisions (Brainstorming Results)

### Core Focus
- **Funcionalidades Prioritárias**: IA Avançada (B) + Visualizações Modernas (C) + UX Nova (D)
- **Stack Frontend**: React + TypeScript + bibliotecas modernas (Shadcn/ui, Recharts, D3)
- **IA Específica**: Predições/Forecasting (A) + Recomendações Inteligentes (B)
- **Arquitetura**: Novo VPS dedicado (B) - isolamento total do V1
- **Especificações VPS**: 2CPU/4GB/40GB SSD (comparação justa com V1)
- **Modelo LLM**: qwen2.5:3b (~2GB RAM, 2x capacidade do V1)
- **Dados**: Histórico expandido para training ML preciso
- **Deploy**: SSH tunnels paralelos via Serveo.net
- **Cronograma**: Sprint intensivo 1-2 semanas com abordagem "Big Bang"

## Architecture Overview

### Infrastructure Topology
```
┌─────────────────┐    ┌─────────────────┐
│  VPS V1 (Atual) │    │   VPS V2 (Novo) │
│ 187.77.237.110  │    │   [Novo IP]     │
│                 │    │                 │
│ FastAPI + qwen  │    │ FastAPI + React │
│ 1.5b + Cache    │    │ qwen2.5:3b + ML │
│ SSH → Serveo #1 │    │ SSH → Serveo #2 │
└─────────────────┘    └─────────────────┘
        │                       │
        ▼                       ▼
┌─────────────────────────────────────────┐
│        Pipedrive API (Mesma Fonte)      │
│    4 Pipelines + Dados Históricos      │
└─────────────────────────────────────────┘
```

### Technology Stack V2

#### Frontend Stack
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite (fast development + optimized builds)
- **UI Library**: Shadcn/ui + Radix primitives
- **Styling**: Tailwind CSS
- **Charts**: Recharts (primary) + D3.js (advanced visualizations)
- **State Management**: Zustand ou Context API
- **HTTP Client**: Axios with interceptors
- **Routing**: React Router v6

#### Backend Stack
- **API Framework**: FastAPI + Uvicorn
- **Database**: SQLite (desenvolvimento) → PostgreSQL (produção)
- **LLM**: Ollama qwen2.5:3b
- **ML Library**: scikit-learn + pandas + numpy
- **Caching**: Redis ou in-memory TTL cache
- **Data Validation**: Pydantic v2
- **Environment**: Python 3.11+

#### DevOps & Deploy
- **VPS**: 2 CPU / 4GB RAM / 40GB SSD
- **OS**: Ubuntu 22.04 LTS
- **Reverse Proxy**: Nginx (opcional)
- **SSH Tunneling**: Serveo.net for public access
- **Process Management**: systemd services
- **Monitoring**: Basic health checks + logging

## Data Strategy

### Historical Data Collection
- **Timeframe**: 12-24 meses de dados históricos
- **Sources**: Pipedrive API (deals, activities, notes, pipeline movements)
- **Storage**: Local database with daily incremental updates
- **ETL Process**: Scheduled data collection + cleaning + feature engineering
- **Data Volume**: Estimado ~50MB-200MB dados históricos

### Machine Learning Pipeline
```
Raw Pipedrive Data → Feature Engineering → ML Models → Predictions API
                                           ↓
                  Historical Analysis ← Training Data ← Cleaned Dataset
```

### Key Features for ML
- Deal characteristics (value, stage, duration, owner)
- Historical pipeline velocity by stage
- Seasonal patterns and trends
- Owner performance metrics
- Activity patterns and correlation with success

## Frontend Design System

### Layout Structure
```
┌─────────────────────────────────────────────────────┐
│ HEADER: Dashboard V2 | Theme Toggle | V1 vs V2     │
├─────────────────────────────────────────────────────┤
│ SIDEBAR                    │ MAIN DASHBOARD          │
│ • Overview                 │ ┌─────────┬─────────┐   │
│ • Pipelines               │ │ KPI Box │ KPI Box │   │
│ • Predições               │ └─────────┴─────────┘   │
│ • Recomendações           │ ┌───────────────────┐   │
│ • Analytics               │ │ Interactive Chart │   │
│ • Comparar c/ V1          │ │ (Recharts/D3)     │   │
│ • Configurações           │ └───────────────────┘   │
│                           │ ┌─────────┬─────────┐   │
│                           │ │AI Preds │AI Recom │   │
│                           │ │Cards    │Cards    │   │
│                           │ └─────────┴─────────┘   │
└───────────────────────────┴─────────────────────────┘
```

### UI Components

#### Core Widgets
1. **KPI Cards** - métricas principais com trends e sparklines
2. **Interactive Charts** - line, bar, area, pie com zoom/pan/drill-down
3. **Data Tables** - sortable, filterable, exportable deal lists
4. **AI Prediction Cards** - probability scores com confidence intervals
5. **Smart Recommendation Cards** - actionable insights com reasoning
6. **Pipeline Heatmap** - visual de gargalos por stage/owner
7. **Comparison Mode** - split view V1 vs V2

#### Advanced Visualizations
- **Funnel Charts** - conversion rates por pipeline
- **Timeline Views** - deal progression over time
- **Network Diagrams** - relationships entre deals/contacts
- **Geographic Maps** - distribuição regional (se aplicável)
- **Correlation Matrices** - factors impacting deal success

### Theme System
- **Light/Dark Mode** - complete theme switching
- **Color Palette** - consistent brand colors + data visualization colors
- **Responsive Design** - mobile-first approach
- **Accessibility** - WCAG 2.1 AA compliance

## AI & Machine Learning Features

### 1. Deal Scoring System
- **Algorithm**: Gradient Boosting (XGBoost ou scikit-learn)
- **Score Range**: 0-100 (probability of closing)
- **Features**: deal value, stage duration, historical patterns, owner performance
- **Update Frequency**: Daily recalculation
- **UI Display**: Progress rings + confidence intervals

### 2. Close Probability Forecasting
- **Timeframes**: 30/60/90 days prediction windows
- **Method**: Time series analysis + survival analysis
- **Output**: Percentage probability + confidence bands
- **Visualization**: Interactive timeline with probability curves

### 3. Smart Recommendations Engine
- **Categories**:
  - Contact Actions (call, email, meeting)
  - Deal Actions (update stage, add activity, follow-up)
  - Process Improvements (missing fields, SLA violations)
- **Reasoning**: LLM-generated explanations for each recommendation
- **Priority Scoring**: Impact vs effort matrix
- **Action Tracking**: Mark as done/dismissed functionality

### 4. Anomaly Detection
- **Patterns**: Deals deviating from normal progression
- **Alerts**: Automatic flagging of unusual behaviors
- **Categories**: Stalled deals, rapid progressions, value anomalies
- **ML Method**: Isolation Forest + statistical outlier detection

### 5. Pipeline Forecasting
- **Revenue Prediction**: Monthly/quarterly projections por pipeline
- **Confidence Intervals**: Statistical bounds around predictions
- **Scenario Analysis**: Best/worst/most likely cases
- **Seasonality**: Account for historical seasonal patterns

## API Design

### Core Endpoints
```
GET  /health                         # System health
GET  /api/v2/dashboard              # Main dashboard data
GET  /api/v2/predictions/{deal_id}  # Individual deal predictions
GET  /api/v2/recommendations        # Smart recommendations
GET  /api/v2/analytics/pipeline     # Pipeline analytics
GET  /api/v2/forecasting           # Revenue forecasting
POST /api/v2/feedback              # User feedback on predictions
GET  /api/v2/comparison/v1         # V1 vs V2 comparison data
```

### Response Format
```json
{
  "timestamp": "2026-03-13T10:30:00Z",
  "version": "2.0",
  "data": {...},
  "metadata": {
    "processing_time_ms": 45,
    "model_version": "qwen2.5:3b-20260313",
    "confidence": 0.87
  }
}
```

## Performance Requirements

### Response Time Targets
- **Dashboard Load**: <2 seconds initial load
- **API Responses**: <100ms (maintain V1 parity)
- **Chart Interactions**: <50ms for zoom/pan/filter
- **AI Predictions**: <500ms for individual predictions
- **Bulk Analytics**: <2 seconds for pipeline overview

### Scalability Considerations
- **Caching Strategy**: Multi-level caching (browser + server + database)
- **Data Pagination**: Efficient handling of large datasets
- **Lazy Loading**: Progressive loading of heavy components
- **Background Processing**: ML model updates without blocking UI

## Security & Data Privacy

### API Security
- **Authentication**: API key based (consistent with V1)
- **CORS**: Properly configured for cross-origin requests
- **Rate Limiting**: Prevent abuse of prediction endpoints
- **Input Validation**: Strict validation of all inputs

### Data Handling
- **Pipedrive API**: Same credentials and access patterns as V1
- **Local Storage**: Encrypted storage of sensitive cached data
- **Logs**: No sensitive data in application logs
- **Backup**: Regular backups of historical data

## Testing Strategy

### Frontend Testing
- **Unit Tests**: Component testing with Jest + React Testing Library
- **Integration Tests**: Full user workflows
- **Visual Regression**: Screenshot comparison testing
- **Cross-browser**: Chrome, Firefox, Safari compatibility

### Backend Testing
- **API Tests**: Comprehensive endpoint testing
- **ML Model Tests**: Prediction accuracy validation
- **Performance Tests**: Load testing for response times
- **Data Quality**: Validation of historical data integrity

## Deployment Strategy

### VPS Setup Phase (Week 1 - Days 1-2)
1. **Server Provisioning**: New VPS with specified config
2. **Base Installation**: Ubuntu + Python + Node.js + dependencies
3. **Ollama Setup**: qwen2.5:3b model installation
4. **Database Setup**: PostgreSQL + initial schema
5. **Historical Data**: Pipedrive API data collection script

### Application Deployment (Week 1 - Days 3-7)
1. **Backend API**: FastAPI application + systemd service
2. **ML Pipeline**: Data processing + model training
3. **Frontend Build**: React application build + serve
4. **SSH Tunneling**: Public access via Serveo.net
5. **Integration Testing**: End-to-end functionality validation

### Go-Live & Comparison (Week 2)
1. **Performance Tuning**: Optimize response times
2. **UI Polish**: Final styling + UX improvements
3. **V1 vs V2 Comparison**: Side-by-side functionality
4. **Documentation**: Usage guide + comparison results
5. **Stakeholder Demo**: Present final comparison

## Success Metrics

### Functional Completeness
- ✅ All V1 features replicated in modern UI
- ✅ AI predictions working with reasonable accuracy
- ✅ Smart recommendations generating actionable insights
- ✅ Interactive visualizations responsive and intuitive

### Performance Benchmarks
- ✅ API response times <100ms (V1 parity)
- ✅ Dashboard load times <2 seconds
- ✅ Chart interactions smooth and responsive
- ✅ No performance regression vs V1

### User Experience
- ✅ Intuitive navigation and information architecture
- ✅ Responsive design working on mobile/desktop
- ✅ Theme switching functional
- ✅ Comparison mode clearly demonstrates V2 advantages

### Technical Quality
- ✅ Clean, maintainable React + TypeScript codebase
- ✅ Proper error handling and loading states
- ✅ Comprehensive logging and monitoring
- ✅ Successful deployment with public access

## Future Enhancements (Post V2)

### Advanced Features (V2.1)
- Real-time WebSocket updates
- Advanced ML models (neural networks)
- Integration with additional data sources
- Mobile app companion

### Scale Considerations (V3.0)
- Multi-tenant architecture
- Cloud deployment (AWS/GCP)
- Advanced analytics and reporting
- Enterprise features and integrations

---

**Approval**: Design approved for implementation
**Next Step**: Create implementation plan with detailed tasks and timeline
