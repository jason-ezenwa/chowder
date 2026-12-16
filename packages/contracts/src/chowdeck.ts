import { z } from "zod";
import { requiredText } from "./required-text.js";

// From our database alone, so reading it never calls Chowdeck.
export const CHOWDECK_CONNECTION_STATUSES = [
  "connected",
  "reconnect-required",
  "not-connected",
] as const;

export type ChowdeckConnectionStatus =
  (typeof CHOWDECK_CONNECTION_STATUSES)[number];

// not-connected and reconnect-required are 409s, unavailable a 503 (tokens kept),
// request-failed a 422 (Chowdeck answered with a failed result).
export const CHOWDECK_ERROR_CODES = [
  "chowdeck-not-connected",
  "chowdeck-reconnect-required",
  "chowdeck-unavailable",
  "chowdeck-request-failed",
] as const;

export type ChowdeckErrorCode = (typeof CHOWDECK_ERROR_CODES)[number];

// Where the connect flow may send the user back to. Onboarding ends in the chat.
export const CHOWDECK_RETURN_PATHS = [
  "/chat",
  "/onboarding/connect",
  "/profile/connected-apps",
  "/profile/delivery-addresses",
] as const;

export type ChowdeckReturnPath = (typeof CHOWDECK_RETURN_PATHS)[number];

export const ADDRESS_TAGS = [
  { value: "home", label: "Home" },
  { value: "work", label: "Work" },
  { value: "other", label: "Other" },
] as const;

export type AddressTag = (typeof ADDRESS_TAGS)[number]["value"];

export const ADDRESS_TAG_VALUES = ADDRESS_TAGS.map((tag) => tag.value) as [
  AddressTag,
  ...AddressTag[],
];

export const ADDRESS_LIMITS = {
  textMaxLength: 255,
  searchMaxLength: 200,
} as const;

export type DefaultAddress = { id: number; label: string };

export type ChowdeckConnectionResponse = {
  status: ChowdeckConnectionStatus;
  defaultAddress: DefaultAddress | null;
  connectedAt: string | null;
};

export const connectChowdeckSchema = z.object({
  returnTo: z.enum(CHOWDECK_RETURN_PATHS),
});

export type ConnectChowdeckRequest = z.infer<typeof connectChowdeckSchema>;

export type ConnectChowdeckResponse = { authorizationUrl: string };

export const chowdeckCallbackSchema = z.object({
  code: requiredText.max(2048),
  state: requiredText.max(512),
  // RFC 9207: the issuer Chowdeck names in its redirect, checked by the SDK.
  iss: z.string().url().max(2048).optional(),
});

export type ChowdeckCallbackRequest = z.infer<typeof chowdeckCallbackSchema>;

export type ChowdeckCallbackResponse = { returnTo: ChowdeckReturnPath };

export const updateChowdeckConnectionSchema = z.object({
  defaultAddressId: z.number().int().positive(),
});

export type UpdateChowdeckConnectionRequest = z.infer<
  typeof updateChowdeckConnectionSchema
>;

// A saved address on the user's Chowdeck account.
export type SavedAddress = {
  id: number;
  prettyName: string | null;
  tag: string | null;
  street: string | null;
  houseNumber: string | null;
  floor: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
};

export type SavedAddressesResponse = { addresses: SavedAddress[] };

export const addressSearchSchema = z.object({
  q: requiredText.max(ADDRESS_LIMITS.searchMaxLength),
  sessionToken: requiredText.max(200),
});

export type AddressSearchQuery = z.infer<typeof addressSearchSchema>;

export type AddressSuggestion = { placeId: string; description: string };

export type AddressSearchResponse = { suggestions: AddressSuggestion[] };

const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const sessionToken = requiredText.max(200).optional();

// A search suggestion, or the coordinates from "Use my current location".
export const resolveAddressSchema = z.union([
  z.object({ placeId: requiredText.max(512), sessionToken }),
  z.object({ latitude, longitude, sessionToken }),
]);

export type ResolveAddressRequest = z.infer<typeof resolveAddressSchema>;

// What Chowdeck resolved, for the user to confirm before it's saved.
export const resolvedAddressSchema = z.object({
  street: z.string(),
  prettyName: z.string(),
  city: z.string(),
  state: z.string(),
  country: z.string(),
  latitude,
  longitude,
});

export type ResolvedAddress = z.infer<typeof resolvedAddressSchema>;

export type ResolveAddressResponse = { address: ResolvedAddress };

const addressText = requiredText.max(ADDRESS_LIMITS.textMaxLength);

export const saveAddressSchema = z.object({
  street: addressText,
  prettyName: addressText,
  city: addressText,
  state: addressText,
  country: addressText,
  latitude,
  longitude,
  houseNumber: addressText.optional(),
  floor: addressText.optional(),
  direction: addressText.optional(),
  tag: z.enum(ADDRESS_TAG_VALUES),
});

export type SaveAddressRequest = z.infer<typeof saveAddressSchema>;

export type SaveAddressResponse = { address: SavedAddress };

export const CHOWDECK_CLIENT_PATHS = {
  metadata: "/oauth/client-metadata.json",
  logo: "/oauth/chowder-logo.png",
  callback: "/connect/chowdeck/callback",
} as const;

// The client metadata document (CIMD). Its own URL, on the web app's public
// origin, is our OAuth client id. The web app serves it; the server signs in with it.
export function chowdeckClientMetadata(publicUrl: string) {
  const origin = new URL(publicUrl).origin;

  return {
    client_id: `${origin}${CHOWDECK_CLIENT_PATHS.metadata}`,
    client_name: "Chowder",
    logo_uri: `${origin}${CHOWDECK_CLIENT_PATHS.logo}`,
    application_type: "web" as const,
    redirect_uris: [`${origin}${CHOWDECK_CLIENT_PATHS.callback}`],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
  };
}
