import { z } from "zod";

export type TasteOption<Value extends string> = {
  value: Value;
  label: string;
};

// What someone eats. None picked means no restrictions.
export const DIETS = [
  { value: "halal", label: "Halal" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "pescatarian", label: "Pescatarian" },
] as const satisfies readonly TasteOption<string>[];

export type Diet = (typeof DIETS)[number]["value"];

export const DIET_VALUES = DIETS.map((diet) => diet.value) as [Diet, ...Diet[]];

// Things Chowder never suggests.
export const LEAVE_OUTS = [
  { value: "pork", label: "Pork" },
  { value: "shellfish", label: "Shellfish" },
  { value: "peanuts", label: "Peanuts" },
  { value: "okra", label: "Okra" },
  { value: "very-spicy", label: "Very spicy" },
] as const satisfies readonly TasteOption<string>[];

export type LeaveOut = (typeof LEAVE_OUTS)[number]["value"];

export const LEAVE_OUT_VALUES = LEAVE_OUTS.map((item) => item.value) as [
  LeaveOut,
  ...LeaveOut[],
];

// What someone usually spends on one meal, in naira.
export const USUAL_SPENDS = [
  { value: "3k", label: "₦3k", naira: 3000 },
  { value: "5k", label: "₦5k", naira: 5000 },
  { value: "8k", label: "₦8k", naira: 8000 },
  { value: "any", label: "Any", naira: null },
] as const satisfies readonly (TasteOption<string> & { naira: number | null })[];

export type UsualSpend = (typeof USUAL_SPENDS)[number]["value"];

export const USUAL_SPEND_VALUES = USUAL_SPENDS.map((spend) => spend.value) as [
  UsualSpend,
  ...UsualSpend[],
];

export const DEFAULT_USUAL_SPEND: UsualSpend = "any";

function labelOf<Value extends string>(
  options: readonly TasteOption<Value>[],
  value: Value,
): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export const dietLabel = (diet: Diet) => labelOf(DIETS, diet);

export const leaveOutLabel = (item: LeaveOut) => labelOf(LEAVE_OUTS, item);

export const usualSpendLabel = (spend: UsualSpend) =>
  labelOf(USUAL_SPENDS, spend);

function uniqueList<Value extends string>(values: [Value, ...Value[]]) {
  return z
    .array(z.enum(values))
    .refine((list) => new Set(list).size === list.length, {
      message: "Pick each option once",
    });
}

export const dietsSchema = uniqueList(DIET_VALUES);

export const leaveOutsSchema = uniqueList(LEAVE_OUT_VALUES);

export const usualSpendSchema = z.enum(USUAL_SPEND_VALUES);

export const createProfileSchema = z.strictObject({
  diets: dietsSchema,
  leaveOut: leaveOutsSchema,
  usualSpend: usualSpendSchema,
});

export const updateProfileSchema = z
  .strictObject({
    diets: dietsSchema.optional(),
    leaveOut: leaveOutsSchema.optional(),
    usualSpend: usualSpendSchema.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "Change at least one preference",
  });

export type CreateProfileRequest = z.infer<typeof createProfileSchema>;

export type UpdateProfileRequest = z.infer<typeof updateProfileSchema>;

export type Tastes = CreateProfileRequest;

export type ProfileResponse = Tastes & {
  id: string;
  createdAt: string;
  updatedAt: string;
};
