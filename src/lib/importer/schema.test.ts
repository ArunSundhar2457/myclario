import { describe, expect, it } from "vitest";
import { parseStatementCsv } from "./parser";
import { bulkImportSchema, MAX_IMPORT_BATCH_SIZE, toImportTransaction } from "./schema";

const transaction = {
  clientId: "de58f7a3-1c36-4e84-8317-47ab1649b698",
  kind: "expense" as const,
  amount: 1,
  category: "Other",
  description: null,
  occurred_on: "2026-01-01",
};

describe("bulk statement import validation", () => {
  it("accepts a maximum batch of 500 reviewed transactions", () => {
    const transactions = Array.from({ length: MAX_IMPORT_BATCH_SIZE }, () => ({
      ...transaction,
      clientId: crypto.randomUUID(),
    }));
    expect(MAX_IMPORT_BATCH_SIZE).toBe(500);
    expect(bulkImportSchema.safeParse({ transactions }).success).toBe(true);
  });

  it("rejects duplicate row IDs", () => {
    expect(bulkImportSchema.safeParse({ transactions: [transaction, transaction] }).success).toBe(
      false,
    );
  });

  it("rejects batches larger than 500 transactions", () => {
    const transactions = Array.from({ length: MAX_IMPORT_BATCH_SIZE + 1 }, () => ({
      ...transaction,
      clientId: crypto.randomUUID(),
    }));
    expect(bulkImportSchema.safeParse({ transactions }).success).toBe(false);
  });
});

it("accepts edited review rows and keeps their IDs and converted amounts on retry", () => {
  const { rows } = parseStatementCsv("Date,Description,Amount\n2026-12-01,Sample,-3.00");
  const edited = { ...rows[0], description: "Edited fare" };
  const payload = toImportTransaction(edited, 0.012);
  expect(bulkImportSchema.parse({ transactions: [payload] }).transactions[0]).toEqual({
    clientId: edited.id,
    kind: "expense",
    amount: 250,
    category: "Other",
    description: "Edited fare",
    occurred_on: "2026-12-01",
  });
  expect(toImportTransaction(edited, 0.012)).toEqual(payload);
});
