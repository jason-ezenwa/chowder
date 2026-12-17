import { describe, expect, it } from "vitest";
import {
  isChowdeckImage,
  isMondayDate,
  recommendMealsInputSchema,
  saveMealPlanInputSchema,
  type Meal,
} from "./meals.js";

const meal: Meal = {
  title: "Jollof rice and chicken",
  restaurant: "Mama Put",
  price: 450000,
  vendorId: 12,
  itemId: 345,
};

describe("isMondayDate", () => {
  it("takes a real Monday", () => {
    expect(isMondayDate("2026-12-14")).toBe(true);
  });

  it("refuses other days, impossible dates and other formats", () => {
    for (const value of [
      "2026-12-15",
      "2026-12-20",
      "2026-02-30",
      "2026-12-14T00:00:00Z",
      "14/12/2026",
      "",
    ]) {
      expect(isMondayDate(value)).toBe(false);
    }
  });
});

describe("isChowdeckImage", () => {
  it("takes an https image on files.chowdeck.com", () => {
    expect(
      isChowdeckImage("https://files.chowdeck.com/images/2026/2026-12-01/1.jpg"),
    ).toBe(true);
  });

  it("refuses any other host, scheme or a missing URL", () => {
    for (const value of [
      "https://evil.test/images/1.jpg",
      "https://files.chowdeck.com.evil.test/1.jpg",
      "http://files.chowdeck.com/1.jpg",
      "https://user:pass@files.chowdeck.com/1.jpg",
      "not a url",
      undefined,
    ]) {
      expect(isChowdeckImage(value)).toBe(false);
    }
  });
});

describe("recommendMealsInputSchema", () => {
  it("needs at least one meal and at most six", () => {
    expect(recommendMealsInputSchema.safeParse({ meals: [] }).success).toBe(false);
    expect(recommendMealsInputSchema.safeParse({ meals: [meal] }).success).toBe(true);

    expect(
      recommendMealsInputSchema.safeParse({ meals: Array(7).fill(meal) }).success,
    ).toBe(false);
  });

  it("takes prices as whole kobo only", () => {
    expect(
      recommendMealsInputSchema.safeParse({ meals: [{ ...meal, price: 4500.5 }] })
        .success,
    ).toBe(false);
  });
});

describe("saveMealPlanInputSchema", () => {
  it("takes a week starting on a Monday, with repeated dishes", () => {
    const result = saveMealPlanInputSchema.safeParse({
      weekOf: "2026-12-14",
      days: [
        { day: "mon", meal },
        { day: "tue", meal },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("refuses a week that doesn't start on a Monday, or a day given twice", () => {
    expect(
      saveMealPlanInputSchema.safeParse({
        weekOf: "2026-12-15",
        days: [{ day: "mon", meal }],
      }).success,
    ).toBe(false);

    expect(
      saveMealPlanInputSchema.safeParse({
        weekOf: "2026-12-14",
        days: [
          { day: "mon", meal },
          { day: "mon", meal },
        ],
      }).success,
    ).toBe(false);

    expect(
      saveMealPlanInputSchema.safeParse({ weekOf: "2026-12-14", days: [] }).success,
    ).toBe(false);
  });
});
