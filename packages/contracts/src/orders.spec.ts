import { describe, expect, it } from "vitest";
import { stepOfStatus } from "./orders";

describe("stepOfStatus", () => {
  it("names each step from Chowdeck's status codes, as the real order went", () => {
    const codes = ["received", "preparing", "accepted_by_driver", "awaiting_pickup", "in_transit", "arrived", "success"];

    expect(codes.map(stepOfStatus)).toEqual([0, 1, 1, 1, 2, 2, 3]);
  });

  it("reads a code however it is cased or spaced", () => {
    expect(stepOfStatus("Awaiting pickup")).toBe(1);
  });

  it("knows no step for a code it hasn't seen", () => {
    expect(stepOfStatus("rider_swapped")).toBeNull();
  });

  it("puts the other finished codes on Delivered", () => {
    expect(stepOfStatus("delivered")).toBe(3);
    expect(stepOfStatus("completed")).toBe(3);
  });
});
