import { sourceIdentity, identityDigest } from "./identity";
import { describe, expect, it } from "vitest";
import { parseStatementCsv } from "./parser";
import { findSavedMatches, suggestMerchant, type SavedEntry } from "./review";

const rows = parseStatementCsv(
  "Date,Description,Amount\n2026-12-02,Park Cafe,-180\n2026-12-02,Station Cafe,-180\n2026-12-02,Refund,180\n2026-12-03,Metro,-180",
).rows;
const saved: SavedEntry = {
  id: "prior",
  kind: "expense",
  occurred_on: "2026-12-02",
  amount: 180,
  description: "PARK CAFE",
};

describe("statement overlap review", () => {
  it("flags both lunches for a decision, while leaving another date and incoming money alone", () => {
    const matches = findSavedMatches(rows, [saved], 1);
    expect([...matches.keys()]).toEqual(rows.slice(0, 2).map((row) => row.id));
    expect(matches.get(rows[0].id)?.sameDescription).toBe(true);
    expect(matches.get(rows[1].id)?.sameDescription).toBe(false);
  });
  it("uses the amount that will be saved in INR, and ignores the row's own ID on retry", () => {
    expect(findSavedMatches([{ ...rows[0], amount: 2.16 }], [saved], 0.012).size).toBe(1);
    expect(findSavedMatches(rows, [{ ...saved, id: rows[0].id }], 1).has(rows[0].id)).toBe(false);
    expect(findSavedMatches(rows, [{ ...saved, amount: 181 }], 1).size).toBe(0);
  });
  it("invalidates an earlier keep decision when the row description or saved candidates change", () => {
    const signature = findSavedMatches(rows, [saved], 1).get(rows[0].id)?.signature;
    expect(
      findSavedMatches([{ ...rows[0], description: "Different" }], [saved], 1).get(rows[0].id)
        ?.signature,
    ).not.toBe(signature);
    expect(
      findSavedMatches(rows, [{ ...saved, id: "another" }], 1).get(rows[0].id)?.signature,
    ).not.toBe(signature);
  });
  it("offers opt-in merchant suggestions for recognised expenses only", () => {
    const example = { ...rows[0], description: "UPI/SWIGGY_BANGALORE/123", category: "Other" };
    expect(suggestMerchant(example)).toMatchObject({ name: "Swiggy", category: "Food" });
    expect(
      suggestMerchant({ ...example, description: "Uber Eats", category: "Food" }),
    ).toBeUndefined();
    expect(suggestMerchant({ ...example, kind: "income" })).toBeUndefined();
    expect(suggestMerchant({ ...example, description: "Independent shop" })).toBeUndefined();
  });
});

describe("saved account and bank references", () => {
  const original = { ...rows[0].original, account: "Travel 0042", reference: "00047-A" };
  const payment = { ...rows[0], original };
  const prior = { ...saved, statement_source: original };
  it("finds a repeat even if the date, description, amount and available rate change", () => {
    const changed = {
      ...payment,
      occurredOn: "2026-12-19",
      description: "Booked purchase",
      amount: 187,
    };
    expect(findSavedMatches([changed], [prior], () => null).get(changed.id)?.byReference).toBe(
      true,
    );
  });
  it("keeps a different account, a different reference, a refund and an interrupted retry separate", () => {
    for (const other of [
      { ...prior, statement_source: { ...original, account: "Travel 0043" } },
      { ...prior, statement_source: { ...original, reference: "47-A" } },
      { ...prior, statement_source: { ...original, reference: "00047-a" } },
      { ...prior, kind: "income" as const },
      { ...prior, id: payment.id },
    ])
      expect(findSavedMatches([payment], [other], 1).size).toBe(0);
  });
  it("treats missing or placeholder references as suggestions, preserving support for older entries", () => {
    for (const reference of [null, "", "N/A", "—"]) {
      const missing = { ...original, reference };
      expect(
        findSavedMatches(
          [{ ...payment, original: missing }],
          [{ ...prior, statement_source: missing }],
          1,
        ).get(payment.id)?.byReference,
      ).toBe(false);
    }
    expect(findSavedMatches([payment], [saved], 1).get(payment.id)?.sameDescription).toBe(true);
  });
  it("normalises spaces and case in the account label while preserving digits and punctuation in references", async () => {
    const identity = sourceIdentity(original)!;
    expect(sourceIdentity({ ...original, account: "  TRAVEL  0042 " })).toBe(identity);
    expect(await identityDigest(identity)).toMatch(/^[0-9a-f]{64}$/);
    expect(await identityDigest(identity)).not.toBe(
      await identityDigest(sourceIdentity({ ...original, reference: "00047A" })!),
    );
  });
});
