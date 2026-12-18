import type {
  AnthropicLanguageModelOptions,
  AnthropicProvider,
} from '@ai-sdk/anthropic';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { SessionErrorCode } from '@chowder/contracts';
import {
  convertToModelMessages,
  createIdGenerator,
  isStepCount,
  isToolUIPart,
  pipeUIMessageStreamToResponse,
  smoothStream,
  readUIMessageStream,
  streamText,
  toUIMessageStream,
  type FinishReason,
  type SystemModelMessage,
  type LanguageModelUsage,
  type UIMessage,
  type UIMessageChunk,
} from 'ai';
import type { ServerResponse } from 'node:http';
import { ANTHROPIC } from '../../ai/ai.constants';
import { McpClientService } from '../../chowdeck/mcp/mcp-client.service';
import type { ChowdeckTurn } from '../../chowdeck/mcp/agent-tools/agent-tools.types';
import { offlineChowdeckTools } from '../../chowdeck/mcp/agent-tools/agent-tools.utils';
import { errorName } from '../../common/error-name';
import { isRecord } from '../../chowdeck/raw-values';
import { OrdersService } from '../../orders/orders.service';
import { QuotesService } from '../../orders/quotes.service';
import { ProfileService } from '../../profile/profile.service';
import { MessageUsage } from '../message.schema';
import { SessionsService } from '../sessions.service';
import type { ClaimedTurn } from '../sessions.types';
import { isCompactionPart } from '../sessions.utils';
import { AgentToolsFactory } from './agent-tools.factory';
import {
  AGENT_EFFORT,
  OFFLINE_CODES,
  AGENT_MAX_STEPS,
  AGENT_MODEL,
  AGENT_SYSTEM_PROMPT,
  CACHED,
  COMPACTION_INSTRUCTIONS,
  COMPACTION_TRIGGER_TOKENS,
  REPLY_FAILED_TEXT,
} from './agent.constants';
import type { RunningTurn, TurnFailure, TurnResult } from './agent.types';
import {
  droppedThinking,
  placeOrderOutput,
  profileSystemMessage,
  recommendationShown,
  turnSystemMessage,
} from './agent.utils';

const generateMessageId = createIdGenerator({ prefix: 'msg', size: 16 });

// Holds the end of the client's stream until the reply is saved or dropped. A
// drop the stream doesn't already show ends it with an error, not a blank reply.
function closeAfter(
  settled: Promise<TurnFailure | null>,
): TransformStream<UIMessageChunk, UIMessageChunk> {
  return new TransformStream<UIMessageChunk, UIMessageChunk>({
    async flush(controller) {
      const failure = await settled.catch(() => 'empty-reply' as const);

      if (failure === 'declined') {
        const errorText: SessionErrorCode = 'reply-declined';
        controller.enqueue({ type: 'error', errorText });
      } else if (failure === 'empty-reply') {
        controller.enqueue({ type: 'error', errorText: REPLY_FAILED_TEXT });
      }
    },
  });
}

// Closes the turn's Chowdeck client, whenever and however its opening ends.
async function closeChowdeck(opening: Promise<ChowdeckTurn>): Promise<void> {
  const chowdeck = await opening.catch(() => null);
  if (chowdeck?.status === 'connected') await chowdeck.close();
}

// Something the user sees: text other than a compaction summary, or a tool step.
function isAnswerPart(part: UIMessage['parts'][number]): boolean {
  if (isToolUIPart(part)) return true;

  return (
    part.type === 'text' && !isCompactionPart(part) && part.text.trim() !== ''
  );
}

// Logs carry ids, counts and durations only: never profile, document or
// message content.
@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);
  // Keyed by session id. In memory, as the turn lock assumes one instance.
  private readonly running = new Map<string, RunningTurn>();

  constructor(
    @Inject(ANTHROPIC) private readonly anthropic: AnthropicProvider,
    private readonly sessionsService: SessionsService,
    private readonly profileService: ProfileService,
    private readonly agentToolsFactory: AgentToolsFactory,
    private readonly mcpClientService: McpClientService,
    private readonly ordersService: OrdersService,
    private readonly quotesService: QuotesService,
  ) {}

  // Streams the reply to `response` while consuming a copy here, so the
  // reply is saved even if the client goes away. Always releases the lock.
  async runTurn(turn: ClaimedTurn, response: ServerResponse): Promise<void> {
    const context = { userId: turn.userId, sessionId: turn.sessionId };
    const startedAt = Date.now();
    // Once the reply is being saved, that path releases the lock itself.
    let settled: Promise<TurnFailure | null> | undefined;
    const stop = new AbortController();
    let markDone!: () => void;
    let opening: Promise<ChowdeckTurn> | undefined;

    const done = new Promise<void>((resolve) => {
      markDone = resolve;
    });

    const running: RunningTurn = { messageId: turn.messageId, stop, done };
    this.running.set(turn.sessionId, running);

    try {
      this.logger.log('Agent turn started', context);

      opening = this.mcpClientService.toolsFor(context);

      const [history, chowdeck] = await Promise.all([
        this.sessionsService.turnHistory(turn),
        opening,
      ]);

      const tools = this.agentToolsFactory.build(
        context,
        turn.messageId,
        chowdeck.status === 'connected'
          ? chowdeck.tools
          : offlineChowdeckTools(OFFLINE_CODES[chowdeck.status]),
      );

      let stopReason: string | undefined;

      const result = streamText({
        model: this.anthropic(AGENT_MODEL),
        instructions: await this.systemMessages(turn, chowdeck),
        messages: await convertToModelMessages(history, { tools }),
        tools,
        toolChoice: 'auto',
        stopWhen: [isStepCount(AGENT_MAX_STEPS), recommendationShown],
        abortSignal: stop.signal,
        // Evens out the model's bursts into a steady word-by-word stream.
        experimental_transform: smoothStream(),
        onStepEnd: (step) => {
          stopReason = step.rawFinishReason;
          const dropped = droppedThinking(step.providerMetadata);

          if (dropped.blocks > 0) {
            this.logger.warn('Agent turn dropped thinking blocks', {
              ...context,
              ...dropped,
            });
          }
        },
        providerOptions: {
          anthropic: {
            effort: AGENT_EFFORT,
            // Caches the history up to the last block, so each step of a turn
            // (and a reply within five minutes) reads it at a tenth of the price.
            cacheControl: { type: 'ephemeral' },
            // Saved thinking is bound to the prompt and tools it was written
            // under; after a change, unmatched blocks are left out, not rejected.
            thinking: {
              type: 'adaptive',
              blockBinding: { prefixMismatchBehavior: 'drop_block' },
            },
            sendReasoning: true,
            // One tool call per step, so two orders come as two cards, one
            // after the other, each confirmed on its own.
            disableParallelToolUse: true,
            contextManagement: {
              edits: [
                {
                  type: 'compact_20260112',
                  trigger: {
                    type: 'input_tokens',
                    value: COMPACTION_TRIGGER_TOKENS,
                  },
                  instructions: COMPACTION_INSTRUCTIONS,
                },
              ],
            },
          } satisfies AnthropicLanguageModelOptions,
        },
      });

      const [toClient, toServer] = toUIMessageStream({
        stream: result.stream,
        tools,
        originalMessages: history,
        generateMessageId,
        sendReasoning: true,
        // Tool errors are stored exactly as the model saw them, since the
        // history it is sent later must match what it already read.
        redactToolErrors: false,
        onError: (error) => {
          this.logger.error('Agent turn stream failed', {
            ...context,
            error: errorName(error),
          });

          return REPLY_FAILED_TEXT;
        },
      }).tee();

      // A continued reply is read on top of the parts it already has.
      const continued = turn.continues
        ? history.findLast((message) => message.id === turn.continues)
        : undefined;

      // Saved and unlocked before the response ends, so the client's next
      // message never finds this turn still running.
      settled = this.saveReply(
        turn,
        result,
        () => stopReason,
        toServer,
        startedAt,
        continued,
      ).finally(() => this.sessionsService.releaseTurn(turn));

      // A client that disconnects only stops its own copy of the stream.
      await pipeUIMessageStreamToResponse({
        response,
        stream: toClient.pipeThrough(closeAfter(settled)),
      }).catch(() => undefined);

      await settled;
    } catch (error) {
      this.logger.error('Agent turn crashed', {
        ...context,
        error: errorName(error),
        durationMs: Date.now() - startedAt,
      });

      if (!response.headersSent) response.writeHead(500).end();
    } finally {
      if (opening) await closeChowdeck(opening);
      if (!settled) await this.sessionsService.releaseTurn(turn);

      if (this.running.get(turn.sessionId) === running) {
        this.running.delete(turn.sessionId);
      }

      markDone();
    }
  }

  // Stops the turn answering `messageId`, if it is running, and waits until
  // its lock is released. Unlike a disconnect, a stop saves none of the reply.
  async stopTurn(userId: string, messageId: string): Promise<void> {
    const sessionId = await this.sessionsService.chatId(userId);

    const running = this.running.get(sessionId);
    if (running?.messageId !== messageId) return;

    this.logger.log('Agent turn stop requested', { userId, sessionId });
    running.stop.abort();
    await running.done;
  }

  // Saves the reply, or drops it whole and says why: a failed one may hold
  // unsigned thinking that breaks later requests. A saved meal plan stays.
  private async saveReply(
    turn: ClaimedTurn,
    result: TurnResult,
    // The provider's own reason the last step ended, such as Anthropic's `refusal`.
    stopReason: () => string | undefined,
    stream: ReadableStream<UIMessageChunk>,
    startedAt: number,
    continued: UIMessage | undefined,
  ): Promise<TurnFailure | null> {
    const context = { userId: turn.userId, sessionId: turn.sessionId };
    let turnFailure: TurnFailure | null = null;
    let finishReason: FinishReason | undefined;

    const reply = await this.readReply(
      stream.pipeThrough(
        new TransformStream<UIMessageChunk, UIMessageChunk>({
          transform(chunk, controller) {
            // A stop counts like an error: none of the reply is kept.
            if (chunk.type === 'error') turnFailure = 'stream-error';
            if (chunk.type === 'abort') turnFailure = 'stopped';
            if (chunk.type === 'finish') finishReason = chunk.finishReason;
            controller.enqueue(chunk);
          },
        }),
      ),
      continued,
    ).catch((error: unknown) => {
      this.logger.error('Agent reply unreadable', {
        ...context,
        error: errorName(error),
      });
      turnFailure = 'stream-error';
      return null;
    });

    turnFailure ??= await this.unanswered(turn, reply, finishReason);
    const providerStopReason = stopReason();

    // A reply carried on after Confirm may already have placed the order:
    // its call keeps a result, or the history can't be sent again.
    if (turnFailure && continued) {
      await this.settleApprovedCalls(turn, continued);
    }

    if (turnFailure) {
      this.logger.warn('Agent turn not saved', {
        ...context,
        reason: turnFailure,
        finishReason,
        stopReason: providerStopReason,
        durationMs: Date.now() - startedAt,
      });

      return turnFailure;
    }

    if (!reply) return 'empty-reply';

    const usage = this.toUsage(await result.totalUsage);

    if (continued) {
      await this.sessionsService.extendAssistantMessage(turn, reply, usage);
    } else {
      await this.sessionsService.appendAssistantMessage(turn, reply, usage);
    }

    if (reply.parts.some(isCompactionPart)) {
      this.logger.log('Session context compacted', context);
    }

    this.logger.log('Agent turn finished', {
      ...context,
      finishReason,
      stopReason: providerStopReason,
      steps: (await result.steps).length,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cacheReadTokens: usage.cacheReadTokens,
      cacheWriteTokens: usage.cacheWriteTokens,
      durationMs: Date.now() - startedAt,
    });

    return null;
  }

  // Why a finished reply can't be kept. A declined message is taken back (unless
  // its tools already saved something) or later turns fail too.
  private async unanswered(
    turn: ClaimedTurn,
    reply: UIMessage | null,
    finishReason: FinishReason | undefined,
  ): Promise<TurnFailure | null> {
    const ranTools = reply?.parts.some(isToolUIPart) ?? false;

    if (finishReason === 'content-filter' && !ranTools) {
      await this.sessionsService.withdrawUserMessage(turn);
      return 'declined';
    }

    return reply?.parts.some(isAnswerPart) ? null : 'empty-reply';
  }

  // Static prompt and profile, each cached, then today's date, the Chowdeck
  // connection and open orders, which change between turns.
  private async systemMessages(
    turn: ClaimedTurn,
    chowdeck: ChowdeckTurn,
  ): Promise<SystemModelMessage[]> {
    const [profile, openOrders] = await Promise.all([
      this.profileService.findByUserId(turn.userId),
      this.ordersService.open(turn.userId),
    ]);

    if (!profile) throw new Error('Profile missing');

    return [
      { role: 'system', content: AGENT_SYSTEM_PROMPT, providerOptions: CACHED },
      {
        role: 'system',
        content: profileSystemMessage(profile),
        providerOptions: CACHED,
      },
      {
        role: 'system',
        content: turnSystemMessage(new Date(), chowdeck, openOrders),
      },
    ];
  }

  // Gives each approved place_order call without a result the quote's real
  // outcome, read from the quote rather than from the lost reply.
  private async settleApprovedCalls(
    turn: ClaimedTurn,
    message: UIMessage,
  ): Promise<void> {
    const context = { userId: turn.userId, sessionId: turn.sessionId };

    const parts = await Promise.all(
      message.parts.map(async (part) => {
        if (
          !isToolUIPart(part) ||
          part.state !== 'approval-responded' ||
          !part.approval.approved
        ) {
          return part;
        }

        const quoteId = isRecord(part.input) ? part.input.quote_id : undefined;
        const result =
          typeof quoteId === 'string'
            ? await this.quotesService.outcome(context, quoteId)
            : ({ status: 'not-placed', reason: null } as const);

        return {
          ...part,
          state: 'output-available' as const,
          approval: { ...part.approval, approved: true as const },
          output: placeOrderOutput(result),
        };
      }),
    );

    await this.sessionsService.replaceAssistantParts(turn, message.id, parts);
    this.logger.warn('Approved calls settled after a failed reply', context);
  }

  // The last state of the streamed reply, with every part as produced.
  private async readReply(
    stream: ReadableStream<UIMessageChunk>,
    continued: UIMessage | undefined,
  ): Promise<UIMessage | null> {
    let reply: UIMessage | null = null;
    let unreadable: { error: unknown } | null = null;

    for await (const message of readUIMessageStream({
      stream,
      message: continued,
      // A chunk the reader can't apply ends the stream early, so the reply
      // would be saved cut short without this.
      onError: (error) => {
        unreadable = { error };
      },
    })) {
      reply = message;
    }

    // Set from the callback, which narrowing can't see.
    const failed = unreadable as { error: unknown } | null;
    if (failed) throw failed.error;
    return reply;
  }

  private toUsage(total: LanguageModelUsage): MessageUsage {
    const usage = new MessageUsage();
    usage.model = AGENT_MODEL;
    usage.inputTokens = total.inputTokens ?? 0;
    usage.outputTokens = total.outputTokens ?? 0;
    usage.cacheReadTokens = total.inputTokenDetails.cacheReadTokens ?? 0;
    usage.cacheWriteTokens = total.inputTokenDetails.cacheWriteTokens ?? 0;

    return usage;
  }
}
