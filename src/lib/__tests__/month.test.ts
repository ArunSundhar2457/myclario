import { describe, expect, it } from "vitest";
import { monthDayRange } from "../month";

describe("monthDayRange", () => {
  it("returns the selected November 2026 transaction window", () => {
    expect(monthDayRange("2026-11", "2026-12-01")).toMatchObject({
      start: "2026-11-01",
      end: "2026-11-30",
      days: 30,
    });
  });
});
