import { z } from "zod";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { dateString } from "@/lib/month";

export const MAX_IMPORT_BATCH_SIZE = 500;

export const bulkImportSchema = z
  .object({
    transactions: z
      .array(
        z.object({
          clientId: z.string().min(1).max(64),
          kind: z.enum(["expense", "income"]),
          amount: z.number().positive(),
          category: z.string().min(1),
          description: z.string().max(500).nullable(),
          occurred_on: dateString,
        }),
      )
      .min(1)
      .max(MAX_IMPORT_BATCH_SIZE),
  })
  .superRefine(({ transactions }, context) => {
    transactions.forEach((transaction, index) => {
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
