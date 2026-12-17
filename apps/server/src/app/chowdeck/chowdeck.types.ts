import type { OAuthAuthorizationServerInformation } from '@ai-sdk/mcp';
import type {
  ChowdeckConnectionStatus,
  ChowdeckErrorCode,
  DefaultAddress,
} from '@chowder/contracts';
import type {
  CHOWDECK_ENVIRONMENTS,
  CHOWDECK_TOOLS,
  STORED_CONNECTION_STATUSES,
} from './chowdeck.constants';

export type ChowdeckEnvironment = (typeof CHOWDECK_ENVIRONMENTS)[number];

export type StoredConnectionStatus =
  (typeof STORED_CONNECTION_STATUSES)[number];

export type ChowdeckTool = (typeof CHOWDECK_TOOLS)[keyof typeof CHOWDECK_TOOLS];

// AES-256-GCM output, each part base64.
export type EncryptedTokens = { iv: string; tag: string; data: string };

export type ChowdeckConfig = {
  mcpUrl: string;
  publicUrl: string;
  timeoutMs: number;
  environment: ChowdeckEnvironment;
};

// What the SDK left behind when it sent the user to Chowdeck's sign-in.
export type StartedSignIn = {
  state: string;
  codeVerifier: string;
  authorizationServer: OAuthAuthorizationServerInformation;
  authorizationUrl: string;
};

export type ChowdeckTurnState = {
  status: ChowdeckConnectionStatus;
  generation: number;
  defaultAddress: DefaultAddress | null;
};

export type FailureCode = Exclude<ChowdeckErrorCode, 'chowdeck-not-connected'>;
