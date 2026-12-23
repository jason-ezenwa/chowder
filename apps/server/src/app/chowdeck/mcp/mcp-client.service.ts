import { Injectable, Logger } from '@nestjs/common';
import {
  createMCPClient,
  type CallToolResult,
  type ListToolsResult,
  type MCPClient,
} from '@ai-sdk/mcp';
import { tool, type FlexibleSchema, type ToolSet } from 'ai';
import { Types } from 'mongoose';
import type { SessionContext } from '../../common/common.types';
import { errorName } from '../../common/error-name';
import { toSavedAddresses } from '../addresses/addresses.utils';
import { chowdeckError, chowdeckRefusal } from '../chowdeck-errors';
import {
  CHOWDECK_TOOLS,
  CONFIRM_CHECKOUT_TIMEOUT_MS,
} from '../chowdeck.constants';
import { ChowdeckService } from '../chowdeck.service';
import type { ChowdeckTool } from '../chowdeck.types';
import { chowdeckFailureCode } from '../chowdeck.utils';
import { MongoOAuthProvider } from '../oauth/mongo-oauth-provider';
import { toNumber } from '../raw-values';
import {
  ALLOWED_CHOWDECK_TOOLS,
  TOOL_DEFINITIONS_TTL_MS,
} from './agent-tools/agent-tools.constants';
import type {
  AllowedChowdeckTool,
  ChowdeckTurn,
} from './agent-tools/agent-tools.types';
import { allowedDefinitions, chowdeckToolFailure } from './agent-tools/agent-tools.utils';
import { AGENT_TRIMS } from './agent-tools/agent-trims';
import { trackedFetch } from './chowdeck-fetch';
import type {
  AgentToolCallContext,
  CachedDefinitions,
  ToolCallOutcome,
  TrackedFetch,
} from './mcp.types';
import {
  failureReason,
  isFailedResult,
  refusalMessage,
  toolResultData,
} from './mcp.utils';

// Calls Chowdeck's MCP tools for one user, through a client that signs in
// with their stored grant and refreshes it on a 401.
@Injectable()
export class McpClientService {
  private readonly logger = new Logger(McpClientService.name);
  // The allowlisted definitions per user, keyed by their token generation.
  private readonly definitionsCache = new Map<string, CachedDefinitions>();

  constructor(private readonly chowdeckService: ChowdeckService) {}

  // The tool's structured result, or a Chowdeck error code (see
  // chowdeckFailureCode).
  async callTool(
    userId: string,
    name: ChowdeckTool,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    await this.chowdeckService.requireConnected(userId);

    const startedAt = Date.now();
    const { timeoutMs } = this.chowdeckService.config;
    const tracked = trackedFetch(
      name === CHOWDECK_TOOLS.confirmCheckout
        ? Math.max(timeoutMs, CONFIRM_CHECKOUT_TIMEOUT_MS)
        : timeoutMs,
    );
    const authProvider = this.authProvider(userId);
    let client: MCPClient | null = null;

    try {
      client = await this.openClient(tracked, authProvider);

      const data = this.resultData(
        userId,
        name,
        await client.callTool({ name, arguments: args }),
      );

      await this.forgetStaleDefault(userId, name, data);

      this.logToolCall(userId, name, startedAt, {
        ok: true,
        bytes: byteSize(data),
        ...loggedIds(args),
      });

      return data;
    } catch (error) {
      const code = await this.failureCode(error, tracked, authProvider);

      this.logToolCall(userId, name, startedAt, {
        ok: false,
        code,
        error: errorName(error),
        ...loggedIds(args),
      });

      throw chowdeckError(code, chowdeckRefusal(error) ?? undefined);
    } finally {
      await client?.close().catch(() => undefined);
    }
  }

  // The allowlisted, trimmed Chowdeck tools for one agent turn, over one
  // client the caller closes. Without a working connection, why not.
  async toolsFor(context: SessionContext): Promise<ChowdeckTurn> {
    const { userId } = context;
    const state = await this.chowdeckService.turnState(userId);

    if (state.status !== 'connected') return { status: state.status };

    const tracked = trackedFetch(this.chowdeckService.config.timeoutMs);
    const authProvider = this.authProvider(userId);
    let client: MCPClient | null = null;

    try {
      client = await this.openClient(tracked, authProvider);

      const definitions = await this.definitions(
        userId,
        state.generation,
        client,
      );

      const open = client;

      return {
        status: 'connected',
        defaultAddress: state.defaultAddress,
        tools: this.agentTools(
          context,
          open,
          definitions,
          tracked,
          authProvider,
        ),
        close: () => open.close().catch(() => undefined),
      };
    } catch (error) {
      await client?.close().catch(() => undefined);
      const code = await this.failureCode(error, tracked, authProvider);

      this.logger.warn('Chowdeck tools unavailable for turn', {
        ...context,
        code,
        error: errorName(error),
      });

      return {
        status:
          code === 'chowdeck-reconnect-required'
            ? 'reconnect-required'
            : 'unavailable',
      };
    }
  }

  private authProvider(userId: string): MongoOAuthProvider {
    return MongoOAuthProvider.forUse(
      this.chowdeckService.providerDeps,
      new Types.ObjectId(userId),
    );
  }

  private openClient(
    tracked: TrackedFetch,
    authProvider: MongoOAuthProvider,
  ): Promise<MCPClient> {
    return createMCPClient({
      transport: {
        type: 'http',
        url: this.chowdeckService.config.mcpUrl,
        authProvider,
        fetch: tracked.fetch,
      },
      // Chowdeck's server expects initialize first.
      protocolVersionDiscovery: false,
      clientName: 'chowder',
    });
  }

  // Listed once per user every 10 minutes, and again after a refresh.
  private async definitions(
    userId: string,
    generation: number,
    client: MCPClient,
  ): Promise<ListToolsResult> {
    const cached = this.definitionsCache.get(userId);

    if (
      cached &&
      cached.generation === generation &&
      cached.expiresAt > Date.now()
    ) {
      return cached.definitions;
    }

    const definitions = allowedDefinitions(await client.listTools());
    const now = Date.now();

    for (const [cachedUser, entry] of this.definitionsCache) {
      if (entry.expiresAt <= now) this.definitionsCache.delete(cachedUser);
    }

    this.definitionsCache.set(userId, {
      generation,
      expiresAt: now + TOOL_DEFINITIONS_TTL_MS,
      definitions,
    });

    return definitions;
  }

  // Each tool fixes its arguments, trims its result and answers a failure
  // with a code and fixed text, plus Chowdeck's own reason for a refusal.
  private agentTools(
    context: SessionContext,
    client: MCPClient,
    definitions: ListToolsResult,
    tracked: TrackedFetch,
    authProvider: MongoOAuthProvider,
  ): ToolSet {
    const sdkTools = client.toolsFromDefinitions(definitions);
    const tools: ToolSet = {};
    // One call at a time: the calls share the client's fetch failures and the
    // token generation it read, so parallel calls would misjudge each other's errors.
    let queue: Promise<unknown> = Promise.resolve();

    for (const [name, sdkTool] of Object.entries(sdkTools)) {
      const allowed = ALLOWED_CHOWDECK_TOOLS[name];
      if (!allowed) continue;

      tools[name] = tool({
        description: [sdkTool.description, allowed.note]
          .filter(Boolean)
          .join('\n\n'),
        // Chowdeck's own JSON schema; the SDK validates the model's input with it.
        inputSchema: sdkTool.inputSchema as FlexibleSchema<
          Record<string, unknown>
        >,
        metadata: allowed.metadata,
        execute: (args, { abortSignal }) => {
          const call = queue.then(() =>
            this.runAgentTool(context, client, name, allowed, args, {
              tracked,
              authProvider,
              abortSignal,
            }),
          );

          queue = call.catch(() => undefined);
          return call;
        },
      });
    }

    return tools;
  }

  private async runAgentTool(
    context: SessionContext,
    client: MCPClient,
    name: string,
    allowed: AllowedChowdeckTool,
    args: Record<string, unknown>,
    { tracked, authProvider, abortSignal }: AgentToolCallContext,
  ) {
    const startedAt = Date.now();
    const logged = { sessionId: context.sessionId, ...loggedIds(args) };
    tracked.reset();
    let result: CallToolResult | undefined;

    try {
      result = await client.callTool({
        name,
        arguments: { ...args, ...allowed.fixedArgs },
        options: { signal: abortSignal },
      });

      const data = this.resultData(context.userId, name, result);

      const trimmed = AGENT_TRIMS[allowed.trim](data);

      await this.forgetStaleDefault(context.userId, name, data);

      this.logToolCall(context.userId, name, startedAt, {
        ok: true,
        bytes: byteSize(data),
        trimmedBytes: byteSize(trimmed),
        ...logged,
      });

      return { ok: true as const, data: trimmed };
    } catch (error) {
      const code = await this.failureCode(error, tracked, authProvider);

      this.logToolCall(context.userId, name, startedAt, {
        ok: false,
        code,
        error: errorName(error),
        ...logged,
      });

      // Chowdeck's own reason goes along, as it would to any MCP client.
      const reason =
        code === 'chowdeck-request-failed' && result
          ? refusalMessage(result)
          : null;

      const failure = chowdeckToolFailure(code, reason);

      return code === 'chowdeck-request-failed' && allowed.refusedMessage
        ? { ...failure, message: allowed.refusedMessage }
        : failure;
    }
  }

  // Listing the saved addresses, from the screen or the agent, forgets a
  // default the user deleted on Chowdeck.
  private async forgetStaleDefault(
    userId: string,
    tool: string,
    data: unknown,
  ): Promise<void> {
    if (tool !== CHOWDECK_TOOLS.savedAddresses) return;

    await this.chowdeckService.dropStaleDefault(
      userId,
      toSavedAddresses(data).map(({ id }) => id),
    );
  }

  // Any failed result is request-failed, whatever else it carries.
  private resultData(
    userId: string,
    tool: string,
    result: Awaited<ReturnType<MCPClient['callTool']>>,
  ): unknown {
    const data = toolResultData(result);

    if (result.isError || isFailedResult(data)) {
      this.logger.warn('Chowdeck tool refused', {
        userId,
        tool,
        reason: failureReason(result),
      });

      throw chowdeckError('chowdeck-request-failed', {
        message: refusalMessage(result),
        data,
      });
    }

    return data;
  }

  // A refused grant is cleared, so the next check says reconnect-required.
  private async failureCode(
    error: unknown,
    tracked: TrackedFetch,
    authProvider: MongoOAuthProvider,
  ) {
    const code = chowdeckFailureCode(error, tracked.failures());

    if (code === 'chowdeck-reconnect-required') {
      // The code still stands if this fails; the next refusal tries again.
      await authProvider
        .markReconnectRequired('call-refused')
        .catch((markError: unknown) =>
          this.logger.error('Chowdeck reconnect not recorded', {
            error: errorName(markError),
          }),
        );
    }

    return code;
  }

  private logToolCall(
    userId: string,
    tool: string,
    startedAt: number,
    outcome: ToolCallOutcome,
  ): void {
    this.logger.log('Chowdeck tool call', {
      userId,
      tool,
      ...outcome,
      durationMs: Date.now() - startedAt,
    });
  }
}

// The restaurant a call was for, so an empty menu can be explained later.
function loggedIds(args: Record<string, unknown>) {
  const vendorId = toNumber(args.vendor_id);
  const menuCategoryId = toNumber(args.menu_category_id);

  return {
    ...(vendorId === null ? {} : { vendorId }),
    ...(menuCategoryId === null ? {} : { menuCategoryId }),
  };
}

function byteSize(value: unknown): number {
  return JSON.stringify(value ?? null).length;
}
