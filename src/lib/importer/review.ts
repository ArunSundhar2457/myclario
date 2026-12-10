import type { ImportedKind, ParsedStatementRow } from "./parser";
import { sourceIdentity, sourceParts } from "./identity";
import { toImportTransaction } from "./schema";

export interface SavedEntry {
  statement_source?: { account: string | null; reference: string | null } | null;
  id: string;
  kind: ImportedKind;
  occurred_on: string;
  amount: number;
  description: string | null;
}

function key(kind: ImportedKind, date: string, amount: number) {
  return [kind, date, Math.round(amount * 100)].join("|");
}

function normalized(description: string | null) {
  return description?.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ") || "";
}

export function findSavedMatches(
  rows: ParsedStatementRow[],
  entries: SavedEntry[],
  rate: number | ((row: ParsedStatementRow) => number | null),
) {
  const byAmount = new Map<string, SavedEntry[]>();
  const byReference = new Map<string, SavedEntry[]>();
  function index(map: Map<string, SavedEntry[]>, key: string, entry: SavedEntry) {
    const group = map.get(key);
    if (group) group.push(entry);
    else map.set(key, [entry]);
  }
  for (const entry of entries) {
    index(byAmount, key(entry.kind, entry.occurred_on, entry.amount), entry);
    const identity = sourceIdentity(entry.statement_source);
    if (identity) index(byReference, entry.kind + identity, entry);
  }

  const matches = new Map<
    string,
    { entries: SavedEntry[]; signature: string; sameDescription: boolean; byReference: boolean }
  >();
  for (const row of rows) {
    const identity = sourceIdentity(row.original);
    const exact = identity
      ? byReference.get(row.kind + identity)?.filter((entry) => entry.id !== row.id)
      : undefined;
    const rowRate = typeof rate === "number" ? rate : rate(row);
    const amountKey =
      row.occurredOn && row.amount && rowRate
        ? key(row.kind, row.occurredOn, toImportTransaction(row, rowRate).amount)
        : null;
    const parts = sourceParts(row.original);
    const candidates = exact?.length
      ? exact
      : (amountKey ? byAmount.get(amountKey) : undefined)?.filter((entry) => {
          if (entry.id === row.id) return false;
          const saved = sourceParts(entry.statement_source);
          return (
            !(parts.account && saved.account && parts.account !== saved.account) &&
            !(parts.reference && saved.reference && parts.reference !== saved.reference)
          );
        });
    if (!candidates?.length) continue;
    const description = normalized(row.description);
    matches.set(row.id, {
      byReference: Boolean(exact?.length),
      sameDescription: Boolean(
        description && candidates.some((entry) => normalized(entry.description) === description),
      ),
      entries: candidates,
      signature: JSON.stringify([
        row.kind,
        row.occurredOn,
        row.amount,
        amountKey,
        row.description,
        identity,
        candidates.map((e) => e.id).sort(),
      ]),
    });
  }
  return matches;
}

const merchants = [
  { pattern: /\bswiggy\b/i, name: "Swiggy", category: "Food" },
  { pattern: /\buber[\s*-]*eats\b/i, name: "Uber Eats", category: "Food" },
  { pattern: /\buber\b/i, name: "Uber", category: "Transport" },
  { pattern: /\bnetflix\b/i, name: "Netflix", category: "Entertainment" },
  { pattern: /\b(?:amzn mktp|amazon marketplace)\b/i, name: "Amazon", category: "Shopping" },
] as const;

export function suggestMerchant(row: ParsedStatementRow) {
  if (row.kind !== "expense") return;
  const text = row.description.replace(/_/g, " ");
  const merchant = merchants.find((candidate) => candidate.pattern.test(text));
  if (merchant && (merchant.name !== row.description || row.category === "Other")) return merchant;
}
