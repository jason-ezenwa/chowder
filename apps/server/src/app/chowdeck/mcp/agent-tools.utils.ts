import type { ListToolsResult } from '@ai-sdk/mcp';
import { ALLOWED_CHOWDECK_TOOLS } from './agent-tools.constants';

type JsonObjectSchema = {
  properties?: Record<string, unknown>;
  required?: string[];
};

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
