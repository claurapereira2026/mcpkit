// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck — MCP SDK + Zod generics hit TS recursion limits; runtime is fine.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

/**
 * Register all MCP tools on the server.
 *
 * 🔧 CUSTOMIZE THIS FILE
 * Replace hello_world and word_count with your own tools.
 * Each tool gets 1 credit deducted per call (handled in index.ts).
 */
export function registerTools(server: McpServer) {
  // ── Tool 1: Hello World (demo) ──────────────────────────────────────────
  server.tool(
    'hello_world',
    'Returns a personalized greeting. Replace this with your first real tool.',
    {
      name: z.string().describe('The name to greet'),
    },
    async ({ name }) => {
      return {
        content: [
          {
            type: 'text' as const,
            text: `Hello, ${name}! 👋 Your MCPKit server is working. Replace this tool with your own logic.`,
          },
        ],
      };
    }
  );

  // ── Tool 2: Word Count (demo) ───────────────────────────────────────────
  server.tool(
    'word_count',
    'Counts words, characters, and lines in text. Replace this with your second real tool.',
    {
      text: z.string().describe('The text to analyze'),
    },
    async ({ text }) => {
      const words = text.trim().split(/\s+/).filter(Boolean).length;
      const chars = text.length;
      const lines = text.split('\n').length;

      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({ words, characters: chars, lines }, null, 2),
          },
        ],
      };
    }
  );

  // ── Add more tools below ────────────────────────────────────────────────
  // server.tool('my_tool', 'Description', { param: z.string() }, async ({ param }) => {
  //   return { content: [{ type: 'text', text: 'result' }] };
  // });
}
