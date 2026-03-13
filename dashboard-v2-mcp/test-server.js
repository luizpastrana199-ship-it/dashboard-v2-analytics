// Simple test to verify MCP server functionality
import { DashboardDatabase } from './dist/lib/in-memory-database.js';
import { OllamaClient } from './dist/lib/ollama-client.js';

// Test database functionality
console.log('Testing Database...');
const db = new DashboardDatabase('./test.db');

// Test basic cache operations
db.setCache('test_key', { message: 'Hello World' }, 60);
const cached = db.getCache('test_key');
console.log('Cache test:', cached);

// Test analytics tracking
db.trackEvent('test_event', { action: 'server_test' });

// Get database stats
console.log('Database stats:', db.getStats());

// Test Ollama client (if available)
console.log('\nTesting Ollama Client...');
const ollama = new OllamaClient({
  baseUrl: 'http://localhost:11434',
  model: 'qwen2.5:1.5b',
  timeout: 30000,
  maxRetries: 2
});

try {
  const health = await ollama.healthCheck();
  console.log('Ollama health:', health);
} catch (error) {
  console.log('Ollama not available:', error.message);
}

// Cleanup
db.close();

console.log('\nMCP Server components test completed!');