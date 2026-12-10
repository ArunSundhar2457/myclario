import { z } from "zod";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import type { ParsedStatementRow } from "./parser";
import { dateString } from "@/lib/month";

export const statementOriginalSchema = z.object({
  amount: z.number().finite().nullable(),
  currency: z.string().min(1).max(32).nullable(),
  account: z.string().max(500).nullable(),
  reference: z.string().max(500).nullable(),
});

export const MAX_IMPORT_BATCH_SIZE = 500;

export const bulkImportSchema = z
  .object({
    transactions: z
      .array(
        z.object({
          statement_source: statementOriginalSchema.optional(),
          clientId: z.string().uuid(),
          kind: z.enum(["expense", "income"]),
          amount: z.number().finite().positive(),
          category: z.string().min(1),
          description: z.string().max(500).nullable(),
          occurred_on: dateString,
        }),
      )
      .min(1)
      .max(MAX_IMPORT_BATCH_SIZE),
  })
  .superRefine(({ transactions }, context) => {
    const ids = new Set<string>();
    transactions.forEach((transaction, index) => {
      if (ids.has(transaction.clientId)) {
        context.addIssue({
          code: "custom",
          message: "Duplicate row ID",
          path: ["transactions", index, "clientId"],
        });
      }
      ids.add(transaction.clientId);
      const categories = transaction.kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      if (!(categories as readonly string[]).includes(transaction.category)) {
        context.addIssue({
          code: "custom",
          message: "Invalid category",
          path: ["transactions", index, "category"],
        });
      }
    });
  });

export function toImportTransaction(
  row: ParsedStatementRow,
  rate: number,
  fallbackCurrency: string | null = null,
) {
  return {
    statement_source: {
      ...row.original,
      currency: row.original.currency ?? (row.usesBookedCurrency ? fallbackCurrency : null),
    },
    clientId: row.id,
    kind: row.kind,
    amount: Number(((row.amount ?? 0) / rate).toFixed(2)),
    category: row.category,
    description: row.description || null,
    occurred_on: row.occurredOn,
  } satisfies z.input<typeof bulkImportSchema>["transactions"][number];
}
