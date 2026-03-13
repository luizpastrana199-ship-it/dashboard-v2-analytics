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