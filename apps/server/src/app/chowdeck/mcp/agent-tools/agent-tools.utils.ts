import type { ListToolsResult } from '@ai-sdk/mcp';
import type { ChowdeckErrorCode } from '@chowder/contracts';
import { jsonSchema, tool, type ToolSet } from 'ai';
import {
  ALLOWED_CHOWDECK_TOOLS,
  CHOWDECK_TOOL_FAILURES,
  OFFLINE_TOOL_DESCRIPTION,
} from './agent-tools.constants';
import type { JsonObjectSchema } from './agent-tools.types';

// What any agent tool answers when a Chowdeck call fails: the fixed failure for its
// code, plus Chowdeck's own reason, as an MCP client would see it.
export function chowdeckToolFailure(code: ChowdeckErrorCode, reason?: string | null) {
  return { ok: false as const, code, ...CHOWDECK_TOOL_FAILURES[code], ...(reason ? { reason } : {}) };
}

// The same tool names while Chowdeck can't be used, each answering why: tools
// that vanish between turns teach the model they're "missing".
export function offlineChowdeckTools(code: ChowdeckErrorCode): ToolSet {
  const failure = chowdeckToolFailure(code);

  return Object.fromEntries(
    Object.entries(ALLOWED_CHOWDECK_TOOLS).map(([name, allowed]) => [
      name,
      tool({
        description: OFFLINE_TOOL_DESCRIPTION,
        inputSchema: jsonSchema<Record<string, unknown>>({
          type: 'object',
          additionalProperties: true,
        }),
        metadata: allowed.metadata,
        execute: () => Promise.resolve(failure),
      }),
    ]),
  );
}

// Only the allowlisted tools, each without the arguments we fix, so the
// model can neither see nor set them.
export function allowedDefinitions(listed: ListToolsResult): ListToolsResult {
  return {
    ...listed,
    tools: listed.tools.flatMap((definition) => {
      const allowed = ALLOWED_CHOWDECK_TOOLS[definition.name];
      if (!allowed) return [];

      const fixed = Object.keys(allowed.fixedArgs ?? {});
      if (fixed.length === 0) return [definition];

      const schema = definition.inputSchema as JsonObjectSchema;

      const properties = Object.fromEntries(
        Object.entries(schema.properties ?? {}).filter(
          ([key]) => !fixed.includes(key),
        ),
      );

      return [
        {
          ...definition,
          inputSchema: {
            ...definition.inputSchema,
            properties,
            required: (schema.required ?? []).filter(
              (key) => !fixed.includes(key),
            ),
          },
        },
      ];
    }),
  };
}
