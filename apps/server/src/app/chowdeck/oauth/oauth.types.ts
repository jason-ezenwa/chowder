import type { chowdeckClientMetadata } from '@chowder/contracts';
import type { Model } from 'mongoose';
import type { ChowdeckConnection } from '../chowdeck-connection.schema';
import type { ChowdeckEnvironment, StartedSignIn } from '../chowdeck.types';

export type OAuthProviderDeps = {
  connections: Model<ChowdeckConnection>;
  tokenKey: Buffer;
  environment: ChowdeckEnvironment;
  clientMetadata: ReturnType<typeof chowdeckClientMetadata>;
};

export type PendingSignIn = Pick<
  StartedSignIn,
  'state' | 'codeVerifier' | 'authorizationServer'
>;

// sign-in starts a fresh consent, callback finishes it, and use reads and
// refreshes the stored grant during a call to Chowdeck.
export type Mode =
  | { kind: 'sign-in' }
  | { kind: 'callback'; pending: PendingSignIn }
  | { kind: 'use' };
