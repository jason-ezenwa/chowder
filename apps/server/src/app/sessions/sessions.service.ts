import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  SESSION_LIMITS,
  type ChatMessagesPage,
  type ChatResponse,
  type UsageCount,
  type UsageResponse,
} from '@chowder/contracts';
import type { UIMessage } from 'ai';
import { ClientSession, Connection, Model, QueryFilter, Types } from 'mongoose';
import { isDuplicateKeyError } from '../../lib/mongo-errors/mongo-errors';
import type { ChatMessagesDto } from './dto/chat-messages.dto';
import type { TurnApprovalDto, TurnMessageDto } from './dto/run-turn.dto';
import { Message, MessageDocument, MessageUsage } from './message.schema';
import { AgentSession, AgentSessionDocument } from './session.schema';
import {
  monthlyMessageLimitError,
  noPendingApprovalError,
  nothingToAnswerError,
  turnRunningError,
} from './session-errors';
import {
  MOVED_ON_REASON,
  NEWEST_FIRST,
  OLDEST_FIRST,
} from './sessions.constants';
import type {
  ClaimedLock,
  ClaimedTurn,
  LatestMessage,
  MessagePosition,
} from './sessions.types';
import {
  answerApprovals,
  monthlyPeriod,
  pendingApprovalIds,
  statusOf,
  toSessionMessage,
} from './sessions.utils';

// Each user has one chat, created by their first message.
@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    @InjectModel(AgentSession.name)
    private readonly sessionModel: Model<AgentSessionDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  // The chat and its latest page, oldest first. An empty chat before the
  // first message.
  async chat(userId: string): Promise<ChatResponse> {
    const session = await this.findChat(userId);
    const usage = await this.usageCount(session);

    if (!session) {
      return {
        id: null,
        status: 'ready',
        messages: [],
        hasEarlier: false,
        usage,
      };
    }

    const page = await this.pageBefore(
      session._id,
      null,
      SESSION_LIMITS.chatPageSize,
    );

    return { id: session.id, status: statusOf(session), ...page, usage };
  }

  // The page of messages before `before`, oldest first.
  async earlier(
    userId: string,
    { before, limit }: ChatMessagesDto,
  ): Promise<ChatMessagesPage> {
    const session = await this.findChat(userId);
    if (!session) throw new NotFoundException('Chat not found');

    const anchor = await this.messageModel
      .findOne({ session: session._id, uiId: before })
      .select('createdAt');

    if (!anchor) throw new BadRequestException('Unknown message');

    return this.pageBefore(
      session._id,
      anchor,
      limit ?? SESSION_LIMITS.chatPageSize,
    );
  }

  async usage(userId: string): Promise<UsageResponse> {
    const chat = await this.findChat(userId);
    return this.usageCount(chat);
  }

  // One atomic update takes the lock, so only one of two overlapping turns
  // runs. With a message, the same transaction checks the limit and stores it.
  async claimTurn(
    userId: string,
    sent: TurnMessageDto | undefined,
  ): Promise<ClaimedTurn> {
    const chat = sent
      ? await this.findOrCreateChat(userId)
      : await this.findChat(userId);

    if (!chat) throw nothingToAnswerError();

    // A retried request runs on the message it already stored, so the
    // message is never stored or counted twice.
    const message =
      sent &&
      !(await this.messageModel.exists({
        session: chat._id,
        uiId: sent.id,
        role: 'user',
      }))
        ? sent
        : undefined;

    const startedAt = new Date();

    const claimed = await this.connection
      .transaction(async (transaction) => {
        const session = await this.sessionModel.findOneAndUpdate(
          { _id: chat._id, turnStartedAt: null },
          { $set: { turnStartedAt: startedAt } },
          { returnDocument: 'after', session: transaction },
        );

        if (session && message) {
          await this.assertUnderMonthlyLimit(userId, chat._id, transaction);
          await this.denyPendingApprovals(session._id, transaction);
          await this.insertUserMessage(session._id, message, transaction);
        }

        return session;
      })
      .catch((error: unknown) => {
        // The same message, sent twice at once: the other request has it.
        if (isDuplicateKeyError(error)) throw turnRunningError();
        throw error;
      });

    if (!claimed) throw turnRunningError();

    if (message) {
      return {
        userId,
        sessionId: claimed.id,
        startedAt,
        messageId: message.id,
      };
    }

    try {
      const messageId = await this.unansweredMessageId(claimed._id);
      return { userId, sessionId: claimed.id, startedAt, messageId };
    } catch (error) {
      await this.releaseTurn({ sessionId: claimed.id, startedAt });
      throw error;
    }
  }

  // Takes the lock to carry on the latest reply, which must be waiting on
  // this approval. The answer is stored on its part; no message is counted.
  async claimApprovalTurn(
    userId: string,
    approval: TurnApprovalDto,
  ): Promise<ClaimedTurn> {
    const chat = await this.findChat(userId);
    if (!chat) throw noPendingApprovalError();

    const startedAt = new Date();

    const claimed = await this.connection.transaction(async (transaction) => {
      const session = await this.sessionModel.findOneAndUpdate(
        { _id: chat._id, turnStartedAt: null },
        { $set: { turnStartedAt: startedAt } },
        { returnDocument: 'after', session: transaction },
      );

      if (!session) throw turnRunningError();

      const [last, asked] = await this.lastTwo(session._id, transaction);

      if (
        last?.role !== 'assistant' ||
        asked?.role !== 'user' ||
        !pendingApprovalIds(last.parts).includes(approval.id)
      ) {
        throw noPendingApprovalError();
      }

      await this.messageModel.updateOne(
        { _id: last._id },
        {
          $set: {
            parts: answerApprovals(last.parts, [approval.id], {
              approved: approval.approved,
            }),
          },
        },
        { session: transaction },
      );

      return { session, continues: last.uiId, messageId: asked.uiId };
    });

    this.logger.log('Approval answered', {
      userId,
      sessionId: claimed.session.id,
      approved: approval.approved,
    });

    return {
      userId,
      sessionId: claimed.session.id,
      startedAt,
      messageId: claimed.messageId,
      continues: claimed.continues,
    };
  }

  // Only this turn's own stamp is cleared, never a later turn's.
  async releaseTurn({ sessionId, startedAt }: ClaimedLock): Promise<void> {
    await this.sessionModel.updateOne(
      { _id: new Types.ObjectId(sessionId), turnStartedAt: startedAt },
      { $set: { turnStartedAt: null } },
    );
  }

  // A restart kills any running turn. Assumes a single server instance.
  async clearTurnLocks(): Promise<number> {
    const { modifiedCount } = await this.sessionModel.updateMany(
      { turnStartedAt: { $ne: null } },
      { $set: { turnStartedAt: null } },
    );

    return modifiedCount;
  }

  // From the user message the latest compaction part answers: Claude ignores
  // everything before that part, and a request must open on a user turn.
  async turnHistory({ sessionId }: ClaimedTurn): Promise<UIMessage[]> {
    const session = new Types.ObjectId(sessionId);

    const compacted = await this.messageModel
      .findOne({
        session,
        role: 'assistant',
        'parts.providerMetadata.anthropic.type': 'compaction',
      })
      .sort(NEWEST_FIRST)
      .select('createdAt');

    const asked =
      compacted &&
      (await this.messageModel
        .findOne({ session, role: 'user', ...this.before(compacted) })
        .sort(NEWEST_FIRST)
        .select('createdAt'));

    const start = asked ?? compacted;

    const messages = await this.messageModel
      .find({ session, ...(start && this.from(start)) })
      .sort(OLDEST_FIRST)
      .lean();

    return messages.map(({ uiId, role, parts }) => ({ id: uiId, role, parts }));
  }

  // A continued reply keeps its id and earlier parts, so nothing the model
  // already read changes. Usage adds up across the reply's turns.
  async extendAssistantMessage(
    turn: ClaimedTurn,
    message: UIMessage,
    usage: MessageUsage,
  ): Promise<void> {
    await this.messageModel.updateOne(
      {
        session: new Types.ObjectId(turn.sessionId),
        uiId: message.id,
        role: 'assistant',
      },
      {
        $set: { parts: message.parts, 'usage.model': usage.model },
        $inc: {
          'usage.inputTokens': usage.inputTokens,
          'usage.outputTokens': usage.outputTokens,
          'usage.cacheReadTokens': usage.cacheReadTokens,
          'usage.cacheWriteTokens': usage.cacheWriteTokens,
        },
      },
    );
  }

  // Puts back an assistant message's parts after its continued reply failed.
  async replaceAssistantParts(
    turn: ClaimedTurn,
    uiId: string,
    parts: UIMessage['parts'],
  ): Promise<void> {
    await this.messageModel.updateOne(
      { session: new Types.ObjectId(turn.sessionId), uiId, role: 'assistant' },
      { $set: { parts } },
    );
  }

  // Appended once; afterwards only a continued reply extends it.
  async appendAssistantMessage(
    turn: ClaimedTurn,
    message: UIMessage,
    usage: MessageUsage,
  ): Promise<void> {
    const stored = new Message();
    stored.session = new Types.ObjectId(turn.sessionId);
    stored.uiId = message.id;
    stored.role = 'assistant';
    stored.parts = message.parts;
    stored.usage = usage;

    await new this.messageModel(stored).save();
  }

  // Takes back the message a turn holding the lock answers, which also gives
  // its slot in the monthly limit back.
  async withdrawUserMessage({
    sessionId,
    messageId,
  }: ClaimedTurn): Promise<void> {
    await this.messageModel.deleteOne({
      session: new Types.ObjectId(sessionId),
      uiId: messageId,
      role: 'user',
    });
  }

  // The user's chat id, for routes that act on it. 404 before the first
  // message.
  async chatId(userId: string): Promise<string> {
    const session = await this.findChat(userId);
    if (!session) throw new NotFoundException('Chat not found');

    return session.id;
  }

  private findChat(userId: string): Promise<AgentSessionDocument | null> {
    return this.sessionModel.findOne({ user: new Types.ObjectId(userId) });
  }

  // The unique index on `user` keeps two first messages sent at once to one
  // chat: the loser of the race reads the winner's.
  private async findOrCreateChat(
    userId: string,
  ): Promise<AgentSessionDocument> {
    const user = new Types.ObjectId(userId);

    const created = await this.sessionModel
      .updateOne(
        { user },
        { $setOnInsert: { user, turnStartedAt: null } },
        { upsert: true },
      )
      .catch((error: unknown) => {
        if (isDuplicateKeyError(error)) return null;
        throw error;
      });

    if (created?.upsertedCount) this.logger.log('Chat created', { userId });

    const session = await this.findChat(userId);
    if (!session) throw new Error('Chat missing after upsert');

    return session;
  }

  private async usageCount(
    session: AgentSessionDocument | null,
  ): Promise<UsageCount> {
    const { start, resetsAt } = monthlyPeriod(new Date());

    return {
      used: session ? await this.countUserMessagesSince(session._id, start) : 0,
      limit: SESSION_LIMITS.userMessagesPerMonth,
      resetsAt: resetsAt.toISOString(),
    };
  }

  // Counted inside the claim's transaction, which holds the lock, so no
  // other message can be stored between the count and the insert.
  private async assertUnderMonthlyLimit(
    userId: string,
    sessionId: Types.ObjectId,
    transaction: ClientSession,
  ): Promise<void> {
    const { start, resetsAt } = monthlyPeriod(new Date());
    const limit = SESSION_LIMITS.userMessagesPerMonth;

    const used = await this.countUserMessagesSince(
      sessionId,
      start,
      transaction,
    );

    if (used < limit) return;

    this.logger.warn('Monthly message limit reached', { userId, used, limit });

    throw monthlyMessageLimitError({
      used,
      limit,
      resetsAt: resetsAt.toISOString(),
    });
  }

  private countUserMessagesSince(
    sessionId: Types.ObjectId,
    start: Date,
    transaction?: ClientSession,
  ): Promise<number> {
    return this.messageModel
      .countDocuments({
        session: sessionId,
        role: 'user',
        createdAt: { $gte: start },
      })
      .session(transaction ?? null);
  }

  // Up to `limit` messages before `anchor` (or the newest, with none),
  // returned oldest first.
  private async pageBefore(
    sessionId: Types.ObjectId,
    anchor: MessagePosition | null,
    limit: number,
  ): Promise<ChatMessagesPage> {
    const found = await this.messageModel
      .find({
        session: sessionId,
        ...(anchor && this.before(anchor)),
      })
      .sort(NEWEST_FIRST)
      .limit(limit + 1)
      .lean();

    return {
      messages: found
        .slice(0, limit)
        .reverse()
        .map(({ uiId, role, parts }) =>
          toSessionMessage({ id: uiId, role, parts }),
        ),
      hasEarlier: found.length > limit,
    };
  }

  // Messages stored before `position`.
  private before({
    _id,
    createdAt,
  }: MessagePosition): QueryFilter<MessageDocument> {
    return {
      $or: [
        { createdAt: { $lt: createdAt } },
        { createdAt, _id: { $lt: _id } },
      ],
    };
  }

  // Messages from `position` on, itself included.
  private from({
    _id,
    createdAt,
  }: MessagePosition): QueryFilter<MessageDocument> {
    return {
      $or: [
        { createdAt: { $gt: createdAt } },
        { createdAt, _id: { $gte: _id } },
      ],
    };
  }

  // The uiId of the last message, which must be the user's.
  private async unansweredMessageId(
    sessionId: Types.ObjectId,
  ): Promise<string> {
    const last = await this.messageModel
      .findOne({ session: sessionId })
      .sort(NEWEST_FIRST);

    if (last?.role !== 'user') throw nothingToAnswerError();

    return last.uiId;
  }

  // A new message means the user moved on from a confirmation card, so its
  // tool call is answered as declined before the message lands.
  private async denyPendingApprovals(
    sessionId: Types.ObjectId,
    transaction: ClientSession,
  ): Promise<void> {
    const [last] = await this.lastTwo(sessionId, transaction);
    if (last?.role !== 'assistant') return;

    const pending = pendingApprovalIds(last.parts);
    if (pending.length === 0) return;

    await this.messageModel.updateOne(
      { _id: last._id },
      {
        $set: {
          parts: answerApprovals(last.parts, pending, {
            approved: false,
            reason: MOVED_ON_REASON,
          }),
        },
      },
      { session: transaction },
    );
  }

  // The newest message and the one before it.
  private lastTwo(
    sessionId: Types.ObjectId,
    transaction: ClientSession,
  ): Promise<LatestMessage[]> {
    return this.messageModel
      .find({ session: sessionId })
      .sort(NEWEST_FIRST)
      .limit(2)
      .select('role uiId parts')
      .session(transaction)
      .lean<LatestMessage[]>()
      .exec();
  }

  private async insertUserMessage(
    sessionId: Types.ObjectId,
    { id, text }: TurnMessageDto,
    transaction: ClientSession,
  ): Promise<void> {
    const message = new Message();
    message.session = sessionId;
    message.uiId = id;
    message.role = 'user';
    message.parts = [{ type: 'text', text }];
    message.usage = null;

    await new this.messageModel(message).save({ session: transaction });
  }
}
