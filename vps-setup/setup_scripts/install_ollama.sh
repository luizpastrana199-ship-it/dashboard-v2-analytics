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