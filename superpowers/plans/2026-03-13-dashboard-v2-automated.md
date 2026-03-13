# Dashboard V2 - Complete Automated Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build complete Dashboard V2 with React frontend, AI-powered backend, and automated deployment - zero manual VPS terminal work required.

**Architecture:** Fully automated deployment from WSL2 to new VPS via SSH scripts. React+TypeScript frontend, FastAPI+qwen2.5:3b backend, automated tunneling for public access.

**Tech Stack:** React+TypeScript+Shadcn/ui, FastAPI+Ollama+SQLite, automated SSH deployment, Serveo.net tunneling

---

## Chunk 1: Automated VPS Setup Infrastructure

### Task 1: VPS Provisioning Scripts

**Files:**
- Create: `vps-setup/provision_vps.sh`
- Create: `vps-setup/config.env`
- Create: `vps-setup/ssh_config`

- [ ] **Step 1: Create VPS provisioning config**

```bash
# config.env
VPS_IP="[TO_BE_PROVIDED]"  # New VPS IP address
VPS_USER="root"
SSH_KEY_PATH="$HOME/.ssh/id_rsa"
PROJECT_NAME="dashboard-v2"
```

- [ ] **Step 2: Create SSH config for VPS**

```bash
# ssh_config
Host dashboard-v2
    HostName [VPS_IP]
    User root
    IdentityFile ~/.ssh/id_rsa
    StrictHostKeyChecking no
    UserKnownHostsFile /dev/null
```

- [ ] **Step 3: Create automated VPS setup script**

```bash
#!/bin/bash
# provision_vps.sh - Complete VPS setup automation
set -e

source config.env

echo "🚀 Starting automated VPS setup for Dashboard V2..."

# Test SSH connection
ssh -o ConnectTimeout=10 $VPS_USER@$VPS_IP "echo 'SSH connection successful'"

# Upload setup scripts to VPS
scp -r setup_scripts/ $VPS_USER@$VPS_IP:/root/
scp requirements.txt $VPS_USER@$VPS_IP:/root/

# Execute remote setup
ssh $VPS_USER@$VPS_IP 'bash /root/setup_scripts/install_everything.sh'

echo "✅ VPS setup completed successfully"
```

- [ ] **Step 4: Test SSH connectivity template**

```bash
ssh -o ConnectTimeout=10 root@[VPS_IP] "echo 'Connection test'"
```

- [ ] **Step 5: Commit VPS provisioning infrastructure**

```bash
git add vps-setup/
git commit -m "feat: add automated VPS provisioning infrastructure"
```

### Task 2: Remote VPS Installation Scripts

**Files:**
- Create: `vps-setup/setup_scripts/install_everything.sh`
- Create: `vps-setup/setup_scripts/install_python.sh`
- Create: `vps-setup/setup_scripts/install_nodejs.sh`
- Create: `vps-setup/setup_scripts/install_ollama.sh`
- Create: `vps-setup/setup_scripts/setup_systemd.sh`

- [ ] **Step 1: Create master installation script**

```bash
#!/bin/bash
# install_everything.sh - Master VPS setup script
set -e

echo "🔧 Starting complete VPS setup..."

# Update system
apt update && apt upgrade -y

# Install basic tools
apt install -y curl wget git nginx postgresql postgresql-contrib python3-pip nodejs npm build-essential

# Run specialized installers
bash install_python.sh
bash install_nodejs.sh
bash install_ollama.sh
bash setup_systemd.sh

echo "✅ VPS setup completed successfully"
```

- [ ] **Step 2: Create Python environment setup**

```bash
#!/bin/bash
# install_python.sh
set -e

# Install Python 3.11+
apt install -y python3.11 python3.11-venv python3.11-dev

# Create project directory
mkdir -p /opt/dashboard-v2
cd /opt/dashboard-v2

# Create virtual environment
python3.11 -m venv venv
source venv/bin/activate

# Install Python dependencies
pip install --upgrade pip
pip install fastapi uvicorn sqlalchemy psycopg2-binary pandas scikit-learn requests python-multipart

echo "✅ Python environment ready"
```

- [ ] **Step 3: Create Node.js setup**

```bash
#!/bin/bash
# install_nodejs.sh
set -e

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt-get install -y nodejs

# Verify installation
node --version
npm --version

echo "✅ Node.js installation completed"
```

- [ ] **Step 4: Create Ollama setup with qwen2.5:3b**

```bash
#!/bin/bash
# install_ollama.sh
set -e

# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Start Ollama service
systemctl enable ollama
systemctl start ollama

# Wait for service to be ready
sleep 10

# Pull qwen2.5:3b model
ollama pull qwen2.5:3b

# Test model
echo "Testing qwen2.5:3b model..."
ollama run qwen2.5:3b "Hello, this is a test" --timeout 30

echo "✅ Ollama with qwen2.5:3b ready"
```

- [ ] **Step 5: Create systemd services setup**

```bash
#!/bin/bash
# setup_systemd.sh
set -e

# Create dashboard-v2 service
cat > /etc/systemd/system/dashboard-v2.service << 'EOF'
[Unit]
Description=Dashboard V2 FastAPI Application
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/dashboard-v2
Environment=PATH=/opt/dashboard-v2/venv/bin
ExecStart=/opt/dashboard-v2/venv/bin/uvicorn main:app --host 0.0.0.0 --port 5050
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Enable service (don't start yet - code not deployed)
systemctl daemon-reload
systemctl enable dashboard-v2

echo "✅ Systemd services configured"
```

- [ ] **Step 6: Commit remote setup scripts**

```bash
git add vps-setup/setup_scripts/
git commit -m "feat: add automated remote VPS setup scripts"
```

## Chunk 2: Local Development Environment

### Task 3: React Frontend Foundation

**Files:**
- Create: `dashboard-v2-frontend/package.json`
- Create: `dashboard-v2-frontend/vite.config.ts`
- Create: `dashboard-v2-frontend/tsconfig.json`
- Create: `dashboard-v2-frontend/tailwind.config.js`
- Create: `dashboard-v2-frontend/src/main.tsx`
- Create: `dashboard-v2-frontend/src/App.tsx`
- Create: `dashboard-v2-frontend/index.html`

- [ ] **Step 1: Initialize React project with Vite**

```bash
npm create vite@latest dashboard-v2-frontend -- --template react-ts
cd dashboard-v2-frontend
npm install
```

- [ ] **Step 2: Install UI dependencies**

```bash
npm install @radix-ui/react-slot @radix-ui/react-separator @radix-ui/react-tabs
npm install class-variance-authority clsx tailwindcss-animate
npm install lucide-react recharts d3 @types/d3
npm install axios zustand react-router-dom
npm install -D tailwindcss postcss autoprefixer @types/node
```

- [ ] **Step 3: Setup Tailwind CSS**

```bash
npx tailwindcss init -p
```

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
```

- [ ] **Step 4: Create base App component**

```typescript
// src/App.tsx
import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './index.css'
import Dashboard from './pages/Dashboard'
import Predictions from './pages/Predictions'
import Recommendations from './pages/Recommendations'
import Comparison from './pages/Comparison'

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background font-sans antialiased">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/recommendations" element={<Recommendations />} />
          <Route path="/comparison" element={<Comparison />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
```

- [ ] **Step 5: Create global CSS with theme variables**

```css
/* src/index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96%;
    --secondary-foreground: 222.2 84% 4.9%;
    --muted: 210 40% 96%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96%;
    --accent-foreground: 222.2 84% 4.9%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 221.2 83.2% 53.3%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --card: 222.2 84% 4.9%;
    --card-foreground: 210 40% 98%;
    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;
    --primary: 217.2 91.2% 59.8%;
    --primary-foreground: 222.2 84% 4.9%;
    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217.2 32.6% 17.5%;
    --muted-foreground: 215 20.2% 65.1%;
    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;
    --border: 217.2 32.6% 17.5%;
    --input: 217.2 32.6% 17.5%;
    --ring: 224.3 76.3% 94.1%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

- [ ] **Step 6: Commit React foundation**

```bash
git add dashboard-v2-frontend/
git commit -m "feat: initialize React+TypeScript foundation with Tailwind"
```

### Task 4: Backend FastAPI Foundation

**Files:**
- Create: `dashboard-v2-backend/main.py`
- Create: `dashboard-v2-backend/requirements.txt`
- Create: `dashboard-v2-backend/config.py`
- Create: `dashboard-v2-backend/models.py`
- Create: `dashboard-v2-backend/database.py`

- [ ] **Step 1: Create FastAPI main application**

```python
# main.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import time
from datetime import datetime
from typing import Dict, Any, List
import uvicorn

from config import settings
from models import HealthResponse, DashboardResponse, PredictionResponse

app = FastAPI(
    title="Dashboard V2 API",
    description="AI-powered analytics dashboard with predictions and recommendations",
    version="2.0.0"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure properly in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        status="healthy",
        timestamp=datetime.now().isoformat(),
        version="2.0.0",
        llm_model="qwen2.5:3b"
    )

@app.get("/api/v2/dashboard", response_model=DashboardResponse)
async def get_dashboard_data():
    """Main dashboard data endpoint"""
    start_time = time.time()

    # Mock data for initial implementation
    dashboard_data = {
        "kpis": {
            "total_deals": 150,
            "total_value": 2500000,
            "conversion_rate": 0.23,
            "avg_deal_size": 16667
        },
        "pipelines": [
            {"name": "Comercial SZS", "deals": 45, "value": 750000},
            {"name": "Vendas Spot", "deals": 32, "value": 560000},
            {"name": "Marketplace", "deals": 28, "value": 420000},
            {"name": "Comercial Decor", "deals": 45, "value": 770000}
        ],
        "recent_predictions": [],
        "top_recommendations": []
    }

    processing_time = (time.time() - start_time) * 1000

    return DashboardResponse(
        timestamp=datetime.now().isoformat(),
        version="2.0.0",
        data=dashboard_data,
        metadata={
            "processing_time_ms": round(processing_time, 2),
            "model_version": "qwen2.5:3b-20260313",
            "confidence": 0.95
        }
    )

@app.get("/api/v2/predictions/{deal_id}")
async def get_deal_prediction(deal_id: int):
    """Get AI prediction for specific deal"""
    # Mock prediction for initial implementation
    return PredictionResponse(
        deal_id=deal_id,
        close_probability=0.78,
        confidence_interval=[0.65, 0.91],
        predicted_close_date="2026-04-15",
        factors=[
            {"factor": "deal_value", "impact": 0.3, "description": "High value deal"},
            {"factor": "stage_duration", "impact": -0.1, "description": "Slightly long in current stage"},
            {"factor": "owner_performance", "impact": 0.2, "description": "Owner has strong close rate"}
        ],
        recommendations=[
            "Schedule follow-up call within 3 days",
            "Request decision timeline from prospect",
            "Prepare proposal with discount options"
        ]
    )

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=5050)
```

- [ ] **Step 2: Create Pydantic models**

```python
# models.py
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from datetime import datetime

class HealthResponse(BaseModel):
    status: str
    timestamp: str
    version: str
    llm_model: str

class DashboardResponse(BaseModel):
    timestamp: str
    version: str
    data: Dict[str, Any]
    metadata: Dict[str, Any]

class PredictionFactor(BaseModel):
    factor: str
    impact: float
    description: str

class PredictionResponse(BaseModel):
    deal_id: int
    close_probability: float
    confidence_interval: List[float]
    predicted_close_date: str
    factors: List[PredictionFactor]
    recommendations: List[str]

class RecommendationResponse(BaseModel):
    id: str
    title: str
    description: str
    priority: str  # "high", "medium", "low"
    category: str  # "contact", "deal", "process"
    action_type: str
    reasoning: str
    estimated_impact: float
    estimated_effort: int  # 1-5 scale
```

- [ ] **Step 3: Create configuration**

```python
# config.py
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    # API Configuration
    api_title: str = "Dashboard V2 API"
    api_version: str = "2.0.0"

    # Database
    database_url: str = "sqlite:///./dashboard_v2.db"

    # Pipedrive API
    pipedrive_api_key: Optional[str] = None
    pipedrive_company_domain: Optional[str] = None

    # Ollama Configuration
    ollama_host: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:3b"

    # Cache Settings
    cache_ttl_seconds: int = 300

    # ML Settings
    prediction_confidence_threshold: float = 0.7

    class Config:
        env_file = ".env"

settings = Settings()
```

- [ ] **Step 4: Create requirements.txt**

```txt
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
pydantic-settings==2.1.0
sqlalchemy==2.0.23
sqlite3
pandas==2.1.4
scikit-learn==1.3.2
requests==2.31.0
httpx==0.25.2
python-multipart==0.0.6
ollama==0.1.7
numpy==1.24.4
python-dateutil==2.8.2
```

- [ ] **Step 5: Create database configuration**

```python
# database.py
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime

from config import settings

# Database setup
engine = create_engine(settings.database_url, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Database Models
class Deal(Base):
    __tablename__ = "deals"

    id = Column(Integer, primary_key=True, index=True)
    pipedrive_id = Column(Integer, unique=True, index=True)
    title = Column(String, index=True)
    value = Column(Float)
    stage = Column(String)
    pipeline = Column(String)
    owner_name = Column(String)
    created_date = Column(DateTime, default=datetime.utcnow)
    updated_date = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    status = Column(String)  # open, won, lost
    close_date = Column(DateTime, nullable=True)
    activities_count = Column(Integer, default=0)
    notes_count = Column(Integer, default=0)
    raw_data = Column(JSON)

class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    deal_id = Column(Integer, index=True)
    close_probability = Column(Float)
    confidence_score = Column(Float)
    predicted_close_date = Column(DateTime)
    model_version = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    factors = Column(JSON)  # Store prediction factors as JSON

class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    deal_id = Column(Integer, index=True, nullable=True)
    title = Column(String)
    description = Column(Text)
    category = Column(String)  # contact, deal, process
    priority = Column(String)  # high, medium, low
    reasoning = Column(Text)
    estimated_impact = Column(Float)
    estimated_effort = Column(Integer)
    status = Column(String, default="active")  # active, completed, dismissed
    created_at = Column(DateTime, default=datetime.utcnow)

# Create tables
Base.metadata.create_all(bind=engine)

# Dependency for database sessions
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

- [ ] **Step 6: Commit backend foundation**

```bash
git add dashboard-v2-backend/
git commit -m "feat: create FastAPI backend foundation with database models"
```

## Chunk 3: Automated Deployment System

### Task 5: Local to VPS Deployment Automation

**Files:**
- Create: `deployment/deploy.sh`
- Create: `deployment/build_and_deploy.sh`
- Create: `deployment/sync_code.sh`
- Create: `deployment/restart_services.sh`
- Create: `deployment/.env.production`

- [ ] **Step 1: Create master deployment script**

```bash
#!/bin/bash
# deploy.sh - Complete automated deployment
set -e

source ../vps-setup/config.env

echo "🚀 Starting automated deployment to Dashboard V2 VPS..."

# Step 1: Build React frontend
echo "📦 Building React frontend..."
cd ../dashboard-v2-frontend
npm run build
cd ../deployment

# Step 2: Sync code to VPS
echo "📤 Syncing code to VPS..."
bash sync_code.sh

# Step 3: Update dependencies on VPS
echo "📋 Updating VPS dependencies..."
ssh $VPS_USER@$VPS_IP "cd /opt/dashboard-v2 && source venv/bin/activate && pip install -r requirements.txt"

# Step 4: Restart services
echo "🔄 Restarting services..."
bash restart_services.sh

# Step 5: Test deployment
echo "🧪 Testing deployment..."
sleep 10
curl -f http://$VPS_IP:5050/health || (echo "❌ Health check failed" && exit 1)

echo "✅ Deployment completed successfully!"
echo "🌐 Dashboard V2 available at: http://$VPS_IP:5050"
```

- [ ] **Step 2: Create code synchronization script**

```bash
#!/bin/bash
# sync_code.sh - Sync all code to VPS
set -e

source ../vps-setup/config.env

echo "📤 Syncing code to VPS..."

# Create deployment directory on VPS
ssh $VPS_USER@$VPS_IP "mkdir -p /opt/dashboard-v2/frontend /opt/dashboard-v2/backend"

# Sync backend code
echo "  📤 Backend files..."
rsync -avz --delete \
  --exclude="__pycache__" \
  --exclude="*.pyc" \
  --exclude=".env" \
  ../dashboard-v2-backend/ \
  $VPS_USER@$VPS_IP:/opt/dashboard-v2/backend/

# Sync frontend build
echo "  📤 Frontend build..."
rsync -avz --delete \
  ../dashboard-v2-frontend/dist/ \
  $VPS_USER@$VPS_IP:/opt/dashboard-v2/frontend/

# Sync production config
echo "  📤 Production config..."
scp .env.production $VPS_USER@$VPS_IP:/opt/dashboard-v2/backend/.env

# Update systemd service to point to backend directory
ssh $VPS_USER@$VPS_IP "sed -i 's|WorkingDirectory=.*|WorkingDirectory=/opt/dashboard-v2/backend|' /etc/systemd/system/dashboard-v2.service"
ssh $VPS_USER@$VPS_IP "sed -i 's|ExecStart=.*|ExecStart=/opt/dashboard-v2/venv/bin/uvicorn main:app --host 0.0.0.0 --port 5050|' /etc/systemd/system/dashboard-v2.service"

echo "✅ Code sync completed"
```

- [ ] **Step 3: Create service restart script**

```bash
#!/bin/bash
# restart_services.sh - Restart all services on VPS
set -e

source ../vps-setup/config.env

echo "🔄 Restarting services on VPS..."

ssh $VPS_USER@$VPS_IP << 'EOF'
# Reload systemd configuration
systemctl daemon-reload

# Restart Dashboard V2 service
systemctl stop dashboard-v2 || true
systemctl start dashboard-v2
systemctl enable dashboard-v2

# Check service status
sleep 5
systemctl status dashboard-v2 --no-pager

# Restart nginx if configured
systemctl restart nginx || true

echo "✅ All services restarted successfully"
EOF
```

- [ ] **Step 4: Create production environment config**

```bash
# .env.production
# Dashboard V2 Production Configuration

# API Configuration
API_TITLE="Dashboard V2 API"
API_VERSION="2.0.0"

# Database
DATABASE_URL="sqlite:///./dashboard_v2.db"

# Pipedrive API (use same as V1)
PIPEDRIVE_API_KEY=""  # Will be filled during deployment
PIPEDRIVE_COMPANY_DOMAIN=""

# Ollama Configuration
OLLAMA_HOST="http://localhost:11434"
OLLAMA_MODEL="qwen2.5:3b"

# Cache Settings
CACHE_TTL_SECONDS=300

# ML Settings
PREDICTION_CONFIDENCE_THRESHOLD=0.7

# Production Settings
DEBUG=false
LOG_LEVEL="INFO"
```

- [ ] **Step 5: Create build and deploy wrapper**

```bash
#!/bin/bash
# build_and_deploy.sh - Complete build and deployment
set -e

echo "🏗️  Building and deploying Dashboard V2..."

# Ensure we're in the right directory
cd "$(dirname "$0")"

# Source configuration
source ../vps-setup/config.env

# Check VPS connectivity
echo "🔍 Checking VPS connectivity..."
if ! ssh -o ConnectTimeout=10 $VPS_USER@$VPS_IP "echo 'VPS reachable'"; then
    echo "❌ Cannot connect to VPS. Please check configuration."
    exit 1
fi

# Run full deployment
bash deploy.sh

echo "✅ Build and deployment completed successfully!"
```

- [ ] **Step 6: Commit deployment automation**

```bash
git add deployment/
git commit -m "feat: add complete automated deployment system"
```

### Task 6: SSH Tunnel Automation for V2

**Files:**
- Create: `deployment/create_ssh_tunnel_v2.sh`
- Create: `deployment/tunnel_manager.sh`
- Create: `deployment/compare_urls.sh`

- [ ] **Step 1: Create V2 SSH tunnel script**

```bash
#!/bin/bash
# create_ssh_tunnel_v2.sh - SSH tunnel for Dashboard V2
set -e

source ../vps-setup/config.env

echo "🌐 Creating SSH tunnel for Dashboard V2..."

# Kill existing V2 tunnels
pkill -f "ssh.*serveo.*$VPS_IP:5050" 2>/dev/null || true
sleep 2

# Check if Dashboard V2 API is running
echo "🔍 Checking Dashboard V2 API status..."
if ! ssh $VPS_USER@$VPS_IP "curl -s -f localhost:5050/health >/dev/null"; then
    echo "❌ Dashboard V2 API not running on VPS"
    echo "   Run deployment first: bash build_and_deploy.sh"
    exit 1
fi

echo "📡 Establishing SSH tunnel via Serveo.net..."
ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=60 \
    -R 80:$VPS_IP:5050 serveo.net 2>&1 | tee /tmp/ssh_tunnel_v2.log &

# Wait for tunnel establishment
sleep 15

# Extract tunnel URL
TUNNEL_URL=$(grep -oE "https://[a-zA-Z0-9.-]+\.serveousercontent\.com" /tmp/ssh_tunnel_v2.log | tail -1)

if [ -n "$TUNNEL_URL" ]; then
    echo "✅ Dashboard V2 tunnel created successfully!"
    echo "🌐 V2 Public URL: $TUNNEL_URL"

    # Test connectivity
    sleep 5
    if curl -s -m 15 "$TUNNEL_URL/health" >/dev/null; then
        echo "✅ Public connectivity confirmed"
        echo "📊 V2 Endpoints available:"
        echo "   • $TUNNEL_URL/health"
        echo "   • $TUNNEL_URL/api/v2/dashboard"
        echo "   • $TUNNEL_URL/api/v2/predictions/1"

        # Save URL for comparison script
        echo "$TUNNEL_URL" > /tmp/dashboard_v2_url.txt

    else
        echo "⚠️  Tunnel created but public connectivity pending"
    fi
else
    echo "❌ Could not extract tunnel URL"
    cat /tmp/ssh_tunnel_v2.log
fi

echo ""
echo "⚙️  Monitor tunnel: tail -f /tmp/ssh_tunnel_v2.log"
echo "🛑 Stop tunnel: pkill -f 'ssh.*serveo.*$VPS_IP:5050'"
```

- [ ] **Step 2: Create tunnel management script**

```bash
#!/bin/bash
# tunnel_manager.sh - Manage both V1 and V2 tunnels
set -e

case "$1" in
    "start-v1")
        echo "🔄 Starting V1 tunnel..."
        bash /home/luiz/create_ssh_tunnel_enhanced.sh
        ;;
    "start-v2")
        echo "🔄 Starting V2 tunnel..."
        bash create_ssh_tunnel_v2.sh
        ;;
    "start-both")
        echo "🔄 Starting both tunnels..."
        bash /home/luiz/create_ssh_tunnel_enhanced.sh &
        sleep 5
        bash create_ssh_tunnel_v2.sh &
        wait
        ;;
    "stop-all")
        echo "🛑 Stopping all tunnels..."
        pkill -f "ssh.*serveo" 2>/dev/null || true
        echo "✅ All tunnels stopped"
        ;;
    "status")
        echo "📊 Tunnel Status:"
        if pgrep -f "ssh.*serveo.*localhost:5051" >/dev/null; then
            echo "  ✅ V1 tunnel active"
        else
            echo "  ❌ V1 tunnel inactive"
        fi

        if pgrep -f "ssh.*serveo.*$VPS_IP:5050" >/dev/null; then
            echo "  ✅ V2 tunnel active"
        else
            echo "  ❌ V2 tunnel inactive"
        fi
        ;;
    *)
        echo "Usage: $0 {start-v1|start-v2|start-both|stop-all|status}"
        exit 1
        ;;
esac
```

- [ ] **Step 3: Create URL comparison script**

```bash
#!/bin/bash
# compare_urls.sh - Display V1 vs V2 URLs for easy comparison
set -e

echo "🔗 Dashboard V1 vs V2 - URL Comparison"
echo "========================================"

# Get V1 URL (from existing script)
V1_URL=""
if [ -f "/tmp/ssh_tunnel.log" ]; then
    V1_URL=$(grep -oE "https://[a-zA-Z0-9.-]+\.serveousercontent\.com" /tmp/ssh_tunnel.log | tail -1)
fi

# Get V2 URL
V2_URL=""
if [ -f "/tmp/dashboard_v2_url.txt" ]; then
    V2_URL=$(cat /tmp/dashboard_v2_url.txt)
fi

# Display comparison
echo ""
echo "📊 DASHBOARD V1 (Current):"
if [ -n "$V1_URL" ]; then
    echo "  🌐 URL: $V1_URL"
    echo "  📋 Endpoints:"
    echo "     • $V1_URL/health"
    echo "     • $V1_URL/worst-cases"
    echo "     • $V1_URL/dashboard/alertas/worst-cases"
else
    echo "  ❌ V1 tunnel not active"
fi

echo ""
echo "🚀 DASHBOARD V2 (New):"
if [ -n "$V2_URL" ]; then
    echo "  🌐 URL: $V2_URL"
    echo "  📋 Endpoints:"
    echo "     • $V2_URL/health"
    echo "     • $V2_URL/api/v2/dashboard"
    echo "     • $V2_URL/api/v2/predictions/1"
else
    echo "  ❌ V2 tunnel not active"
fi

echo ""
echo "🎯 SIDE-BY-SIDE COMPARISON:"
if [ -n "$V1_URL" ] && [ -n "$V2_URL" ]; then
    echo "  Open both URLs in different tabs for comparison:"
    echo "  V1: $V1_URL"
    echo "  V2: $V2_URL"
else
    echo "  Start both tunnels first: bash tunnel_manager.sh start-both"
fi

echo ""
echo "⚙️  Tunnel Management:"
echo "  📊 Status: bash tunnel_manager.sh status"
echo "  🔄 Start both: bash tunnel_manager.sh start-both"
echo "  🛑 Stop all: bash tunnel_manager.sh stop-all"
```

- [ ] **Step 4: Test tunnel automation**

```bash
# Test V2 tunnel creation (dry run)
echo "Testing tunnel script syntax..."
bash -n create_ssh_tunnel_v2.sh
echo "✅ Syntax check passed"
```

- [ ] **Step 5: Commit tunnel automation**

```bash
git add deployment/create_ssh_tunnel_v2.sh deployment/tunnel_manager.sh deployment/compare_urls.sh
git commit -m "feat: add SSH tunnel automation for V2 with comparison tools"
```

## Chunk 4: Core UI Components

### Task 7: Shadcn/ui Component Setup

**Files:**
- Create: `dashboard-v2-frontend/components.json`
- Create: `dashboard-v2-frontend/src/components/ui/button.tsx`
- Create: `dashboard-v2-frontend/src/components/ui/card.tsx`
- Create: `dashboard-v2-frontend/src/components/ui/tabs.tsx`
- Create: `dashboard-v2-frontend/src/lib/utils.ts`

- [ ] **Step 1: Initialize Shadcn/ui**

```bash
cd dashboard-v2-frontend
npx shadcn-ui@latest init
```

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.js",
    "css": "src/index.css",
    "baseColor": "slate",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

- [ ] **Step 2: Install core UI components**

```bash
npx shadcn-ui@latest add button card tabs separator badge progress
```

- [ ] **Step 3: Create utils library**

```typescript
// src/lib/utils.ts
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwindcss-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatPercent(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 1,
  }).format(value)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(value)
}
```

- [ ] **Step 4: Create layout components**

```typescript
// src/components/layout/Sidebar.tsx
import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  TrendingUp,
  Lightbulb,
  GitCompare,
  Settings
} from 'lucide-react'

const navigation = [
  { name: 'Overview', href: '/', icon: LayoutDashboard },
  { name: 'Predições', href: '/predictions', icon: TrendingUp },
  { name: 'Recomendações', href: '/recommendations', icon: Lightbulb },
  { name: 'Comparar c/ V1', href: '/comparison', icon: GitCompare },
  { name: 'Configurações', href: '/settings', icon: Settings },
]

export default function Sidebar() {
  const location = useLocation()

  return (
    <div className="flex h-full w-64 flex-col bg-card border-r">
      {/* Logo */}
      <div className="flex h-16 items-center px-6">
        <h1 className="text-xl font-bold">Dashboard V2</h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                'group flex items-center rounded-md px-3 py-2 text-sm font-medium'
              )}
            >
              <item.icon
                className={cn(
                  'mr-3 h-5 w-5',
                  isActive ? 'text-primary-foreground' : 'text-muted-foreground'
                )}
              />
              {item.name}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
```

- [ ] **Step 5: Create header component**

```typescript
// src/components/layout/Header.tsx
import React from 'react'
import { Button } from '@/components/ui/button'
import { Moon, Sun, ExternalLink } from 'lucide-react'

interface HeaderProps {
  title: string
  subtitle?: string
}

export default function Header({ title, subtitle }: HeaderProps) {
  const [isDark, setIsDark] = React.useState(false)

  const toggleTheme = () => {
    setIsDark(!isDark)
    document.documentElement.classList.toggle('dark')
  }

  return (
    <div className="border-b bg-background px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && (
            <p className="text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open('http://187.77.237.110', '_blank')}
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            Ver V1
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
          >
            {isDark ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Commit UI components**

```bash
git add src/components/ src/lib/ components.json
git commit -m "feat: setup Shadcn/ui components with layout foundation"
```

### Task 8: Dashboard Layout and KPI Cards

**Files:**
- Create: `dashboard-v2-frontend/src/components/dashboard/KPICard.tsx`
- Create: `dashboard-v2-frontend/src/components/dashboard/MetricsGrid.tsx`
- Create: `dashboard-v2-frontend/src/pages/Dashboard.tsx`
- Create: `dashboard-v2-frontend/src/hooks/useDashboardData.ts`

- [ ] **Step 1: Create KPI card component**

```typescript
// src/components/dashboard/KPICard.tsx
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils'

interface KPICardProps {
  title: string
  value: number | string
  change?: number
  changeType?: 'increase' | 'decrease'
  format?: 'currency' | 'number' | 'percent'
  icon?: React.ReactNode
  description?: string
}

export default function KPICard({
  title,
  value,
  change,
  changeType,
  format = 'number',
  icon,
  description
}: KPICardProps) {
  const formatValue = (val: number | string) => {
    if (typeof val === 'string') return val

    switch (format) {
      case 'currency':
        return formatCurrency(val)
      case 'percent':
        return formatPercent(val)
      default:
        return formatNumber(val)
    }
  }

  const getTrendIcon = () => {
    if (!change) return null
    return changeType === 'increase'
      ? <TrendingUp className="h-4 w-4" />
      : <TrendingDown className="h-4 w-4" />
  }

  const getTrendColor = () => {
    if (!change) return ''
    return changeType === 'increase' ? 'text-green-600' : 'text-red-600'
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{formatValue(value)}</div>
        {change && (
          <div className={`flex items-center pt-1 ${getTrendColor()}`}>
            {getTrendIcon()}
            <span className="text-xs ml-1">
              {change > 0 ? '+' : ''}{change}%
            </span>
          </div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 2: Create metrics grid component**

```typescript
// src/components/dashboard/MetricsGrid.tsx
import React from 'react'
import KPICard from './KPICard'
import { DollarSign, Users, TrendingUp, Target } from 'lucide-react'

interface DashboardKPIs {
  total_deals: number
  total_value: number
  conversion_rate: number
  avg_deal_size: number
}

interface MetricsGridProps {
  kpis: DashboardKPIs
  loading?: boolean
}

export default function MetricsGrid({ kpis, loading }: MetricsGridProps) {
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[120px] bg-muted animate-pulse rounded-lg" />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <KPICard
        title="Total de Deals"
        value={kpis.total_deals}
        format="number"
        icon={<Users className="h-4 w-4 text-muted-foreground" />}
        description="Deals ativos no pipeline"
      />

      <KPICard
        title="Valor Total"
        value={kpis.total_value}
        format="currency"
        change={12.5}
        changeType="increase"
        icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
        description="Valor total em negociação"
      />

      <KPICard
        title="Taxa de Conversão"
        value={kpis.conversion_rate}
        format="percent"
        change={-2.1}
        changeType="decrease"
        icon={<Target className="h-4 w-4 text-muted-foreground" />}
        description="Deals fechados vs total"
      />

      <KPICard
        title="Ticket Médio"
        value={kpis.avg_deal_size}
        format="currency"
        change={8.3}
        changeType="increase"
        icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
        description="Valor médio por deal"
      />
    </div>
  )
}
```

- [ ] **Step 3: Create dashboard data hook**

```typescript
// src/hooks/useDashboardData.ts
import { useState, useEffect } from 'react'
import axios from 'axios'

interface DashboardData {
  kpis: {
    total_deals: number
    total_value: number
    conversion_rate: number
    avg_deal_size: number
  }
  pipelines: Array<{
    name: string
    deals: number
    value: number
  }>
  recent_predictions: any[]
  top_recommendations: any[]
}

interface DashboardResponse {
  timestamp: string
  version: string
  data: DashboardData
  metadata: {
    processing_time_ms: number
    model_version: string
    confidence: number
  }
}

export function useDashboardData() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [metadata, setMetadata] = useState<any>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Try localhost first (development), fallback to production URL
      const baseUrl = window.location.hostname === 'localhost'
        ? 'http://localhost:5050'
        : '/api'

      const response = await axios.get<DashboardResponse>(`${baseUrl}/api/v2/dashboard`)

      setData(response.data.data)
      setMetadata(response.data.metadata)
    } catch (err) {
      console.error('Dashboard data fetch error:', err)
      setError('Failed to load dashboard data')

      // Mock data fallback for development
      setData({
        kpis: {
          total_deals: 150,
          total_value: 2500000,
          conversion_rate: 0.23,
          avg_deal_size: 16667
        },
        pipelines: [
          { name: 'Comercial SZS', deals: 45, value: 750000 },
          { name: 'Vendas Spot', deals: 32, value: 560000 },
          { name: 'Marketplace', deals: 28, value: 420000 },
          { name: 'Comercial Decor', deals: 45, value: 770000 }
        ],
        recent_predictions: [],
        top_recommendations: []
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  return {
    data,
    loading,
    error,
    metadata,
    refetch: fetchData
  }
}
```

- [ ] **Step 4: Create main dashboard page**

```typescript
// src/pages/Dashboard.tsx
import React from 'react'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import MetricsGrid from '@/components/dashboard/MetricsGrid'
import { useDashboardData } from '@/hooks/useDashboardData'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default function Dashboard() {
  const { data, loading, error, metadata } = useDashboardData()

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          title="Dashboard V2"
          subtitle="Analytics com IA Avançada e Predições"
        />

        <main className="flex-1 overflow-y-auto p-6">
          {/* Performance Badge */}
          {metadata && (
            <div className="mb-4 flex items-center gap-2">
              <Badge variant="outline">
                ⚡ {metadata.processing_time_ms}ms
              </Badge>
              <Badge variant="outline">
                🤖 {metadata.model_version}
              </Badge>
              <Badge variant="outline">
                📊 Confidence: {Math.round(metadata.confidence * 100)}%
              </Badge>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="mb-6 p-4 border border-destructive/50 rounded-lg bg-destructive/10">
              <p className="text-sm text-destructive">
                ⚠️ {error} - Showing mock data for development
              </p>
            </div>
          )}

          {/* KPI Grid */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-4">Métricas Principais</h2>
            <MetricsGrid kpis={data?.kpis || {
              total_deals: 0,
              total_value: 0,
              conversion_rate: 0,
              avg_deal_size: 0
            }} loading={loading} />
          </div>

          {/* Pipeline Overview */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Pipelines Overview</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-4 bg-muted animate-pulse rounded" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data?.pipelines.map((pipeline, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="text-sm font-medium">{pipeline.name}</span>
                        <div className="text-right">
                          <div className="text-sm font-bold">
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            }).format(pipeline.value)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {pipeline.deals} deals
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>🚀 V2 New Features</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">🎯 AI Predictions</span>
                    <Badge>Coming Soon</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">💡 Smart Recommendations</span>
                    <Badge>Coming Soon</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">📊 Interactive Charts</span>
                    <Badge>In Progress</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">🌙 Dark Theme</span>
                    <Badge variant="secondary">Ready</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Update App.tsx with new layout**

```typescript
// src/App.tsx - Update with Sidebar layout
import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './index.css'
import Dashboard from './pages/Dashboard'

// Placeholder pages
const Predictions = () => <div className="p-6">Predictions Page - Coming Soon</div>
const Recommendations = () => <div className="p-6">Recommendations Page - Coming Soon</div>
const Comparison = () => <div className="p-6">V1 vs V2 Comparison - Coming Soon</div>

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background font-sans antialiased">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/recommendations" element={<Recommendations />} />
          <Route path="/comparison" element={<Comparison />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
```

- [ ] **Step 6: Commit dashboard layout**

```bash
git add src/
git commit -m "feat: implement dashboard layout with KPI cards and data fetching"
```

## Chunk 5: AI Integration and ML Pipeline

### Task 9: Ollama Integration and Prediction Engine

**Files:**
- Create: `dashboard-v2-backend/ai_service.py`
- Create: `dashboard-v2-backend/ml_pipeline.py`
- Create: `dashboard-v2-backend/prediction_models.py`
- Create: `dashboard-v2-backend/data_collector.py`

- [ ] **Step 1: Create Ollama AI service**

```python
# ai_service.py
import requests
import json
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
import logging

from config import settings

logger = logging.getLogger(__name__)

class OllamaService:
    def __init__(self):
        self.base_url = settings.ollama_host
        self.model = settings.ollama_model

    async def generate_response(self, prompt: str, temperature: float = 0.7) -> str:
        """Generate response from Ollama model"""
        try:
            response = requests.post(
                f"{self.base_url}/api/generate",
                json={
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {
                        "temperature": temperature,
                        "top_p": 0.9,
                        "num_predict": 500
                    }
                },
                timeout=30
            )

            if response.status_code == 200:
                result = response.json()
                return result.get("response", "")
            else:
                logger.error(f"Ollama API error: {response.status_code}")
                return "Error generating response"

        except Exception as e:
            logger.error(f"Ollama service error: {e}")
            return "Service temporarily unavailable"

    async def analyze_deal_prediction(self, deal_data: Dict[str, Any]) -> Dict[str, Any]:
        """Generate AI analysis for deal prediction"""
        prompt = f"""
        Analise este deal e forneça uma predição estruturada:

        Deal: {deal_data.get('title', 'N/A')}
        Valor: R$ {deal_data.get('value', 0):,.2f}
        Estágio: {deal_data.get('stage', 'N/A')}
        Pipeline: {deal_data.get('pipeline', 'N/A')}
        Responsável: {deal_data.get('owner_name', 'N/A')}
        Dias no estágio atual: {deal_data.get('days_in_stage', 0)}
        Atividades: {deal_data.get('activities_count', 0)}

        Forneça uma análise em formato JSON com:
        1. close_probability (0.0-1.0)
        2. confidence_score (0.0-1.0)
        3. key_factors (lista de fatores importantes)
        4. recommendations (lista de 3 ações recomendadas)
        5. predicted_close_date (YYYY-MM-DD)
        6. risk_level (low/medium/high)

        Responda apenas com JSON válido:
        """

        try:
            response = await self.generate_response(prompt, temperature=0.3)
            # Try to parse JSON response
            import re
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                return json.loads(json_match.group())
            else:
                # Fallback structured response
                return {
                    "close_probability": 0.75,
                    "confidence_score": 0.8,
                    "key_factors": ["High deal value", "Experienced owner", "Active engagement"],
                    "recommendations": [
                        "Schedule follow-up call within 48 hours",
                        "Send proposal with next steps",
                        "Confirm budget and timeline"
                    ],
                    "predicted_close_date": (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d"),
                    "risk_level": "medium"
                }
        except Exception as e:
            logger.error(f"Deal prediction error: {e}")
            return {
                "close_probability": 0.5,
                "confidence_score": 0.6,
                "key_factors": ["Analysis pending"],
                "recommendations": ["Contact client for update"],
                "predicted_close_date": (datetime.now() + timedelta(days=45)).strftime("%Y-%m-%d"),
                "risk_level": "medium"
            }

    async def generate_smart_recommendations(self, deals_data: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Generate smart recommendations based on pipeline analysis"""

        # Analyze deals data to find patterns
        stalled_deals = [d for d in deals_data if d.get('days_in_stage', 0) > 30]
        high_value_deals = [d for d in deals_data if d.get('value', 0) > 50000]

        recommendations = []

        # Stalled deals recommendations
        if stalled_deals:
            for deal in stalled_deals[:3]:  # Top 3 stalled deals
                recommendations.append({
                    "id": f"stalled_{deal.get('id')}",
                    "title": f"Deal estagnado: {deal.get('title', 'N/A')[:30]}...",
                    "description": f"Deal parado há {deal.get('days_in_stage')} dias no estágio {deal.get('stage')}",
                    "priority": "high",
                    "category": "deal",
                    "action_type": "follow_up",
                    "reasoning": "Deals parados por mais de 30 dias têm 40% menos chance de fechamento",
                    "estimated_impact": 0.8,
                    "estimated_effort": 2
                })

        # High value deals recommendations
        if high_value_deals:
            for deal in high_value_deals[:2]:
                recommendations.append({
                    "id": f"high_value_{deal.get('id')}",
                    "title": f"Deal alto valor: {deal.get('title', 'N/A')[:30]}...",
                    "description": f"Deal de R$ {deal.get('value', 0):,.0f} precisa de atenção especial",
                    "priority": "medium",
                    "category": "deal",
                    "action_type": "escalate",
                    "reasoning": "Deals acima de R$ 50k requerem acompanhamento mais próximo",
                    "estimated_impact": 0.9,
                    "estimated_effort": 3
                })

        return recommendations[:5]  # Return top 5 recommendations

# Global instance
ollama_service = OllamaService()
```

- [ ] **Step 2: Create ML pipeline for predictions**

```python
# ml_pipeline.py
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier, GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import accuracy_score, mean_squared_error
import joblib
import logging
from typing import Dict, List, Any, Tuple
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

class MLPipeline:
    def __init__(self):
        self.close_probability_model = None
        self.deal_score_model = None
        self.label_encoders = {}
        self.scaler = StandardScaler()
        self.is_trained = False

    def prepare_features(self, deals_data: List[Dict[str, Any]]) -> pd.DataFrame:
        """Convert deals data to ML features"""
        if not deals_data:
            return pd.DataFrame()

        df = pd.DataFrame(deals_data)

        # Basic features
        features = pd.DataFrame()
        features['deal_value'] = df['value'].fillna(0)
        features['activities_count'] = df['activities_count'].fillna(0)
        features['notes_count'] = df['notes_count'].fillna(0)
        features['days_in_stage'] = df.get('days_in_stage', 0)

        # Categorical features (encoded)
        categorical_cols = ['stage', 'pipeline', 'owner_name']
        for col in categorical_cols:
            if col in df.columns:
                if col not in self.label_encoders:
                    self.label_encoders[col] = LabelEncoder()
                    # Fit with current data
                    valid_values = df[col].dropna().unique()
                    if len(valid_values) > 0:
                        self.label_encoders[col].fit(valid_values)

                # Transform values
                encoded_values = []
                for value in df[col].fillna('unknown'):
                    try:
                        encoded_values.append(self.label_encoders[col].transform([value])[0])
                    except ValueError:
                        # Handle unseen categories
                        encoded_values.append(0)

                features[f'{col}_encoded'] = encoded_values

        # Derived features
        features['value_per_activity'] = features['deal_value'] / (features['activities_count'] + 1)
        features['engagement_score'] = (features['activities_count'] + features['notes_count']) / (features['days_in_stage'] + 1)

        # Date features if available
        if 'created_date' in df.columns:
            created_dates = pd.to_datetime(df['created_date'], errors='coerce')
            features['deal_age_days'] = (datetime.now() - created_dates).dt.days
            features['created_month'] = created_dates.dt.month
            features['created_weekday'] = created_dates.dt.dayofweek

        return features.fillna(0)

    def train_models(self, deals_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Train ML models on historical data"""
        try:
            logger.info("Starting ML model training...")

            if len(deals_data) < 50:
                logger.warning("Insufficient data for training. Need at least 50 deals.")
                return {"success": False, "error": "Insufficient training data"}

            # Prepare features
            features_df = self.prepare_features(deals_data)

            if features_df.empty:
                return {"success": False, "error": "No valid features extracted"}

            # Create targets
            df = pd.DataFrame(deals_data)

            # Close probability target (binary: won vs not won)
            close_target = (df['status'] == 'won').astype(int)

            # Deal score target (combination of value and success probability)
            deal_scores = []
            for _, row in df.iterrows():
                score = 0
                if row.get('status') == 'won':
                    score = min(100, row.get('value', 0) / 1000)  # Scale by value
                elif row.get('status') == 'lost':
                    score = 0
                else:
                    # Open deals - estimate based on stage and activities
                    score = min(80, (row.get('activities_count', 0) * 5) + (row.get('value', 0) / 2000))
                deal_scores.append(score)

            # Split data
            X_train, X_test, y_close_train, y_close_test, y_score_train, y_score_test = train_test_split(
                features_df, close_target, deal_scores, test_size=0.2, random_state=42
            )

            # Scale features
            X_train_scaled = self.scaler.fit_transform(X_train)
            X_test_scaled = self.scaler.transform(X_test)

            # Train close probability model
            self.close_probability_model = RandomForestClassifier(
                n_estimators=100,
                random_state=42,
                max_depth=10
            )
            self.close_probability_model.fit(X_train_scaled, y_close_train)

            # Train deal score model
            self.deal_score_model = GradientBoostingRegressor(
                n_estimators=100,
                random_state=42,
                max_depth=6
            )
            self.deal_score_model.fit(X_train_scaled, y_score_train)

            # Evaluate models
            close_pred = self.close_probability_model.predict(X_test_scaled)
            score_pred = self.deal_score_model.predict(X_test_scaled)

            close_accuracy = accuracy_score(y_close_test, close_pred)
            score_mse = mean_squared_error(y_score_test, score_pred)

            self.is_trained = True

            # Save models
            self.save_models()

            logger.info(f"ML training completed. Close accuracy: {close_accuracy:.3f}, Score MSE: {score_mse:.3f}")

            return {
                "success": True,
                "close_accuracy": close_accuracy,
                "score_mse": score_mse,
                "training_samples": len(X_train),
                "features_count": len(features_df.columns)
            }

        except Exception as e:
            logger.error(f"ML training error: {e}")
            return {"success": False, "error": str(e)}

    def predict_deal(self, deal_data: Dict[str, Any]) -> Dict[str, Any]:
        """Make prediction for a single deal"""
        if not self.is_trained:
            # Load saved models
            if not self.load_models():
                return {
                    "close_probability": 0.5,
                    "deal_score": 50,
                    "confidence": 0.3,
                    "error": "Models not trained"
                }

        try:
            # Prepare features
            features_df = self.prepare_features([deal_data])

            if features_df.empty:
                return {
                    "close_probability": 0.5,
                    "deal_score": 50,
                    "confidence": 0.3,
                    "error": "Feature extraction failed"
                }

            # Scale features
            features_scaled = self.scaler.transform(features_df)

            # Make predictions
            close_prob = self.close_probability_model.predict_proba(features_scaled)[0][1]
            deal_score = max(0, min(100, self.deal_score_model.predict(features_scaled)[0]))

            # Calculate confidence based on feature consistency
            confidence = min(0.95, 0.7 + (deal_data.get('activities_count', 0) * 0.02))

            return {
                "close_probability": float(close_prob),
                "deal_score": float(deal_score),
                "confidence": float(confidence),
                "model_version": "rf_gb_v1"
            }

        except Exception as e:
            logger.error(f"Prediction error: {e}")
            return {
                "close_probability": 0.5,
                "deal_score": 50,
                "confidence": 0.3,
                "error": str(e)
            }

    def save_models(self):
        """Save trained models to disk"""
        try:
            joblib.dump(self.close_probability_model, 'models/close_probability_model.joblib')
            joblib.dump(self.deal_score_model, 'models/deal_score_model.joblib')
            joblib.dump(self.label_encoders, 'models/label_encoders.joblib')
            joblib.dump(self.scaler, 'models/scaler.joblib')
            logger.info("Models saved successfully")
        except Exception as e:
            logger.error(f"Error saving models: {e}")

    def load_models(self) -> bool:
        """Load trained models from disk"""
        try:
            import os
            if not os.path.exists('models/close_probability_model.joblib'):
                return False

            self.close_probability_model = joblib.load('models/close_probability_model.joblib')
            self.deal_score_model = joblib.load('models/deal_score_model.joblib')
            self.label_encoders = joblib.load('models/label_encoders.joblib')
            self.scaler = joblib.load('models/scaler.joblib')
            self.is_trained = True
            logger.info("Models loaded successfully")
            return True
        except Exception as e:
            logger.error(f"Error loading models: {e}")
            return False

# Global instance
ml_pipeline = MLPipeline()
```

- [ ] **Step 3: Create Pipedrive data collector**

```python
# data_collector.py
import requests
import time
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
import logging

from config import settings
from database import SessionLocal, Deal

logger = logging.getLogger(__name__)

class PipedriveCollector:
    def __init__(self):
        self.api_key = settings.pipedrive_api_key
        self.company_domain = settings.pipedrive_company_domain
        self.base_url = f"https://{self.company_domain}.pipedrive.com/api/v1"
        self.session = requests.Session()

    def collect_deals(self, limit: int = 500, start_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Collect deals from Pipedrive API"""
        if not self.api_key or not self.company_domain:
            logger.warning("Pipedrive credentials not configured. Using mock data.")
            return self._generate_mock_deals(limit)

        try:
            params = {
                'api_token': self.api_key,
                'limit': limit,
                'status': 'all_not_deleted'
            }

            if start_date:
                params['start_date'] = start_date

            response = self.session.get(f"{self.base_url}/deals", params=params, timeout=30)

            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    deals = data.get('data', [])
                    logger.info(f"Collected {len(deals)} deals from Pipedrive")
                    return self._process_deals_data(deals)
                else:
                    logger.error("Pipedrive API returned unsuccessful response")
                    return self._generate_mock_deals(limit)
            else:
                logger.error(f"Pipedrive API error: {response.status_code}")
                return self._generate_mock_deals(limit)

        except Exception as e:
            logger.error(f"Data collection error: {e}")
            return self._generate_mock_deals(limit)

    def _process_deals_data(self, raw_deals: List[Dict]) -> List[Dict[str, Any]]:
        """Process raw Pipedrive deals data"""
        processed_deals = []

        for deal in raw_deals:
            try:
                # Calculate days in current stage
                stage_change_time = deal.get('stage_change_time')
                days_in_stage = 0
                if stage_change_time:
                    stage_date = datetime.fromisoformat(stage_change_time.replace('Z', '+00:00'))
                    days_in_stage = (datetime.now() - stage_date.replace(tzinfo=None)).days

                processed_deal = {
                    'id': deal.get('id'),
                    'pipedrive_id': deal.get('id'),
                    'title': deal.get('title', 'Untitled Deal'),
                    'value': float(deal.get('value', 0) or 0),
                    'stage': deal.get('stage_name', 'Unknown'),
                    'pipeline': deal.get('pipeline_name', 'Unknown'),
                    'owner_name': deal.get('person_name', 'Unknown'),
                    'status': deal.get('status', 'open'),
                    'created_date': deal.get('add_time'),
                    'updated_date': deal.get('update_time'),
                    'close_date': deal.get('close_time'),
                    'days_in_stage': days_in_stage,
                    'activities_count': deal.get('activities_count', 0),
                    'notes_count': deal.get('notes_count', 0),
                    'raw_data': deal
                }

                processed_deals.append(processed_deal)

            except Exception as e:
                logger.warning(f"Error processing deal {deal.get('id', 'unknown')}: {e}")
                continue

        return processed_deals

    def _generate_mock_deals(self, limit: int) -> List[Dict[str, Any]]:
        """Generate mock deals data for development"""
        import random
        from datetime import datetime, timedelta

        pipelines = ['Comercial SZS', 'Vendas Spot', 'Marketplace', 'Comercial Decor']
        stages = ['Lead in', 'Contato Feito', 'Proposta Enviada', 'Negociação', 'Fechamento']
        owners = ['Carolina Maeda', 'João Silva', 'Maria Santos', 'Pedro Costa', 'Ana Oliveira']
        statuses = ['open', 'won', 'lost']

        mock_deals = []

        for i in range(limit):
            created_date = datetime.now() - timedelta(days=random.randint(1, 365))
            days_in_stage = random.randint(1, 60)

            # Bias toward open deals for realistic pipeline
            status = random.choices(statuses, weights=[70, 20, 10])[0]

            deal = {
                'id': 1000 + i,
                'pipedrive_id': 1000 + i,
                'title': f'Deal Exemplo {i+1}',
                'value': random.randint(5000, 200000),
                'stage': random.choice(stages),
                'pipeline': random.choice(pipelines),
                'owner_name': random.choice(owners),
                'status': status,
                'created_date': created_date.isoformat(),
                'updated_date': (created_date + timedelta(days=random.randint(0, 30))).isoformat(),
                'close_date': None if status == 'open' else (created_date + timedelta(days=random.randint(30, 90))).isoformat(),
                'days_in_stage': days_in_stage,
                'activities_count': random.randint(0, 15),
                'notes_count': random.randint(0, 8),
                'raw_data': {}
            }

            mock_deals.append(deal)

        logger.info(f"Generated {len(mock_deals)} mock deals")
        return mock_deals

    def save_to_database(self, deals_data: List[Dict[str, Any]]) -> int:
        """Save deals data to database"""
        db = SessionLocal()
        saved_count = 0

        try:
            for deal_data in deals_data:
                # Check if deal already exists
                existing_deal = db.query(Deal).filter(
                    Deal.pipedrive_id == deal_data['pipedrive_id']
                ).first()

                if existing_deal:
                    # Update existing deal
                    for key, value in deal_data.items():
                        if key != 'id' and hasattr(existing_deal, key):
                            setattr(existing_deal, key, value)
                else:
                    # Create new deal
                    deal_data.pop('id', None)  # Remove local ID
                    new_deal = Deal(**deal_data)
                    db.add(new_deal)

                saved_count += 1

            db.commit()
            logger.info(f"Saved {saved_count} deals to database")
            return saved_count

        except Exception as e:
            logger.error(f"Database save error: {e}")
            db.rollback()
            return 0
        finally:
            db.close()

    def collect_and_save(self, limit: int = 500) -> Dict[str, Any]:
        """Collect deals from API and save to database"""
        start_time = time.time()

        # Collect data
        deals_data = self.collect_deals(limit)

        if not deals_data:
            return {
                "success": False,
                "error": "No data collected",
                "processing_time": time.time() - start_time
            }

        # Save to database
        saved_count = self.save_to_database(deals_data)

        return {
            "success": True,
            "deals_collected": len(deals_data),
            "deals_saved": saved_count,
            "processing_time": round(time.time() - start_time, 2)
        }

# Global instance
pipedrive_collector = PipedriveCollector()
```

- [ ] **Step 4: Add AI endpoints to main.py**

```python
# Add these imports to main.py
from ai_service import ollama_service
from ml_pipeline import ml_pipeline
from data_collector import pipedrive_collector

# Add these endpoints to main.py (append to existing file)

@app.get("/api/v2/predictions/{deal_id}")
async def get_deal_prediction(deal_id: int):
    """Get AI prediction for specific deal"""
    start_time = time.time()

    try:
        # Get deal from database or mock data
        # For now, use mock deal data
        mock_deal = {
            "id": deal_id,
            "title": f"Deal Example {deal_id}",
            "value": 85000,
            "stage": "Proposta Enviada",
            "pipeline": "Comercial SZS",
            "owner_name": "Carolina Maeda",
            "days_in_stage": 12,
            "activities_count": 8,
            "notes_count": 3,
            "status": "open"
        }

        # Get ML prediction
        ml_prediction = ml_pipeline.predict_deal(mock_deal)

        # Get AI analysis
        ai_analysis = await ollama_service.analyze_deal_prediction(mock_deal)

        # Combine results
        prediction_result = {
            "deal_id": deal_id,
            "deal_info": {
                "title": mock_deal["title"],
                "value": mock_deal["value"],
                "stage": mock_deal["stage"]
            },
            "predictions": {
                "close_probability": ml_prediction.get("close_probability", 0.75),
                "confidence_interval": [
                    max(0, ml_prediction.get("close_probability", 0.75) - 0.15),
                    min(1, ml_prediction.get("close_probability", 0.75) + 0.15)
                ],
                "deal_score": ml_prediction.get("deal_score", 75),
                "predicted_close_date": ai_analysis.get("predicted_close_date", "2026-04-15")
            },
            "ai_insights": {
                "key_factors": ai_analysis.get("key_factors", ["High engagement", "Experienced owner"]),
                "recommendations": ai_analysis.get("recommendations", ["Follow up within 3 days"]),
                "risk_level": ai_analysis.get("risk_level", "medium")
            },
            "metadata": {
                "model_version": "qwen2.5:3b + ML ensemble",
                "confidence": ml_prediction.get("confidence", 0.8),
                "processing_time_ms": round((time.time() - start_time) * 1000, 2)
            }
        }

        return prediction_result

    except Exception as e:
        logger.error(f"Prediction endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v2/recommendations")
async def get_smart_recommendations():
    """Get smart recommendations"""
    start_time = time.time()

    try:
        # Get some sample deals for analysis
        sample_deals = pipedrive_collector.collect_deals(limit=50)

        # Generate recommendations
        recommendations = await ollama_service.generate_smart_recommendations(sample_deals)

        return {
            "timestamp": datetime.now().isoformat(),
            "recommendations": recommendations,
            "metadata": {
                "total_count": len(recommendations),
                "processing_time_ms": round((time.time() - start_time) * 1000, 2),
                "model_version": "qwen2.5:3b"
            }
        }

    except Exception as e:
        logger.error(f"Recommendations endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v2/ml/train")
async def train_ml_models():
    """Train ML models with historical data"""
    start_time = time.time()

    try:
        # Collect historical data
        historical_data = pipedrive_collector.collect_deals(limit=1000)

        # Train models
        training_result = ml_pipeline.train_models(historical_data)

        return {
            "timestamp": datetime.now().isoformat(),
            "training_result": training_result,
            "metadata": {
                "processing_time_ms": round((time.time() - start_time) * 1000, 2)
            }
        }

    except Exception as e:
        logger.error(f"ML training endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v2/data/collect")
async def collect_data():
    """Collect fresh data from Pipedrive"""
    try:
        result = pipedrive_collector.collect_and_save()
        return result
    except Exception as e:
        logger.error(f"Data collection endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
```

- [ ] **Step 5: Create models directory and update requirements**

```bash
mkdir -p dashboard-v2-backend/models
```

```txt
# Add to requirements.txt
scikit-learn==1.3.2
joblib==1.3.2
ollama==0.1.7
```

- [ ] **Step 6: Commit AI integration**

```bash
git add dashboard-v2-backend/
git commit -m "feat: implement AI service with Ollama and ML pipeline integration"
```
