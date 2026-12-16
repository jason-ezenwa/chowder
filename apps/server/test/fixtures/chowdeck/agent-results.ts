import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Production spike responses (16 Dec), with the owner's area and distances
// replaced. The address is made up, since the spike's was the owner's.
function spike(tool: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, 'spike', `${tool}.json`), 'utf8'),
  ) as unknown;
}

export const SPIKE = {
  // All 21 tools production listed, with their descriptions and schemas.
  tools: spike('tools') as {
    tools: { name: string; description: string; inputSchema: object }[];
  },
  searchRestaurants: spike('search_restaurants'),
  restaurantMenu: spike('get_restaurant_menu'),
  vendorCatalog: spike('get_vendor_catalog'),
  searchProducts: spike('search_products'),
};

export const RAW_ADDRESS = {
  id: 501,
  pretty_name: '12 Admiralty Way, Lekki Phase 1',
  tag: 'Home',
  street: '12 Admiralty Way',
  house_number: 'Flat 4B',
  floor: '2',
  city: 'Lekki',
  state: 'Lagos',
  country: 'Nigeria',
};
