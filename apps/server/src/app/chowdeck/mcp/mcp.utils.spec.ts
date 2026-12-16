import { describe, expect, it } from 'vitest';
import { toolResultData } from './mcp.utils';

describe('toolResultData', () => {
  it('prefers the structured content', () => {
    expect(
      toolResultData({
        content: [{ type: 'text', text: '{"from":"text"}' }],
        structuredContent: { from: 'structured' },
      }),
    ).toEqual({ from: 'structured' });
  });

  it('reads the JSON in the first text block', () => {
    expect(
      toolResultData({ content: [{ type: 'text', text: '{"addresses":[]}' }] }),
    ).toEqual({ addresses: [] });
  });

  it('gives null for text that is not JSON, or no text at all', () => {
    expect(
      toolResultData({ content: [{ type: 'text', text: 'Done' }] }),
    ).toBeNull();

    expect(toolResultData({ content: [] })).toBeNull();
  });
});
