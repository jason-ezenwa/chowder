import type {
  AddressSuggestion,
  AddressTag,
  ResolvedAddress,
  SavedAddress,
  SaveAddressRequest,
} from '@chowder/contracts';

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function coordinate(value: unknown): number | null {
  const parsed = typeof value === 'string' ? Number(value) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : null;
}

// The list in a tool result, whether it is the result itself or wrapped in
// one of the given keys.
function listIn(data: unknown, keys: string[]): unknown[] {
  if (Array.isArray(data)) return data;
  if (!isRecord(data)) return [];

  for (const key of keys) {
    const value = data[key];
    if (Array.isArray(value)) return value;

    if (isRecord(value)) {
      const nested = listIn(value, keys);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

// The single object in a tool result, wrapped or not.
function objectIn(data: unknown, keys: string[]): Raw | null {
  if (!isRecord(data)) return null;

  for (const key of keys) {
    if (isRecord(data[key]))
      return objectIn(data[key], keys) ?? (data[key] as Raw);
  }

  return data;
}

// Keep list: builds a new object from named fields, so fields Chowdeck adds
// later never reach the browser until we add them here.
export function toSavedAddress(raw: unknown): SavedAddress | null {
  if (!isRecord(raw)) return null;

  const id = typeof raw.id === 'number' ? raw.id : Number(raw.id);
  if (!Number.isInteger(id) || id <= 0) return null;

  return {
    id,
    prettyName: text(raw.pretty_name),
    tag: text(raw.tag),
    street: text(raw.street),
    houseNumber: text(raw.house_number),
    floor: text(raw.floor),
    city: text(raw.city),
    state: text(raw.state),
    country: text(raw.country),
  };
}

export function toSavedAddresses(data: unknown): SavedAddress[] {
  return listIn(data, ['addresses', 'data', 'items'])
    .map(toSavedAddress)
    .filter((address): address is SavedAddress => address !== null);
}

export function toSavedAddressResult(data: unknown): SavedAddress | null {
  return toSavedAddress(objectIn(data, ['address', 'data']));
}

export function toSuggestions(data: unknown): AddressSuggestion[] {
  return listIn(data, ['suggestions', 'predictions', 'results', 'data'])
    .map((raw): AddressSuggestion | null => {
      if (!isRecord(raw)) return null;

      const placeId = text(raw.place_id ?? raw.placeId);
      const description = text(raw.description ?? raw.address ?? raw.text);

      return placeId && description ? { placeId, description } : null;
    })
    .filter(
      (suggestion): suggestion is AddressSuggestion => suggestion !== null,
    );
}

// Null when Chowdeck couldn't place the address precisely enough to save it.
export function toResolvedAddress(data: unknown): ResolvedAddress | null {
  const raw = objectIn(data, ['address', 'data']);
  if (!raw) return null;

  const street = text(raw.street);
  const prettyName = text(raw.pretty_name ?? raw.formatted_address) ?? street;

  const city = text(raw.city);
  const state = text(raw.state);
  const country = text(raw.country);

  const latitude = coordinate(raw.latitude ?? raw.lat);
  const longitude = coordinate(raw.longitude ?? raw.lng);

  if (
    !street ||
    !prettyName ||
    !city ||
    !state ||
    !country ||
    latitude === null ||
    longitude === null
  ) {
    return null;
  }

  return { street, prettyName, city, state, country, latitude, longitude };
}

const CHOWDECK_TAGS: Record<AddressTag, string> = {
  home: 'Home',
  work: 'Work',
  other: 'Other',
};

// save_address's arguments. confirmed: true because the user has just
// confirmed the address on our screen.
export function toSaveAddressArgs(
  request: SaveAddressRequest,
): Record<string, unknown> {
  return {
    street: request.street,
    pretty_name: request.prettyName,
    city: request.city,
    state: request.state,
    country: request.country,
    latitude: request.latitude,
    longitude: request.longitude,
    ...(request.houseNumber && { house_number: request.houseNumber }),
    ...(request.floor && { floor: request.floor }),
    ...(request.direction && { direction: request.direction }),
    tag: CHOWDECK_TAGS[request.tag],
    confirmed: true,
  };
}

// What the default address is called in the app and the agent's context.
export function defaultAddressLabel(address: SavedAddress): string {
  return (
    address.prettyName ??
    address.tag ??
    address.street ??
    `Address ${address.id}`
  );
}
