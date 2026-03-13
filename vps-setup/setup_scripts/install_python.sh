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