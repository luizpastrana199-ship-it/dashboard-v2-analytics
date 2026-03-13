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