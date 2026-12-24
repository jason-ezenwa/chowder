import { isMonday, isValid, parseISO } from "date-fns";
import { z } from "zod";

// Chowdeck serves every dish photo from here; the app loads no other host.
export const CHOWDECK_IMAGE_ORIGIN = "https://files.chowdeck.com";

export function isChowdeckImage(url: string | undefined | null): boolean {
  if (!url) return false;

  try {
    const parsed = new URL(url);

    return (
      parsed.protocol === "https:" &&
      parsed.origin === CHOWDECK_IMAGE_ORIGIN &&
      parsed.username === "" &&
      parsed.password === ""
    );
  } catch {
    return false;
  }
}

export const MEAL_PLAN_DAYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;

export type MealPlanDay = (typeof MEAL_PLAN_DAYS)[number];

export const MEAL_LIMITS = {
  textMaxLength: 120,
  recommendMax: 6,
} as const;

// Whether `value` is a real YYYY-MM-DD date falling on a Monday.
export function isMondayDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = parseISO(value);

  return isValid(date) && isMonday(date);
}

const mealText = z.string().trim().min(1).max(MEAL_LIMITS.textMaxLength);

// A dish found on Chowdeck, with its real restaurant, price and ids.
export const mealSchema = z.object({
  title: mealText.describe("The dish's name, as Chowdeck lists it"),
  restaurant: mealText.describe("The restaurant's name, as Chowdeck lists it"),
  price: z
    .number()
    .int()
    .nonnegative()
    .describe("The dish's price in kobo, copied exactly from Chowdeck"),
  image: z.url().optional(),
  vendorId: z
    .number()
    .int()
    .positive()
    .describe("The restaurant's Chowdeck id"),
  itemId: z.number().int().positive().describe("The dish's Chowdeck id"),
});

export type Meal = z.infer<typeof mealSchema>;

// A dish as the agent names it. The server adds the photo, so the model never
// copies a long link.
const agentMealSchema = mealSchema.omit({ image: true });

export const recommendMealsInputSchema = z.object({
  meals: z.array(agentMealSchema).min(1).max(MEAL_LIMITS.recommendMax),
});

export type RecommendMealsInput = z.infer<typeof recommendMealsInputSchema>;

// The dishes a recommendation card shows, with their photos.
export const recommendedMealsSchema = z.object({
  meals: z.array(mealSchema).min(1).max(MEAL_LIMITS.recommendMax),
});

const agentMealPlanEntrySchema = z.object({
  day: z.enum(MEAL_PLAN_DAYS),
  meal: agentMealSchema,
});

export type MealPlanEntry = { day: MealPlanDay; meal: Meal };

export const saveMealPlanInputSchema = z.object({
  weekOf: z
    .string()
    .refine(isMondayDate, "weekOf must be a Monday, as YYYY-MM-DD")
    .describe("The Monday the plan's week starts on, as YYYY-MM-DD"),
  days: z
    .array(agentMealPlanEntrySchema)
    .min(1)
    .max(MEAL_PLAN_DAYS.length)
    .refine(
      (days) => new Set(days.map(({ day }) => day)).size === days.length,
      "Each day may appear only once",
    ),
});

export const CHOWDECK_CONNECT_REASONS = ["connect", "reconnect"] as const;

export type ChowdeckConnectReason = (typeof CHOWDECK_CONNECT_REASONS)[number];

export const showChowdeckConnectInputSchema = z.object({
  reason: z.enum(CHOWDECK_CONNECT_REASONS),
});

export type ShowChowdeckConnectInput = z.infer<
  typeof showChowdeckConnectInputSchema
>;

// Chowdeck prices everything in kobo of naira.
export const MEAL_PLAN_CURRENCY = "NGN";

// The saved plan, its days in week order. `total` is in kobo.
export type MealPlan = {
  weekOf: string;
  days: MealPlanEntry[];
  total: number;
  currency: typeof MEAL_PLAN_CURRENCY;
  updatedAt: string;
};

export type MealPlanResponse = { plan: MealPlan | null };
