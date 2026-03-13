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