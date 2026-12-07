import { describe, expect, it } from "vitest";
import { bulkImportSchema, MAX_IMPORT_BATCH_SIZE } from "./schema";

const transaction = {
  clientId: "row-2",
  kind: "expense" as const,
  amount: 1,
  category: "Other",
  description: null,
  occurred_on: "2026-01-01",
};

describe("bulk statement import validation", () => {
  it("accepts a maximum batch of 500 reviewed transactions", () => {
    const transactions = Array.from({ length: MAX_IMPORT_BATCH_SIZE }, () => transaction);
    expect(MAX_IMPORT_BATCH_SIZE).toBe(500);
    expect(bulkImportSchema.safeParse({ transactions }).success).toBe(true);
  });

  it("rejects batches larger than 500 transactions", () => {
    const transactions = Array.from({ length: MAX_IMPORT_BATCH_SIZE + 1 }, () => transaction);
    expect(bulkImportSchema.safeParse({ transactions }).success).toBe(false);
  });
});
