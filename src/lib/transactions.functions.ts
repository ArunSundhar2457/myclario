import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { fetchAllRows } from "./paginate";
import { dateString } from "./month";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./categories";
import { bulkImportSchema, statementOriginalSchema } from "./importer/schema";

import { identityDigest, sourceIdentity } from "./importer/identity";
import type { SavedEntry } from "./importer/review";

const kindSchema = z.enum(["income", "expense"]);
const recurrenceSchema = z.enum(["daily", "weekly", "monthly"]).nullable().optional();

function tableFor(kind: "income" | "expense"): "expenses" | "income" {
  return kind === "income" ? "income" : "expenses";
}

const listSchema = z.object({
  kind: kindSchema,
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(10),
  from: dateString.optional(),
  to: dateString.optional(),
  category: z.string().optional(),
  search: z.string().optional(),
});

export const listTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => listSchema.parse(d))
  .handler(async ({ data, context }) => {
    const table = tableFor(data.kind);
    let q = context.supabase
      .from(table)
      .select(
        "id, amount, category, description, occurred_on, is_recurring, recurrence, statement_source",
        {
          count: "exact",
        },
      )
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false });
    if (data.from) q = q.gte("occurred_on", data.from);
    if (data.to) q = q.lte("occurred_on", data.to);
    if (data.category && data.category !== "all") q = q.eq("category", data.category);
    if (data.search) q = q.ilike("description", `%${data.search}%`);

    const fromIdx = (data.page - 1) * data.pageSize;
    const toIdx = fromIdx + data.pageSize - 1;
    const { data: rows, error, count } = await q.range(fromIdx, toIdx);
    if (error) throw error;
    return {
      rows: (rows ?? []).map((r) => ({
        ...r,
        amount: Number(r.amount),
        statement_source: statementOriginalSchema.safeParse(r.statement_source).data ?? null,
      })),
      total: count ?? 0,
    };
  });

export const listStatementHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        dates: z.array(dateString).min(1).max(2000),
        keys: z
          .array(z.string().regex(/^[a-f0-9]{64}$/))
          .max(2000)
          .optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const dates = [...new Set(data.dates)];
    const result = await Promise.all(
      (["expense", "income"] as const).map(async (kind) => {
        const entries = new Map<string, SavedEntry>();
        const query = () =>
          context.supabase
            .from(tableFor(kind))
            .select("id, occurred_on, amount, description, statement_source")
            .eq("user_id", context.userId)
            .order("id");
        type HistoryRow = {
          id: string;
          occurred_on: string;
          amount: number;
          description: string | null;
          statement_source: unknown;
        };
        function add(row: HistoryRow) {
          const source = statementOriginalSchema.safeParse(row.statement_source).data;
          entries.set(row.id, {
            id: row.id,
            kind,
            occurred_on: row.occurred_on,
            amount: Number(row.amount),
            description: row.description,
            statement_source: source
              ? { account: source.account, reference: source.reference }
              : null,
          });
        }
        for (let start = 0; start < dates.length; start += 60) {
          const days = dates.slice(start, start + 60);
          (
            await fetchAllRows((from, to) => query().in("occurred_on", days).range(from, to))
          ).forEach(add);
        }
        const keys = new Set(data.keys);
        const list = [...keys];
        for (let start = 0; start < list.length; start += 40) {
          (
            await fetchAllRows((from, to) =>
              query()
                .in("statement_source->>match_key", list.slice(start, start + 40))
                .range(from, to),
            )
          ).forEach(add);
        }
        // Early local imports already have original details but predate the lookup key.
        if (keys.size) {
          const legacy = await fetchAllRows((from, to) =>
            query()
              .is("statement_source->>match_key", null)
              .not("statement_source->>reference", "is", null)
              .not("statement_source->>account", "is", null)
              .range(from, to),
          );
          for (const row of legacy) {
            if (entries.has(row.id)) continue;
            const identity = sourceIdentity(
              statementOriginalSchema.safeParse(row.statement_source).data,
            );
            if (identity && keys.has(await identityDigest(identity))) add(row);
          }
        }
        return [...entries.values()];
      }),
    );
    return result.flat();
  });

const createSchema = z.object({
  kind: kindSchema,
  amount: z.number().positive(),
  category: z.string().min(1),
  description: z.string().max(500).optional().nullable(),
  occurred_on: dateString,
  is_recurring: z.boolean().default(false),
  recurrence: recurrenceSchema,
});

export const createTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const parsed = createSchema.parse(d);
    const allowed = parsed.kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!(allowed as readonly string[]).includes(parsed.category)) {
      throw new Error("Invalid category");
    }
    if (parsed.is_recurring && !parsed.recurrence) {
      throw new Error("Recurrence required for recurring transactions");
    }
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const table = tableFor(data.kind);
    const { data: row, error } = await context.supabase
      .from(table)
      .insert({
        user_id: context.userId,
        amount: data.amount,
        category: data.category,
        description: data.description ?? null,
        occurred_on: data.occurred_on,
        is_recurring: data.is_recurring,
        recurrence: data.is_recurring ? (data.recurrence ?? null) : null,
      })
      .select("id, amount, category, description, occurred_on, is_recurring, recurrence")
      .single();
    if (error) throw error;
    return { ...row, amount: Number(row.amount) };
  });

export const bulkCreateTransactions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => bulkImportSchema.parse(input))
  .handler(async ({ data, context }) => {
    let imported = 0;
    for (const kind of ["expense", "income"] as const) {
      const table = tableFor(kind);
      const rows = await Promise.all(
        data.transactions
          .filter((transaction) => transaction.kind === kind)
          .map(async (transaction) => {
            const identity = sourceIdentity(transaction.statement_source);
            return {
              id: transaction.clientId,
              statement_source: identity
                ? { ...transaction.statement_source!, match_key: await identityDigest(identity) }
                : transaction.statement_source,
              user_id: context.userId,
              amount: transaction.amount,
              category: transaction.category,
              description: transaction.description,
              occurred_on: transaction.occurred_on,
              is_recurring: false,
              recurrence: null,
            };
          }),
      );

      for (let start = 0; start < rows.length; start += 50) {
        const batch = rows.slice(start, start + 50);
        // Replaying this review after an interrupted save must not duplicate a payment.
        const { error } = await context.supabase
          .from(table)
          .upsert(batch, { onConflict: "id", ignoreDuplicates: true });
        if (error) throw error;
        imported += batch.length;
      }
    }

    return { imported };
  });

const updateSchema = z.object({
  kind: kindSchema,
  id: z.string().uuid(),
  amount: z.number().positive(),
  category: z.string().min(1),
  description: z.string().max(500).optional().nullable(),
  occurred_on: dateString,
  is_recurring: z.boolean().default(false),
  recurrence: recurrenceSchema,
});

export const updateTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const parsed = updateSchema.parse(d);
    const allowed = parsed.kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!(allowed as readonly string[]).includes(parsed.category)) {
      throw new Error("Invalid category");
    }
    if (parsed.is_recurring && !parsed.recurrence) {
      throw new Error("Recurrence required for recurring transactions");
    }
    return parsed;
  })
  .handler(async ({ data, context }) => {
    const table = tableFor(data.kind);
    const { error } = await context.supabase
      .from(table)
      .update({
        amount: data.amount,
        category: data.category,
        description: data.description ?? null,
        occurred_on: data.occurred_on,
        is_recurring: data.is_recurring,
        recurrence: data.is_recurring ? (data.recurrence ?? null) : null,
      })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const deleteTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ kind: kindSchema, id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const table = tableFor(data.kind);
    const { error } = await context.supabase.from(table).delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const exportTransactionsCsv = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        kind: kindSchema,
        from: dateString.optional(),
        to: dateString.optional(),
        category: z.string().optional(),
        search: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const table = tableFor(data.kind);
    // Supabase caps a single request at 1,000 rows, so read the export in pages.
    // The id tie-break keeps the order stable between pages.
    const rows = await fetchAllRows((from, to) => {
      let q = context.supabase
        .from(table)
        .select("occurred_on, category, description, amount, is_recurring, recurrence")
        .order("occurred_on", { ascending: false })
        .order("id", { ascending: true });
      if (data.from) q = q.gte("occurred_on", data.from);
      if (data.to) q = q.lte("occurred_on", data.to);
      if (data.category && data.category !== "all") q = q.eq("category", data.category);
      if (data.search) q = q.ilike("description", `%${data.search}%`);
      return q.range(from, to);
    });
    const esc = (v: unknown) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = ["Date", "Category", "Description", "Amount", "Recurring", "Recurrence"];
    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push(
        [
          r.occurred_on,
          r.category,
          r.description ?? "",
          r.amount,
          r.is_recurring,
          r.recurrence ?? "",
        ]
          .map(esc)
          .join(","),
      );
    }
    return { csv: lines.join("\n") };
  });
