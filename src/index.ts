#!/usr/bin/env node

/**
 * BiatorbágyOn Content MCP Server
 *
 * MCP szerver a hírek és események kezeléséhez
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { validateConfig } from './config.js';
import { allTools, handleToolCall } from './tools/index.js';

// Konfiguráció validálása
validateConfig();

// Szerver létrehozása
const server = new Server(
  {
    name: 'biatorbagy-content-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Tool lista kezelése
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: allTools,
  };
});

/**
 * Tool hívás kezelése
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const result = await handleToolCall(name, args || {});

    return {
      content: [
        {
          type: 'text',
          text: result,
        },
      ],
    };
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            success: false,
            error: error.message,
          }, null, 2),
        },
      ],
      isError: true,
    };
  }
});

/**
 * Szerver indítása
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('BiatorbágyOn Content MCP szerver elindult');
}

main().catch((error) => {
  console.error('Szerver hiba:', error);
  process.exit(1);
});
