import { Injectable, Logger } from '@nestjs/common';
import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';
import { Types } from 'mongoose';
import { errorName } from '../../common/error-name';
import { chowdeckError } from '../chowdeck-errors';
import { ChowdeckService } from '../chowdeck.service';
import type { ChowdeckTool } from '../chowdeck.types';
import { chowdeckFailureCode } from '../chowdeck.utils';
import { MongoOAuthProvider } from '../oauth/mongo-oauth-provider';
import { trackedFetch } from './chowdeck-fetch';
import { isFailedResult, toolResultData } from './mcp.utils';

// Calls Chowdeck's MCP tools for one user, through a client that signs in
// with their stored grant and refreshes it on a 401.
@Injectable()
export class McpClientService {
  private readonly logger = new Logger(McpClientService.name);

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
    const { fetch, failures } = trackedFetch(
      this.chowdeckService.config.timeoutMs,
    );
    const authProvider = MongoOAuthProvider.forUse(
      this.chowdeckService.providerDeps,
      new Types.ObjectId(userId),
    );
    let client: MCPClient | null = null;

    try {
      client = await createMCPClient({
        transport: {
          type: 'http',
          url: this.chowdeckService.config.mcpUrl,
          authProvider,
          fetch,
        },
        // Chowdeck's server expects initialize first.
        protocolVersionDiscovery: false,
        clientName: 'chowder',
      });

      const result = await client.callTool({ name, arguments: args });

      const data = toolResultData(result);

      // Any failed result is request-failed, whatever else it carries.
      if (result.isError || isFailedResult(data)) {
        throw chowdeckError('chowdeck-request-failed');
      }

      this.logToolCall(userId, name, startedAt, {
        ok: true,
        bytes: JSON.stringify(data ?? null).length,
      });

      return data;
    } catch (error) {
      const code = chowdeckFailureCode(error, failures());

      if (code === 'chowdeck-reconnect-required') {
        await authProvider.markReconnectRequired('call-refused');
      }

      this.logToolCall(userId, name, startedAt, {
        ok: false,
        code,
        error: errorName(error),
      });

      throw chowdeckError(code);
    } finally {
      await client?.close().catch(() => undefined);
    }
  }

  // Address results aren't trimmed, so their size is logged once.
  private logToolCall(
    userId: string,
    tool: ChowdeckTool,
    startedAt: number,
    outcome:
      { ok: true; bytes: number } | { ok: false; code: string; error: string },
  ): void {
    this.logger.log('Chowdeck tool call', {
      userId,
      tool,
      ...outcome,
      durationMs: Date.now() - startedAt,
    });
  }
}
