import { randomBytes } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type {
  OAuthAuthorizationServerInformation,
  OAuthClientInformation,
  OAuthClientMetadata,
  OAuthClientProvider,
  OAuthTokens,
} from '@ai-sdk/mcp';
import type { chowdeckClientMetadata } from '@chowder/contracts';
import type { Model, QueryFilter, Types } from 'mongoose';
import { chowdeckError } from '../chowdeck-errors';
import type { ChowdeckConnection } from '../chowdeck-connection.schema';
import { GRANT_LIFETIME_MS } from '../chowdeck.constants';
import type { ChowdeckEnvironment, StartedSignIn } from '../chowdeck.types';
import { decryptJson, encryptJson } from '../token-cipher';

// Chowdeck access tokens last an hour; used when a response leaves expires_in out.
const DEFAULT_ACCESS_LIFETIME_S = 3600;

export type OAuthProviderDeps = {
  connections: Model<ChowdeckConnection>;
  tokenKey: Buffer;
  environment: ChowdeckEnvironment;
  clientMetadata: ReturnType<typeof chowdeckClientMetadata>;
};

type PendingSignIn = Pick<
  StartedSignIn,
  'state' | 'codeVerifier' | 'authorizationServer'
>;

// sign-in starts a fresh consent, callback finishes it, and use reads and
// refreshes the stored grant during a call to Chowdeck.
type Mode =
  | { kind: 'sign-in' }
  | { kind: 'callback'; pending: PendingSignIn }
  | { kind: 'use' };

// The AI SDK's OAuthClientProvider for one user, over Mongo. The SDK does
// discovery, PKCE, the code exchange and refresh; this only stores what it hands over.
export class MongoOAuthProvider implements OAuthClientProvider {
  private readonly logger = new Logger(MongoOAuthProvider.name);
  private readonly started: Partial<StartedSignIn> = {};
  // The generation of the pair last read, so a refresh or an invalidation
  // only lands on the pair it started from.
  private readGeneration: number | null = null;

  private constructor(
    private readonly deps: OAuthProviderDeps,
    private readonly userId: Types.ObjectId,
    private readonly mode: Mode,
  ) {}

  static forSignIn(deps: OAuthProviderDeps, userId: Types.ObjectId) {
    return new MongoOAuthProvider(deps, userId, { kind: 'sign-in' });
  }

  static forCallback(
    deps: OAuthProviderDeps,
    userId: Types.ObjectId,
    pending: PendingSignIn,
  ) {
    return new MongoOAuthProvider(deps, userId, { kind: 'callback', pending });
  }

  static forUse(deps: OAuthProviderDeps, userId: Types.ObjectId) {
    return new MongoOAuthProvider(deps, userId, { kind: 'use' });
  }

  get redirectUrl(): string {
    return this.deps.clientMetadata.redirect_uris[0];
  }

  get clientMetadata(): OAuthClientMetadata {
    return this.deps.clientMetadata;
  }

  // The CIMD URL is the client id, so the SDK never registers a client.
  clientInformation(): OAuthClientInformation {
    return { client_id: this.deps.clientMetadata.client_id };
  }

  isClientInformationDynamicallyRegistered(): boolean {
    return false;
  }

  // What the sign-in left behind, once the SDK has redirected.
  startedSignIn(): StartedSignIn | null {
    const { state, codeVerifier, authorizationServer, authorizationUrl } =
      this.started;

    if (!state || !codeVerifier || !authorizationServer || !authorizationUrl) {
      return null;
    }

    return { state, codeVerifier, authorizationServer, authorizationUrl };
  }

  state(): string {
    this.started.state = randomBytes(32).toString('base64url');
    return this.started.state;
  }

  storedState(): string | undefined {
    return this.mode.kind === 'callback' ? this.mode.pending.state : undefined;
  }

  saveCodeVerifier(codeVerifier: string): void {
    this.started.codeVerifier = codeVerifier;
  }

  codeVerifier(): string {
    const verifier =
      this.mode.kind === 'callback'
        ? this.mode.pending.codeVerifier
        : this.started.codeVerifier;

    if (!verifier) throw new Error('No PKCE code verifier for this sign-in');

    return verifier;
  }

  authorizationServerInformation():
    OAuthAuthorizationServerInformation | undefined {
    return this.mode.kind === 'callback'
      ? this.mode.pending.authorizationServer
      : undefined;
  }

  saveAuthorizationServerInformation(
    information: OAuthAuthorizationServerInformation,
  ): void {
    this.started.authorizationServer = information;
  }

  // The connect endpoint hands this URL to the browser.
  redirectToAuthorization(authorizationUrl: URL): void {
    this.started.authorizationUrl = authorizationUrl.href;
  }

  // A sign-in always asks for fresh consent, so only use mode has tokens.
  async tokens(): Promise<OAuthTokens | undefined> {
    if (this.mode.kind !== 'use') return undefined;

    const connection = await this.deps.connections
      .findOne({ user: this.userId, environment: this.deps.environment })
      .lean();

    if (!connection?.tokens || connection.status !== 'connected') {
      return undefined;
    }

    this.readGeneration = connection.generation;

    try {
      return decryptJson<OAuthTokens>(this.deps.tokenKey, connection.tokens);
    } catch {
      // CHOWDECK_TOKEN_KEY changed, or the record is damaged: sign in again.
      throw chowdeckError('chowdeck-reconnect-required');
    }
  }

  async saveTokens(tokens: OAuthTokens): Promise<void> {
    const now = new Date();

    const stored = {
      tokens: encryptJson(this.deps.tokenKey, tokens),
      accessExpiresAt: new Date(
        now.getTime() + (tokens.expires_in ?? DEFAULT_ACCESS_LIFETIME_S) * 1000,
      ),
      status: 'connected' as const,
    };

    if (this.mode.kind === 'callback') {
      await this.saveNewGrant(stored, now);
      return;
    }

    // A refresh. If another request saved a newer pair meanwhile, it wins.
    const result = await this.deps.connections.updateOne(
      { user: this.userId, generation: this.readGeneration },
      { $set: stored, $inc: { generation: 1 } },
    );

    this.logger.log('Chowdeck tokens refreshed', {
      userId: this.userId.toString(),
      saved: result.modifiedCount === 1,
    });
  }

  // Called when Chowdeck refuses a refresh. Only the pair this request read is
  // cleared, so a pair another request has just refreshed is kept.
  async invalidateCredentials(
    scope: 'all' | 'client' | 'tokens' | 'verifier',
    context?: { tokens: OAuthTokens },
  ): Promise<void> {
    if (this.mode.kind !== 'use' || (scope !== 'all' && scope !== 'tokens')) {
      return;
    }

    await this.clearGrant(
      context && this.readGeneration !== null
        ? { user: this.userId, generation: this.readGeneration }
        : { user: this.userId },
      'refresh-refused',
    );
  }

  // Chowdeck refused a call with the pair this request read. A pair another
  // request or a reconnect saved since is kept.
  async markReconnectRequired(reason: string): Promise<void> {
    // No pair was read, so Chowdeck never saw one of ours to refuse.
    if (this.readGeneration === null) return;

    await this.clearGrant(
      { user: this.userId, generation: this.readGeneration },
      reason,
    );
  }

  private async clearGrant(
    filter: QueryFilter<ChowdeckConnection>,
    reason: string,
  ): Promise<void> {
    const result = await this.deps.connections.updateOne(filter, {
      $set: { tokens: null, status: 'reconnect-required' },
    });

    if (result.modifiedCount === 1) {
      this.logger.log('Chowdeck connection needs reconnecting', {
        userId: this.userId.toString(),
        reason,
      });
    }
  }

  // The first tokens of a grant: the 30 days start now. A reconnect keeps the
  // default address if it was picked in this environment, in one atomic update.
  private async saveNewGrant(
    stored: {
      tokens: ReturnType<typeof encryptJson>;
      accessExpiresAt: Date;
      status: 'connected';
    },
    now: Date,
  ): Promise<void> {
    const { environment } = this.deps;

    await this.deps.connections.updateOne(
      { user: this.userId },
      [
        {
          $set: {
            tokens: { $literal: stored.tokens },
            accessExpiresAt: stored.accessExpiresAt,
            status: { $literal: stored.status },
            environment: { $literal: environment },
            grantExpiresAt: new Date(now.getTime() + GRANT_LIFETIME_MS),
            connectedAt: now,
            // Timestamps only set updatedAt on a pipeline update.
            createdAt: { $ifNull: ['$createdAt', now] },
            defaultAddress: {
              $cond: [
                { $eq: ['$environment', environment] },
                { $ifNull: ['$defaultAddress', null] },
                null,
              ],
            },
            generation: { $add: [{ $ifNull: ['$generation', 0] }, 1] },
          },
        },
      ],
      { upsert: true, updatePipeline: true },
    );

    this.logger.log('Chowdeck connected', { userId: this.userId.toString() });
  }
}
