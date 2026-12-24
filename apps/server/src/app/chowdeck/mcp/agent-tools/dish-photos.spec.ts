import type { ModelMessage, ToolResultPart } from 'ai';
import { describe, expect, it } from 'vitest';
import { dishPhotos } from './dish-photos';

const result = (output: ToolResultPart['output']): ModelMessage => ({
  role: 'tool',
  content: [
    {
      type: 'tool-result',
      toolCallId: 'toolu_1',
      toolName: 'get_restaurant_menu',
      output,
    },
  ],
});

const menu = (dish: { id: number; image?: string }) =>
  result({ type: 'json', value: { ok: true, data: { dishes: [dish] } } });

describe('dishPhotos', () => {
  it("takes a dish's latest photo", () => {
    expect(
      dishPhotos([
        menu({ id: 1, image: 'old.png' }),
        menu({ id: 1, image: 'new.png' }),
      ]),
    ).toEqual(new Map([[1, 'new.png']]));
  });

  it('keeps a known photo when a later result has none', () => {
    expect(
      dishPhotos([menu({ id: 1, image: 'old.png' }), menu({ id: 1 })]),
    ).toEqual(new Map([[1, 'old.png']]));
  });

  it('skips failed results and results without dishes', () => {
    expect(
      dishPhotos([
        { role: 'user', content: 'Lunch?' },
        result({ type: 'error-text', value: 'Failed' }),
        result({ type: 'json', value: { ok: false, code: 'chowdeck-unavailable' } }),
        result({ type: 'json', value: { ok: true, data: { addresses: [] } } }),
      ]),
    ).toEqual(new Map());
  });
});
