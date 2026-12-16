import { describe, expect, it } from 'vitest';
import { allowedDefinitions } from './agent-tools.utils';

const definition = (
  name: string,
  properties: Record<string, unknown> = {},
) => ({
  name,
  description: name,
  inputSchema: {
    type: 'object' as const,
    properties,
    required: Object.keys(properties),
  },
});

describe('allowedDefinitions', () => {
  it('keeps only the allowlisted read-only tools', () => {
    const listed = allowedDefinitions({
      tools: [
        definition('search_restaurants'),
        definition('get_restaurant_menu'),
        definition('add_to_cart'),
        definition('prepare_checkout'),
        definition('confirm_checkout'),
        definition('save_address'),
      ],
    });

    expect(listed.tools.map((tool) => tool.name)).toEqual([
      'search_restaurants',
      'get_restaurant_menu',
    ]);
  });

  it('hides the arguments we fix from the model', () => {
    const [searchVendors] = allowedDefinitions({
      tools: [
        definition('search_vendors', {
          query: { type: 'string' },
          vendor_type: { type: 'string' },
        }),
      ],
    }).tools;

    expect(searchVendors.inputSchema).toMatchObject({
      properties: { query: { type: 'string' } },
      required: ['query'],
    });

    expect(searchVendors.inputSchema.properties).not.toHaveProperty(
      'vendor_type',
    );
  });
});
