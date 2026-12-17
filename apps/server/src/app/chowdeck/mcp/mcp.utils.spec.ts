import { describe, expect, it } from 'vitest';
import { failureReason, refusalMessage, toolResultData } from './mcp.utils';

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

describe('failureReason', () => {
  it('gives the text Chowdeck sent, cut to a log-sized length', () => {
    expect(
      failureReason({
        isError: true,
        content: [{ type: 'text', text: 'Invalid store id' }],
      }),
    ).toBe('Invalid store id');

    expect(
      failureReason({ content: [{ type: 'text', text: 'x'.repeat(500) }] }),
    ).toHaveLength(300);
  });

  it('falls back to the structured content, then to null', () => {
    expect(
      failureReason({ content: [], structuredContent: { status: 'failed' } }),
    ).toBe('{"status":"failed"}');

    expect(failureReason({ content: [] })).toBeNull();
  });
});

describe('refusalMessage', () => {
  it("gives Chowdeck's message, else its text", () => {
    expect(
      refusalMessage({
        content: [],
        structuredContent: { status: 'failed', message: 'Address not found' },
      }),
    ).toBe('Address not found');

    expect(
      refusalMessage({ content: [{ type: 'text', text: 'Vendor closed' }] }),
    ).toBe('Vendor closed');
  });
});
