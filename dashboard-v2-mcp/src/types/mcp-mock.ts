// Mock MCP types to avoid dependency issues
export interface Tool {
  name: string;
  description: string;
  inputSchema: any;
}

export interface Resource {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

export interface Prompt {
  name: string;
  description: string;
  arguments: Array<{
    name: string;
    description: string;
    required: boolean;
  }>;
}