import { Injectable, Logger } from '@nestjs/common';
import {
  placeOrderInputSchema,
  quoteOrderInputSchema,
  recommendMealsInputSchema,
  saveMealPlanInputSchema,
  showChowdeckConnectInputSchema,
  type ToolDisplayMetadata,
} from '@chowder/contracts';
import { tool, type ToolSet } from 'ai';
import type { SessionContext } from '../../common/common.types';
import { errorName } from '../../common/error-name';
import { chowdeckErrorCode, chowdeckRefusal } from '../../chowdeck/chowdeck-errors';
import {
  dishPhotos,
  withPhoto,
} from '../../chowdeck/mcp/agent-tools/dish-photos';
import { chowdeckToolFailure } from '../../chowdeck/mcp/agent-tools/agent-tools.utils';
import { MealPlansService } from '../../meal-plans/meal-plans.service';
import { QuotesService } from '../../orders/quotes.service';
import { TOOL_FAILURE } from './agent.constants';
import { placeOrderOutput } from './agent.utils';

// The ids come from the signed-in request and are captured here, never
// taken from the model's input. Each tool only calls a service method.
@Injectable()
export class AgentToolsFactory {
  private readonly logger = new Logger(AgentToolsFactory.name);

  constructor(
    private readonly mealPlansService: MealPlansService,
    private readonly quotesService: QuotesService,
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
          'Shows dishes found on Chowdeck to the user as a card: one row per dish, with its photo, restaurant and price. Use it whenever you present dishes, even one. Every dish must come from a Chowdeck result in this chat, with its real name, restaurant, price in kobo, restaurant id and item id copied exactly. Chowder adds the photos itself. Saves nothing. Write one short line before calling it and nothing after; the card shows the details.',
        inputSchema: recommendMealsInputSchema,
        metadata: {
          icon: 'bowl',
          active: 'Picking dishes',
          done: 'Picked dishes',
          failed: "Couldn't show the dishes",
        } satisfies ToolDisplayMetadata,
        execute: ({ meals }, { abortSignal, messages }) =>
          this.guarded(context, abortSignal, 'recommend_meals', async () => {
            const photos = dishPhotos(messages);
            const shown = meals.map((meal) => withPhoto(meal, photos));

            this.logToolCall(context, 'recommend_meals', true, {
              dishes: shown.length,
              photos: shown.filter(({ image }) => image).length,
            });

            return { ok: true as const, meals: shown };
          }),
        // The card's dishes are for the app; the model already knows them.
        toModelOutput: ({ output }) => ({
          type: 'json',
          value: output.ok ? { ok: true } : output,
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
        execute: ({ weekOf, days }, { abortSignal, messages }) =>
          this.guarded(context, abortSignal, 'save_meal_plan', async () => {
            const photos = dishPhotos(messages);

            const plan = await this.mealPlansService.save(context, messageId, {
              weekOf,
              days: days.map(({ day, meal }) => ({
                day,
                meal: withPhoto(meal, photos),
              })),
            });

            this.logToolCall(context, 'save_meal_plan', true);

            return { ok: true as const, plan };
          }),
      }),
      quote_order: tool({
        description:
          "Gets Chowdeck's final quote for a cart you built with create_cart or update_cart: lines, fees, total and the payment Chowder picked. Call it once the cart matches what the user asked for, with voucher_code when they chose one of their vouchers; the voucher's discount shows in the fees. If Chowdeck refuses the voucher, its reason says why: tell the user and quote without it if they want. Then call place_order with its quote_id so the user can confirm. payable false means no payment method can cover the order: tell the user to top up their Chowdeck wallet or add a card in the Chowdeck app. With cart_not_found, cart_id isn't this restaurant's active cart: check it with get_cart and quote again.",
        inputSchema: quoteOrderInputSchema,
        metadata: {
          icon: 'receipt',
          active: 'Getting a quote',
          done: 'Got a quote',
          failed: "Couldn't get a quote",
        } satisfies ToolDisplayMetadata,
        execute: (input, { abortSignal }) =>
          this.guarded(context, abortSignal, 'quote_order', async () => {
            const quote = await this.quotesService.prepare(
              context,
              messageId,
              input,
            );

            this.logToolCall(context, 'quote_order', true);

            return { ok: true as const, ...quote };
          }),
      }),
      place_order: tool({
        description:
          "Shows the user a confirmation card for a quote from quote_order, and places the order only if they tap Confirm on it. They can switch payment on the card. The result says whether it was placed (with Chowdeck's order id; paid false means the payment is still confirming, so say so), the wallet was short (by shortfall, in kobo), Chowdeck refused the card (with its reason), the payment failed, Chowdeck refused the order, the quote expired or the outcome is unknown. One call per quote; for food from two restaurants, quote and place each separately. Never call it unless the user asked to order.",
        inputSchema: placeOrderInputSchema,
        needsApproval: true,
        metadata: {
          icon: 'basket',
          active: 'Placing your order',
          done: 'Placed your order',
          failed: "Couldn't place your order",
        } satisfies ToolDisplayMetadata,
        execute: (input, { abortSignal }) =>
          this.guarded(context, abortSignal, 'place_order', async () => {
            const result = await this.quotesService.place(
              context,
              input.quote_id,
            );

            this.logToolCall(context, 'place_order', true, {
              status: result.status,
            });

            return placeOrderOutput(result);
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
    };
  }

  // No internal error text reaches the model; a Chowdeck refusal carries Chowdeck's own
  // reason, as the Chowdeck tools do. After a stop it does nothing.
  private async guarded<T>(
    context: SessionContext,
    abortSignal: AbortSignal | undefined,
    toolName: string,
    run: () => Promise<T>,
  ): Promise<T | typeof TOOL_FAILURE | ReturnType<typeof chowdeckToolFailure>> {
    if (abortSignal?.aborted) {
      this.logToolCall(context, toolName, false, { reason: 'turn-stopped' });
      return TOOL_FAILURE;
    }

    try {
      return await run();
    } catch (error) {
      const code = chowdeckErrorCode(error);
      this.logToolCall(context, toolName, false, {
        reason: code ?? 'tool-failed',
        error: errorName(error),
      });
      if (!code) return TOOL_FAILURE;

      return chowdeckToolFailure(code, chowdeckRefusal(error)?.message);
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
