import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  MEAL_PLAN_CURRENCY,
  type MealPlanResponse,
  type SaveMealPlanInput,
} from '@chowder/contracts';
import { Model, Types } from 'mongoose';
import type { SessionContext } from '../common/common.types';
import { MealPlan } from './meal-plan.schema';
import { inWeekOrder, planTotal, toMealPlanResponse } from './meal-plans.utils';

@Injectable()
export class MealPlansService {
  private readonly logger = new Logger(MealPlansService.name);

  constructor(
    @InjectModel(MealPlan.name)
    private readonly mealPlanModel: Model<MealPlan>,
  ) {}

  async current(userId: string): Promise<MealPlanResponse> {
    const plan = await this.mealPlanModel
      .findOne({ user: new Types.ObjectId(userId) })
      .lean();

    return { plan: plan ? toMealPlanResponse(plan) : null };
  }

  // Replaces the user's plan. `messageId`: the user message being answered.
  async save(
    { userId, sessionId }: SessionContext,
    messageId: string,
    input: SaveMealPlanInput,
  ): Promise<{ weekOf: string; total: number }> {
    const days = inWeekOrder(input.days);
    const total = planTotal(days);

    await this.mealPlanModel.updateOne(
      { user: new Types.ObjectId(userId) },
      {
        $set: {
          weekOf: input.weekOf,
          days,
          total,
          currency: MEAL_PLAN_CURRENCY,
          source: { sessionId: new Types.ObjectId(sessionId), messageId },
        },
      },
      { upsert: true },
    );

    this.logger.log('Meal plan saved', {
      userId,
      sessionId,
      days: days.length,
    });

    return { weekOf: input.weekOf, total };
  }
}
