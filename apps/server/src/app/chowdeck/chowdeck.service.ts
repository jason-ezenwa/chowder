import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { auth } from '@ai-sdk/mcp';
import {
  chowdeckClientMetadata,
  type ChowdeckCallbackRequest,
  type ChowdeckCallbackResponse,
  type ChowdeckConnectionResponse,
  type ChowdeckConnectionStatus,
  type ChowdeckReturnPath,
  type ConnectChowdeckResponse,
  type DefaultAddress,
} from '@chowder/contracts';
import { Model, Types } from 'mongoose';
import { isDeployedEnv } from '../../lib/app-env';
import { errorName } from '../common/error-name';
import {
  ChowdeckConnection,
  type ChowdeckConnectionDocument,
} from './chowdeck-connection.schema';
import { chowdeckError } from './chowdeck-errors';
import { ChowdeckOAuthState } from './chowdeck-oauth-state.schema';
import {
  DEFAULT_CHOWDECK_MCP_URL,
  DEV_PUBLIC_URL,
  PENDING_SIGN_IN_TTL_MS,
} from './chowdeck.constants';
import type { ChowdeckConfig, ChowdeckTurnState } from './chowdeck.types';
import {
  chowdeckEnvironment,
  codeExchangeFailureCode,
  connectionStatus,
  timeoutSetting,
} from './chowdeck.utils';
import { trackedFetch } from './mcp/chowdeck-fetch';
import { MongoOAuthProvider } from './oauth/mongo-oauth-provider';
import type { OAuthProviderDeps } from './oauth/oauth.types';
import { parseTokenKey } from './token-cipher';

// Owns the connection: its status (from our database alone), signing in
// through the AI SDK's OAuth, the default address and disconnecting.
@Injectable()
export class ChowdeckService {
  private readonly logger = new Logger(ChowdeckService.name);
  private resolvedConfig: ChowdeckConfig | null = null;
  private resolvedDeps: OAuthProviderDeps | null = null;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(ChowdeckConnection.name)
    private readonly connectionModel: Model<ChowdeckConnection>,
    @InjectModel(ChowdeckOAuthState.name)
    private readonly oauthStateModel: Model<ChowdeckOAuthState>,
  ) {}

  // Read on first use, so an app without Chowdeck settings still boots.
  // Deployed, every setting is required.
  get config(): ChowdeckConfig {
    if (!this.resolvedConfig) {
      const mcpUrl = this.setting('CHOWDECK_MCP_URL', DEFAULT_CHOWDECK_MCP_URL);

      this.resolvedConfig = {
        mcpUrl,
        publicUrl: this.setting(
          'CHOWDER_PUBLIC_URL',
          this.configService.get<string>('FRONTEND_URL') ?? DEV_PUBLIC_URL,
        ),
        timeoutMs: timeoutSetting(
          this.configService.get<string>('CHOWDECK_TIMEOUT_MS'),
        ),
        environment: chowdeckEnvironment(mcpUrl),
      };
    }

    return this.resolvedConfig;
  }

  get providerDeps(): OAuthProviderDeps {
    if (!this.resolvedDeps) {
      this.resolvedDeps = {
        connections: this.connectionModel,
        tokenKey: parseTokenKey(
          this.configService.getOrThrow<string>('CHOWDECK_TOKEN_KEY'),
        ),
        environment: this.config.environment,
        clientMetadata: chowdeckClientMetadata(this.config.publicUrl),
      };
    }

    return this.resolvedDeps;
  }

  async status(userId: string): Promise<ChowdeckConnectionStatus> {
    return connectionStatus(
      await this.findConnection(userId),
      this.config.environment,
      new Date(),
    );
  }

  // Every call to Chowdeck checks this first.
  async requireConnected(userId: string): Promise<void> {
    const status = await this.status(userId);

    if (status === 'not-connected')
      throw chowdeckError('chowdeck-not-connected');

    if (status === 'reconnect-required') {
      throw chowdeckError('chowdeck-reconnect-required');
    }
  }

  // What an agent turn needs: the status, the token generation (which keys
  // the cached tool definitions) and the default address.
  async turnState(userId: string): Promise<ChowdeckTurnState> {
    const connection = await this.findConnection(userId);

    const status = connectionStatus(
      connection,
      this.config.environment,
      new Date(),
    );

    return {
      status,
      generation: connection?.generation ?? 0,
      defaultAddress:
        status === 'connected' && connection?.defaultAddress
          ? {
              id: connection.defaultAddress.id,
              label: connection.defaultAddress.label,
            }
          : null,
    };
  }

  async connection(userId: string): Promise<ChowdeckConnectionResponse> {
    const connection = await this.findConnection(userId);

    const status = connectionStatus(
      connection,
      this.config.environment,
      new Date(),
    );

    if (status === 'not-connected' || !connection) {
      return {
        status: 'not-connected',
        defaultAddress: null,
        connectedAt: null,
      };
    }

    return {
      status,
      defaultAddress: connection.defaultAddress
        ? {
            id: connection.defaultAddress.id,
            label: connection.defaultAddress.label,
          }
        : null,
      connectedAt: connection.connectedAt.toISOString(),
    };
  }

  // Starts a sign-in: the SDK discovers Chowdeck's OAuth server and builds the
  // authorization URL; the pending state is kept for the callback.
  async connect(
    userId: string,
    returnTo: ChowdeckReturnPath,
  ): Promise<ConnectChowdeckResponse> {
    const user = new Types.ObjectId(userId);
    const provider = MongoOAuthProvider.forSignIn(this.providerDeps, user);
    const { fetch, failures } = trackedFetch(this.config.timeoutMs);

    try {
      await auth(provider, { serverUrl: this.config.mcpUrl, fetchFn: fetch });
    } catch (error) {
      this.logger.warn('Chowdeck connect failed to start', {
        userId,
        error: errorName(error),
        transient: failures().transient,
      });

      throw chowdeckError('chowdeck-unavailable');
    }

    const started = provider.startedSignIn();

    if (!started) {
      this.logger.warn('Chowdeck connect did not redirect', { userId });
      throw chowdeckError('chowdeck-unavailable');
    }

    await this.oauthStateModel.create({
      user,
      state: started.state,
      codeVerifier: started.codeVerifier,
      authorizationServer: started.authorizationServer,
      returnTo,
      expiresAt: new Date(Date.now() + PENDING_SIGN_IN_TTL_MS),
    } satisfies ChowdeckOAuthState);

    this.logger.log('Chowdeck connect started', { userId, returnTo });

    return { authorizationUrl: started.authorizationUrl };
  }

  // Finishes a sign-in. The pending state is taken first, so it can only be
  // used once, and only by the user who started it.
  async finishSignIn(
    userId: string,
    { code, state, iss }: ChowdeckCallbackRequest,
  ): Promise<ChowdeckCallbackResponse> {
    const user = new Types.ObjectId(userId);

    const pending = await this.oauthStateModel
      .findOneAndDelete({ user, state })
      .lean();

    if (!pending || pending.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('This sign-in has expired. Start again.');
    }

    const provider = MongoOAuthProvider.forCallback(this.providerDeps, user, {
      state: pending.state,
      codeVerifier: pending.codeVerifier,
      authorizationServer: pending.authorizationServer,
    });

    const { fetch, failures } = trackedFetch(this.config.timeoutMs);

    try {
      await auth(provider, {
        serverUrl: this.config.mcpUrl,
        authorizationCode: code,
        callbackState: state,
        callbackIssuer: iss,
        fetchFn: fetch,
      });
    } catch (error) {
      const failure = codeExchangeFailureCode(error, {
        transient: failures().transient,
      });

      this.logger.warn('Chowdeck connect failed', {
        userId,
        error: errorName(error),
        code: failure,
      });

      throw chowdeckError(failure);
    }

    this.logger.log('Chowdeck connect finished', { userId });

    return { returnTo: pending.returnTo };
  }

  async saveDefaultAddress(
    userId: string,
    defaultAddress: DefaultAddress,
  ): Promise<ChowdeckConnectionResponse> {
    await this.connectionModel.updateOne(
      { user: new Types.ObjectId(userId) },
      { $set: { defaultAddress } },
    );

    return this.connection(userId);
  }

  // A default the user deleted on Chowdeck is forgotten. The filter only
  // matches a default missing from the list, so a newer pick is never undone.
  async dropStaleDefault(userId: string, savedIds: number[]): Promise<void> {
    const { modifiedCount } = await this.connectionModel.updateOne(
      {
        user: new Types.ObjectId(userId),
        'defaultAddress.id': { $exists: true, $nin: savedIds },
      },
      { $set: { defaultAddress: null } },
    );

    if (modifiedCount > 0) {
      this.logger.log('Chowdeck default address cleared', { userId });
    }
  }

  // Chowdeck advertises no revocation endpoint, so this forgets the grant here.
  async disconnect(userId: string): Promise<void> {
    const user = new Types.ObjectId(userId);

    await Promise.all([
      this.connectionModel.deleteOne({ user }),
      this.oauthStateModel.deleteMany({ user }),
    ]);

    this.logger.log('Chowdeck disconnected', { userId });
  }

  private setting(name: string, devFallback: string): string {
    return isDeployedEnv()
      ? this.configService.getOrThrow<string>(name)
      : this.configService.get<string>(name) || devFallback;
  }

  private findConnection(
    userId: string,
  ): Promise<ChowdeckConnectionDocument | null> {
    return this.connectionModel.findOne({ user: new Types.ObjectId(userId) });
  }
}
