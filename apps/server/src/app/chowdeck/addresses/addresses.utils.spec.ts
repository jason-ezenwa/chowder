import { describe, expect, it } from 'vitest';
import {
  defaultAddressLabel,
  toResolvedAddress,
  toSaveAddressArgs,
  toSavedAddresses,
  toSuggestions,
} from './addresses.utils';

// The fields get_saved_addresses returned in the production spike, plus one
// we don't keep.
const rawAddress = {
  id: 501,
  pretty_name: '12 Admiralty Way, Lekki Phase 1',
  tag: 'Home',
  street: '12 Admiralty Way',
  house_number: 'Flat 4B',
  floor: null,
  city: 'Lekki',
  state: 'Lagos',
  country: 'Nigeria',
  internal_note: 'never shown',
};

describe('toSavedAddresses', () => {
  it('keeps only the named fields, wrapped or not', () => {
    const expected = [
      {
        id: 501,
        prettyName: '12 Admiralty Way, Lekki Phase 1',
        tag: 'Home',
        street: '12 Admiralty Way',
        houseNumber: 'Flat 4B',
        floor: null,
        city: 'Lekki',
        state: 'Lagos',
        country: 'Nigeria',
      },
    ];

    expect(toSavedAddresses([rawAddress])).toEqual(expected);
    expect(toSavedAddresses({ addresses: [rawAddress] })).toEqual(expected);

    expect(toSavedAddresses({ data: { addresses: [rawAddress] } })).toEqual(
      expected,
    );
  });

  it('drops entries without a usable id', () => {
    expect(
      toSavedAddresses([{ ...rawAddress, id: 'x' }, { pretty_name: 'No id' }]),
    ).toEqual([]);
  });
});

describe('toSuggestions', () => {
  it('reads place ids and descriptions', () => {
    expect(
      toSuggestions({
        predictions: [
          { place_id: 'p1', description: '12 Admiralty Way, Lekki' },
          { place_id: 'p2' },
        ],
      }),
    ).toEqual([{ placeId: 'p1', description: '12 Admiralty Way, Lekki' }]);
  });
});

describe('toResolvedAddress', () => {
  it('needs a street, the area and coordinates', () => {
    const raw = {
      street: '12 Admiralty Way',
      pretty_name: '12 Admiralty Way, Lekki Phase 1',
      city: 'Lekki',
      state: 'Lagos',
      country: 'Nigeria',
      latitude: '6.4474',
      longitude: 3.4723,
    };

    expect(toResolvedAddress({ address: raw })).toEqual({
      street: '12 Admiralty Way',
      prettyName: '12 Admiralty Way, Lekki Phase 1',
      city: 'Lekki',
      state: 'Lagos',
      country: 'Nigeria',
      latitude: 6.4474,
      longitude: 3.4723,
    });

    expect(toResolvedAddress({ ...raw, latitude: null })).toBeNull();
  });
});

describe('toSaveAddressArgs', () => {
  it('confirms the save and leaves out empty extras', () => {
    expect(
      toSaveAddressArgs({
        street: '12 Admiralty Way',
        prettyName: '12 Admiralty Way, Lekki',
        city: 'Lekki',
        state: 'Lagos',
        country: 'Nigeria',
        latitude: 6.4,
        longitude: 3.4,
        floor: '2nd',
        tag: 'work',
      }),
    ).toEqual({
      street: '12 Admiralty Way',
      pretty_name: '12 Admiralty Way, Lekki',
      city: 'Lekki',
      state: 'Lagos',
      country: 'Nigeria',
      latitude: 6.4,
      longitude: 3.4,
      floor: '2nd',
      tag: 'Work',
      confirmed: true,
    });
  });
});

describe('defaultAddressLabel', () => {
  it('uses the pretty name, else the tag', () => {
    const [address] = toSavedAddresses([rawAddress]);

    expect(defaultAddressLabel(address)).toBe(
      '12 Admiralty Way, Lekki Phase 1',
    );

    expect(defaultAddressLabel({ ...address, prettyName: null })).toBe('Home');
  });
});
