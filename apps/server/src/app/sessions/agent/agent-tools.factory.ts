import { Injectable, Logger } from '@nestjs/common';
import {
  noteInputSchema,
  recommendMealsInputSchema,
  saveMealPlanInputSchema,
  showChowdeckConnectInputSchema,
  type ToolDisplayMetadata,
} from '@chowder/contracts';
import { tool, type ToolSet } from 'ai';
import type { SessionContext } from '../../common/common.types';
import { errorName } from '../../common/error-name';
import { DocumentsService } from '../../documents/documents.service';
import { MealPlansService } from '../../meal-plans/meal-plans.service';
import { TOOL_FAILURE } from './agent.constants';

// The ids come from the signed-in request and are captured here, never
// taken from the model's input. Each tool only calls a service method.
@Injectable()
export class AgentToolsFactory {
  private readonly logger = new Logger(AgentToolsFactory.name);

  constructor(
    private readonly documentsService: DocumentsService,
    private readonly mealPlansService: MealPlansService,
  ) {}

  // Our own tools, then whatever Chowdeck tools this turn has.
  // `messageId`: the user message the turn answers.
  build(
    context: SessionContext,
    messageId: string,
    chowdeckTools: ToolSet = {},
  ): ToolSet {
    return {
      ...chowdeckTools,
      recommend_meals: tool({
        description:
          'Shows dishes found on Chowdeck to the user as a card: one row per dish, with its photo, restaurant and price. Use it whenever you present dishes, even one. Every dish must come from a Chowdeck result in this chat, with its real name, restaurant, price in kobo, image URL, restaurant id and item id copied exactly. Saves nothing. Write one short line before calling it and nothing after; the card shows the details.',
        inputSchema: recommendMealsInputSchema,
        metadata: {
          icon: 'bowl',
          active: 'Picking dishes',
          done: 'Picked dishes',
          failed: "Couldn't show the dishes",
        } satisfies ToolDisplayMetadata,
        execute: (_input, { abortSignal }) =>
          this.guarded(context, abortSignal, 'recommend_meals', async () => {
            this.logToolCall(context, 'recommend_meals', true);
            return { ok: true as const };
          }),
      }),
      save_meal_plan: tool({
        description:
          "Saves the user's meal plan for a week, replacing their current one. It shows in Profile › Meal plan. weekOf is the Monday the week starts on (YYYY-MM-DD). Give each day at most once; a dish may repeat across days. Every dish must come from a Chowdeck result in this chat, copied exactly.",
        inputSchema: saveMealPlanInputSchema,
        metadata: {
          icon: 'calendar',
          active: 'Saving your meal plan',
          done: 'Saved your meal plan',
          failed: "Couldn't save your meal plan",
        } satisfies ToolDisplayMetadata,
        execute: (input, { abortSignal }) =>
          this.guarded(context, abortSignal, 'save_meal_plan', async () => {
            const plan = await this.mealPlansService.save(
              context,
              messageId,
              input,
            );

            this.logToolCall(context, 'save_meal_plan', true);

            return { ok: true as const, plan };
          }),
      }),
      show_chowdeck_connect: tool({
        description:
          "Shows a card with a button that connects the user's Chowdeck account (reason connect), or signs them in to Chowdeck again (reason reconnect). Use it when Chowdeck is needed and the user isn't connected, or needs to reconnect.",
        inputSchema: showChowdeckConnectInputSchema,
        metadata: {
          icon: 'plug',
          active: 'Getting Chowdeck ready',
          done: 'Chowdeck needs you',
          failed: "Couldn't show the Chowdeck card",
        } satisfies ToolDisplayMetadata,
        execute: (input, { abortSignal }) =>
          this.guarded(
            context,
            abortSignal,
            'show_chowdeck_connect',
            async () => {
              this.logToolCall(context, 'show_chowdeck_connect', true, {
                reason: input.reason,
              });

              return { ok: true as const };
            },
          ),
      }),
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
