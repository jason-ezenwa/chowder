import { Injectable, Logger } from '@nestjs/common';
import {
  noteInputSchema,
  type ToolDisplayMetadata,
} from '@chowder/contracts';
import { tool, type ToolSet } from 'ai';
import type { SessionContext } from '../../common/common.types';
import { errorName } from '../../common/error-name';
import { DocumentsService } from '../../documents/documents.service';
import { TOOL_FAILURE } from './agent.constants';

// The ids come from the signed-in request and are captured here, never
// taken from the model's input. Each tool only calls a service method.
@Injectable()
export class AgentToolsFactory {
  private readonly logger = new Logger(AgentToolsFactory.name);

  constructor(private readonly documentsService: DocumentsService) {}

  // Saves a note beside the chat, such as a shortlist or a week of lunches.
  build(context: SessionContext): ToolSet {
    return {
      save_note: tool({
        description:
          'Saves a note beside the chat: a short name and a Markdown body. Every save is a new note.',
        inputSchema: noteInputSchema,
        metadata: {
          icon: 'note',
          active: 'Saving a note',
          done: 'Saved a note',
          failed: "Couldn't save the note",
        } satisfies ToolDisplayMetadata,
        execute: (input, { abortSignal }) =>
          this.guarded(context, abortSignal, 'save_note', async () => {
            const document = await this.documentsService.createNote(
              context,
              input,
            );

            this.logToolCall(context, 'save_note', true);

            return { document };
          }),
      }),
    };
  }

  // A throwing tool answers with a fixed failure, so no internal error text
  // reaches the model, history or browser. After a stop it does nothing.
  private async guarded<T>(
    context: SessionContext,
    abortSignal: AbortSignal | undefined,
    toolName: string,
    run: () => Promise<T>,
  ): Promise<T | typeof TOOL_FAILURE> {
    if (abortSignal?.aborted) {
      this.logToolCall(context, toolName, false, { reason: 'turn-stopped' });
      return TOOL_FAILURE;
    }

    try {
      return await run();
    } catch (error) {
      this.logToolCall(context, toolName, false, {
        reason: 'tool-failed',
        error: errorName(error),
      });

      return TOOL_FAILURE;
    }
  }

  private logToolCall(
    { userId, sessionId }: SessionContext,
    toolName: string,
    ok: boolean,
    extra: Record<string, unknown> = {},
  ): void {
    this.logger.log('Agent tool called', {
      userId,
      sessionId,
      tool: toolName,
      ok,
      ...extra,
    });
  }
}
