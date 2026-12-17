import {
  MEAL_PLAN_DAYS,
  type MealPlan as MealPlanResponseBody,
  type MealPlanEntry,
} from '@chowder/contracts';
import type { MealPlan } from './meal-plan.schema';

// Monday first, whatever order the agent gave them in.
export function inWeekOrder(days: MealPlanEntry[]): MealPlanEntry[] {
  return [...days].sort(
    (a, b) => MEAL_PLAN_DAYS.indexOf(a.day) - MEAL_PLAN_DAYS.indexOf(b.day),
  );
}

export function planTotal(days: MealPlanEntry[]): number {
  return days.reduce((total, { meal }) => total + meal.price, 0);
}

export function toMealPlanResponse(
  plan: Pick<MealPlan, 'weekOf' | 'days' | 'total' | 'currency' | 'updatedAt'>,
): MealPlanResponseBody {
  return {
    weekOf: plan.weekOf,
    days: plan.days.map(({ day, meal }) => ({
      day,
      meal: {
        title: meal.title,
        restaurant: meal.restaurant,
        price: meal.price,
        ...(meal.image ? { image: meal.image } : {}),
        vendorId: meal.vendorId,
        itemId: meal.itemId,
      },
    })),
    total: plan.total,
    currency: plan.currency,
    updatedAt: plan.updatedAt.toISOString(),
  };
}
