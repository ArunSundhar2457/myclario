import { describe, expect, it } from "vitest";
import { parseStatementAmount, parseStatementCsv, parseStatementDate } from "./parser";

describe("statement parser", () => {
  it("normalizes day-first and ISO transaction dates", () => {
    expect(parseStatementDate("02/11/2026")).toBe("2026-11-02");
    expect(parseStatementDate("2026-11-03")).toBe("2026-11-03");
  });

  it("reads common international amount formats", () => {
    expect(parseStatementAmount("₹ 1,234.50")).toBe(1234.5);
    expect(parseStatementAmount("1.234,50 €")).toBe(1234.5);
    expect(parseStatementAmount("(45,90)")).toBe(-45.9);
  });

  it("detects a semicolon statement with separate debit and credit columns", () => {
    const result = parseStatementCsv(
      "Buchungsdatum;Verwendungszweck;Debit;Credit\n02.11.2026;Cafe;12,50;\n03.11.2026;Salary;;2500,00",
    );

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toMatchObject({
      occurredOn: "2026-11-02",
      amount: 12.5,
      kind: "expense",
      description: "Cafe",
      selected: true,
    });
    expect(result.rows[1]).toMatchObject({
      occurredOn: "2026-11-03",
      amount: 2500,
      kind: "income",
      description: "Salary",
    });
  });

  it("keeps rows with unparsed dates available for correction but unselected", () => {
    const result = parseStatementCsv("Date,Description,Amount\nnot-a-date,Shop,12.00");

    expect(result.rows[0]).toMatchObject({ occurredOn: "", amount: 12, selected: false });
  });
});

it("reads a signed amount separately from the value date and direction columns", () => {
  const { rows } = parseStatementCsv(
    "Value Date,Description,Debit / Credit,Amount\n2026-12-01,Rent,DR,500\n2026-12-01,Pay,,2500\n2026-12-01,Ticket,,-45",
  );
  expect(rows.map((r) => [r.kind, r.amount])).toEqual([
    ["expense", 500],
    ["income", 2500],
    ["expense", 45],
  ]);
  expect(new Set(rows.map((r) => r.id)).size).toBe(3);
});

it("uses a clear US date to interpret other dates in the same statement", () => {
  const result = parseStatementCsv("Date,Amount\n03/04/2026,-20\n03/24/2026,45");
  expect(result.rows.map((r) => r.occurredOn)).toEqual(["2026-03-04", "2026-03-24"]);
});
