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

  it("rejects an oversized import before inspecting any row", () => {
    let rowsRead = 0;
    const row = {
      ...transaction,
      get clientId() {
        rowsRead += 1;
        return transaction.clientId;
      },
    };
    const transactions = Array.from({ length: MAX_IMPORT_BATCH_SIZE + 1 }, () => row);

    const result = bulkImportSchema.safeParse({ transactions });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ code: "too_big", path: ["transactions"] }),
    ]);
    expect(rowsRead).toBe(0);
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
    statement_source: { amount: -3, currency: null, account: null, reference: null },
    clientId: edited.id,
    kind: "expense",
    amount: 250,
    category: "Other",
    description: "Edited fare",
    occurred_on: "2026-12-01",
  });
  expect(toImportTransaction(edited, 0.012)).toEqual(payload);
});

describe("original statement details", () => {
  it("keeps foreign purchase details separate from the edited booked amount", () => {
    const [row] = parseStatementCsv(
      "Date,Original amount,Original currency,Net amount,Currency,Account,Bank reference\n2026-12-02,-6.50,EUR,-585,INR,Travel card 0042,00047-A",
    ).rows;
    expect(row.amount).toBe(585);
    expect(row.bookedCurrency).toBe("INR");
    const tx = toImportTransaction({ ...row, amount: 590 }, 1, "INR");
    expect(tx.amount).toBe(590);
    expect(tx.statement_source).toEqual({
      amount: -6.5,
      currency: "EUR",
      account: "Travel card 0042",
      reference: "00047-A",
    });
  });
  it("uses a chosen currency for an unlabelled statement without inventing missing details", () => {
    const [row] = parseStatementCsv("Date,Net amount\n2026-12-02,12.50").rows;
    expect(row.bookedCurrency).toBeNull();
    expect(toImportTransaction(row, 0.012, "USD").statement_source).toEqual({
      amount: 12.5,
      currency: "USD",
      account: null,
      reference: null,
    });
  });
  it("reads account and reference as text from a French statement and keeps the sign of a debit", () => {
    const [row] = parseStatementCsv(
      "Date;Libellé;Debit;Devise;Compte;Référence bancaire\n2026-12-02;Café;4,20;EUR;Carte démo;000001",
    ).rows;
    expect(row.original).toEqual({
      amount: -4.2,
      currency: "EUR",
      account: "Carte démo",
      reference: "000001",
    });
  });
  it("preserves per-row currencies and recognises currency in an amount heading", () => {
    const csv = "Date,Amount (GBP),Bank ref\n2026-12-02,-0.70,0004\n2026-12-03,USD 3.00,0030";
    const rows = parseStatementCsv(csv).rows;
    expect(rows.map((r) => [r.bookedCurrency, r.original.currency, r.original.reference])).toEqual([
      ["GBP", "GBP", "0004"],
      ["USD", "USD", "0030"],
    ]);
  });
  it("does not substitute the booked amount or currency for missing foreign purchase details", () => {
    const rows = parseStatementCsv(
      "Date,Amount,Currency,Original amount,Original currency\n2026-12-02,-585,INR,,EUR\n2026-12-03,-585,INR,6.50,",
    ).rows;
    expect(toImportTransaction(rows[0], 1, "INR").statement_source).toMatchObject({
      amount: null,
      currency: "EUR",
    });
    expect(toImportTransaction(rows[1], 1, "INR").statement_source).toMatchObject({
      amount: -6.5,
      currency: null,
    });
  });
  it("recognises a statement with only original amount and currency columns", () => {
    const [row] = parseStatementCsv(
      "Date,Original amount,Original currency,Source account\n2026-12-02,-17.10,USD,Demo",
    ).rows;
    expect(row.bookedCurrency).toBe("USD");
    expect(row.original).toEqual({
      amount: -17.1,
      currency: "USD",
      account: "Demo",
      reference: null,
    });
  });
});
