import type { CallToolResult } from '@ai-sdk/mcp';

// A tool's data: its structured content, else the JSON in its first text
// block. Chowdeck declares no output schemas, so either may carry it.
export function toolResultData(result: CallToolResult): unknown {
  if ('structuredContent' in result && result.structuredContent != null) {
    return result.structuredContent;
  }

  const content: unknown[] =
    'content' in result && Array.isArray(result.content) ? result.content : [];

  const text = content.find(isTextBlock)?.text;

  if (typeof text !== 'string') return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

// Chowdeck marks a refused request with status "failed", even without isError.
export function isFailedResult(data: unknown): boolean {
  return isRecord(data) && data.status === 'failed';
}

function isTextBlock(block: unknown): block is { type: 'text'; text: unknown } {
  return isRecord(block) && block.type === 'text';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
