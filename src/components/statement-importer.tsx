import { StatementDetails } from "@/components/statement-details";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileUp, LoaderCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CURRENCIES, rateFor, type Currency } from "@/lib/currency";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { MAX_IMPORT_BATCH_SIZE, toImportTransaction } from "@/lib/importer/schema";
import { budgetCategoryLabel } from "@/lib/i18n";
import { sourceIdentity, identityDigest } from "@/lib/importer/identity";
import { findSavedMatches, suggestMerchant } from "@/lib/importer/review";
import { bulkCreateTransactions, listStatementHistory } from "@/lib/transactions.functions";
import { parseStatementFile, type ParsedStatementRow } from "@/lib/importer/parser";

const MAX_FILE_BYTES = 15 * 1024 * 1024;

interface StatementImporterProps {
  file: File | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFileSelect: (file: File | null) => void;
  onImported: (range: { from: string; to: string; kind?: ParsedStatementRow["kind"] }) => void;
}

function isValidRow(row: ParsedStatementRow): boolean {
  return Boolean(
    row.occurredOn && row.amount !== null && Number.isFinite(row.amount) && row.amount > 0,
  );
}

export function StatementImporter({
  file,
  open,
  onOpenChange,
  onFileSelect,
  onImported,
}: StatementImporterProps) {
  const { t, language } = useLanguage();
  const { rates } = useCurrency();
  const [currency, setCurrency] = useState<Currency | "">("");
  const [reviewKind, setReviewKind] = useState<"all" | ParsedStatementRow["kind"]>("all");
  const rowRate = useCallback(
    (row: ParsedStatementRow) => {
      const code = row.bookedCurrency || currency;
      if (!CURRENCIES.includes(code as Currency)) return null;
      const conversion = rateFor(code as Currency, rates);
      return conversion.currency === code ? conversion.rate : null;
    },
    [currency, rates],
  );
  const pendingPayload = useRef<ReturnType<typeof toImportTransaction>[]>([]);
  const queryClient = useQueryClient();
  const bulkCreateFn = useServerFn(bulkCreateTransactions);
  const historyFn = useServerFn(listStatementHistory);
  const [kept, setKept] = useState<Record<string, string>>({});
  const attemptedRows = useRef<ParsedStatementRow[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ParsedStatementRow[]>([]);
  const [skippedRows, setSkippedRows] = useState(0);
  const [parsing, setParsing] = useState(false);
  const [retryPending, setRetryPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!open || !file) return;
    let active = true;
    setParsing(true);
    setRetryPending(false);
    setReviewKind("all");
    setCurrency("");
    setError("");
    setNotice("");
    setRows([]);
    setKept({});
    attemptedRows.current = [];
    setSkippedRows(0);

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !["csv", "tsv", "txt", "pdf"].includes(extension)) {
      setError("import.errorFileType");
      setParsing(false);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("import.errorFileSize");
      setParsing(false);
      return;
    }

    void parseStatementFile(file)
      .then((result) => {
        if (!active) return;
        let selectionRemaining = MAX_IMPORT_BATCH_SIZE;
        setRows(
          result.rows.map((row) => {
            const selected = row.selected && selectionRemaining > 0;
            if (selected) selectionRemaining -= 1;
            return { ...row, selected };
          }),
        );
        setSkippedRows(result.skippedRows);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message = cause instanceof Error ? cause.message : "";
        setError(message.startsWith("import.") ? message : "import.errorCouldNotRead");
      })
      .finally(() => {
        if (active) setParsing(false);
      });

    return () => {
      active = false;
    };
  }, [file, open]);

  const statementDates = useMemo(
    () => [...new Set(rows.map((row) => row.occurredOn).filter(Boolean))].sort(),
    [rows],
  );
  const identities = useMemo(
    () => [
      ...new Set(
        rows.map((row) => sourceIdentity(row.original)).filter((value): value is string => !!value),
      ),
    ],
    [rows],
  );
  const history = useQuery({
    queryKey: ["statement-history", rows[0]?.id, statementDates],
    queryFn: async () =>
      historyFn({
        data: { dates: statementDates, keys: await Promise.all(identities.map(identityDigest)) },
      }),
    enabled: open && statementDates.length > 0 && !retryPending,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const matches = useMemo(
    () => findSavedMatches(rows, history.data ?? [], rowRate),
    [rows, history.data, rowRate],
  );
  const awaitingHistory = statementDates.length > 0 && !history.isSuccess;
  const selectedRows = retryPending
    ? attemptedRows.current
    : rows.filter((row) => {
        const match = matches.get(row.id);
        return row.selected && isValidRow(row) && (!match || kept[row.id] === match.signature);
      });
  const selectedIds = new Set(selectedRows.map((row) => row.id));
  const selectable = rows.filter(
    (row) =>
      isValidRow(row) &&
      (reviewKind === "all" || row.kind === reviewKind) &&
      (!matches.has(row.id) || selectedIds.has(row.id)),
  );
  const visibleSelected = selectable.filter((row) => selectedIds.has(row.id)).length;
  const fullSelection =
    visibleSelected > 0 &&
    (visibleSelected === selectable.length || selectedRows.length === MAX_IMPORT_BATCH_SIZE);
  function formatTotal(kind: ParsedStatementRow["kind"]) {
    const totals = new Map<string, number>();
    for (const row of selectedRows.filter((r) => r.kind === kind)) {
      const code = row.bookedCurrency || currency;
      totals.set(code, (totals.get(code) ?? 0) + (row.amount ?? 0));
    }
    return (
      [...totals]
        .map(([code, amount]) =>
          [
            new Intl.NumberFormat(language, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(amount),
            code || "—",
          ].join(" "),
        )
        .join(" · ") || "—"
    );
  }

  function updateRow(id: string, patch: Partial<ParsedStatementRow>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function selectValidRows() {
    const visibleIds = new Set(selectable.map((row) => row.id));
    let slots = MAX_IMPORT_BATCH_SIZE - selectedRows.length;
    setRows(
      rows.map((row) => {
        if (!visibleIds.has(row.id)) return row;
        if (fullSelection) return { ...row, selected: false };
        if (row.selected || slots <= 0) return row;
        slots -= 1;
        return { ...row, selected: true };
      }),
    );
  }

  async function importSelected() {
    if (saving || selectedRows.length === 0 || selectedRows.length > MAX_IMPORT_BATCH_SIZE) return;
    if (!retryPending && awaitingHistory) return;
    if (!retryPending) {
      if (selectedRows.some((row) => !rowRate(row))) return;
      pendingPayload.current = selectedRows.map((row) =>
        toImportTransaction(row, rowRate(row)!, currency || null),
      );
      attemptedRows.current = selectedRows;
    }
    setSaving(true);
    try {
      const response = await bulkCreateFn({
        data: {
          transactions: pendingPayload.current,
        },
      });
      setRetryPending(false);
      const importedIds = new Set(selectedRows.map((row) => row.id));
      const dates = selectedRows.map((row) => row.occurredOn).sort();
      const firstDate = dates[0];
      const lastDate = dates[dates.length - 1];
      if (!firstDate || !lastDate) return;

      setRows((current) => current.filter((row) => !importedIds.has(row.id)));
      setNotice(t("import.moreRows", { count: Math.max(0, rows.length - response.imported) }));
      toast.success(t("import.success", { count: response.imported }));
      const kind = selectedRows.every((row) => row.kind === selectedRows[0].kind)
        ? selectedRows[0].kind
        : undefined;
      onImported({ from: firstDate, to: lastDate, kind });
      void queryClient.invalidateQueries();

      if (rows.length === response.imported) {
        onOpenChange(false);
        onFileSelect(null);
      }
    } catch {
      setRetryPending(true);
      void queryClient.invalidateQueries();
      toast.error(t("import.errorSave"));
    } finally {
      setSaving(false);
    }
  }

  const importDisabled =
    parsing ||
    saving ||
    selectedRows.length === 0 ||
    (!retryPending && awaitingHistory) ||
    (!retryPending &&
      selectedRows.some((row) => {
        const rate = rowRate(row);
        return !rate || (row.amount ?? 0) / rate < 0.005;
      }));
  const dates = rows
    .map((row) => row.occurredOn)
    .filter(Boolean)
    .sort();

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,.txt,.pdf,text/csv,text/tab-separated-values,application/pdf"
        className="hidden"
        onChange={(event) => {
          const nextFile = event.currentTarget.files?.[0] ?? null;
          if (nextFile) {
            onFileSelect(nextFile);
            onOpenChange(true);
          }
          event.currentTarget.value = "";
        }}
      />
      <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
        <Upload className="mr-2 h-4 w-4" /> {t("transactions.importStatement")}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (saving) return;
          onOpenChange(nextOpen);
          if (!nextOpen) onFileSelect(null);
        }}
      >
        <DialogContent className="max-h-[92vh] max-w-6xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileUp className="h-5 w-5 text-primary" /> {t("import.title")}
            </DialogTitle>
            <DialogDescription>{t("import.description")}</DialogDescription>
          </DialogHeader>

          {file && <p className="truncate text-xs text-muted-foreground">{file.name}</p>}

          {parsing && (
            <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted-foreground">
              <LoaderCircle className="h-5 w-5 animate-spin" /> {t("import.reading")}
            </div>
          )}

          {!parsing && error && (
            <div
              role="alert"
              className="space-y-3 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm"
            >
              <p>{t(error)}</p>
              {file?.name.toLowerCase().endsWith(".pdf") && (
                <p className="text-muted-foreground">{t("import.pdfScanHint")}</p>
              )}
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                {t("import.tryAnother")}
              </Button>
            </div>
          )}

          {!parsing && !error && rows.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Summary label={t("import.rowCount")} value={String(rows.length)} />
                <Summary label={t("import.selected")} value={String(selectedRows.length)} />
                <Summary label={t("import.expenses")} value={formatTotal("expense")} />
                <Summary label={t("import.income")} value={formatTotal("income")} />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label>
                  {t("import.statementCurrency")}{" "}
                  <select
                    aria-label={t("import.statementCurrency")}
                    value={currency}
                    disabled={saving || retryPending}
                    onChange={(event) => setCurrency(event.target.value as Currency)}
                  >
                    <option value="">{t("import.chooseCurrency")}</option>
                    {CURRENCIES.map((code) => (
                      <option
                        key={code}
                        value={code}
                        disabled={rateFor(code, rates).currency !== code}
                      >
                        {code}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("import.type")}{" "}
                  <select
                    aria-label={t("import.type")}
                    value={reviewKind}
                    onChange={(event) => setReviewKind(event.target.value as typeof reviewKind)}
                  >
                    <option value="all">{t("import.allRows")}</option>
                    <option value="expense">{t("import.expenses")}</option>
                    <option value="income">{t("import.income")}</option>
                  </select>
                </label>
                {selectedRows.some((row) => !rowRate(row)) && (
                  <p role="status">{t("import.missingRate")}</p>
                )}
                {dates.length > 0 && (
                  <span>
                    {t("import.date")}: {dates[0]} – {dates[dates.length - 1]}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {t("import.selectionLimit", { count: MAX_IMPORT_BATCH_SIZE })}
                  {skippedRows > 0 ? ` · ${t("import.skipped", { count: skippedRows })}` : ""}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={selectValidRows}
                  disabled={
                    selectable.length === 0 ||
                    saving ||
                    retryPending ||
                    (visibleSelected === 0 && selectedRows.length >= MAX_IMPORT_BATCH_SIZE)
                  }
                >
                  {fullSelection ? t("import.deselectAll") : t("import.selectValid")}
                </Button>
              </div>

              {awaitingHistory &&
                !retryPending &&
                (history.isError ? (
                  <div role="alert" className="text-sm">
                    <p>{t("import.matchError")}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void history.refetch()}
                    >
                      {t("import.matchRetry")}
                    </Button>
                  </div>
                ) : (
                  <p role="status" className="text-sm">
                    {t("import.matchLoading")}
                  </p>
                ))}
              {retryPending && (
                <p role="alert" className="text-sm text-destructive">
                  {t("import.errorSave")}
                </p>
              )}
              {notice && (
                <p role="status" className="text-sm text-success">
                  {notice}
                </p>
              )}

              <div className="max-h-[46vh] overflow-auto rounded-md border border-border">
                <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-muted text-xs text-muted-foreground">
                    <tr>
                      <th className="w-12 p-2" scope="col">
                        {t("import.include")}
                      </th>
                      <th className="w-40 p-2" scope="col">
                        {t("import.date")}
                      </th>
                      <th className="min-w-52 p-2" scope="col">
                        {t("import.descriptionColumn")}
                      </th>
                      <th className="w-36 p-2" scope="col">
                        {t("import.type")}
                      </th>
                      <th className="w-36 p-2" scope="col">
                        {t("import.amount")}
                      </th>
                      <th className="w-44 p-2" scope="col">
                        {t("import.category")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => {
                      if (reviewKind !== "all" && row.kind !== reviewKind) return null;
                      const valid = isValidRow(row);
                      const match = matches.get(row.id);
                      const merchant = suggestMerchant(row);
                      const categories =
                        row.kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
                      return (
                        <tr key={row.id} className="border-t border-border align-top">
                          <td className="p-2 pt-4">
                            <Checkbox
                              checked={selectedIds.has(row.id)}
                              disabled={
                                !valid ||
                                saving ||
                                retryPending ||
                                (!selectedIds.has(row.id) &&
                                  selectedRows.length >= MAX_IMPORT_BATCH_SIZE)
                              }
                              aria-label={`${t("import.include")} ${index + 1}`}
                              onCheckedChange={(checked) => {
                                if (match)
                                  setKept((current) => ({
                                    ...current,
                                    [row.id]: checked === true ? match.signature : "",
                                  }));
                                updateRow(row.id, { selected: checked === true });
                              }}
                            />
                          </td>
                          <td className="p-2">
                            <Input
                              disabled={saving || retryPending}
                              type="date"
                              value={row.occurredOn}
                              aria-label={`${t("import.date")} ${index + 1}`}
                              aria-invalid={!row.occurredOn}
                              onChange={(event) =>
                                updateRow(row.id, { occurredOn: event.target.value })
                              }
                              className="h-9 min-w-36"
                            />
                          </td>
                          <td className="p-2">
                            <Input
                              disabled={saving || retryPending}
                              value={row.description}
                              aria-label={`${t("import.descriptionColumn")} ${index + 1}`}
                              onChange={(event) =>
                                updateRow(row.id, { description: event.target.value })
                              }
                              maxLength={500}
                              className="h-9"
                            />
                            <StatementDetails
                              source={{
                                ...row.original,
                                currency:
                                  row.original.currency ??
                                  (row.usesBookedCurrency ? currency || null : null),
                              }}
                            />
                            {match && (
                              <details className="mt-2 text-xs">
                                <summary className="cursor-pointer font-medium">
                                  {t(
                                    match.byReference
                                      ? "import.referenceMatch"
                                      : match.sameDescription
                                        ? "import.sameDescription"
                                        : "import.matchTitle",
                                  )}
                                </summary>
                                <p className="mt-1">
                                  {t(
                                    match.byReference ? "import.referenceHelp" : "import.matchHelp",
                                  )}
                                </p>
                                <ul className="mt-1 space-y-1">
                                  {match.entries.map((entry) => (
                                    <li key={entry.id}>
                                      {entry.occurred_on} ·{" "}
                                      {new Intl.NumberFormat(language, {
                                        style: "currency",
                                        currency: "INR",
                                      }).format(entry.amount)}{" "}
                                      · {entry.description || t("import.noDescription")}
                                    </li>
                                  ))}
                                </ul>
                              </details>
                            )}
                            {merchant && (
                              <button
                                type="button"
                                className="mt-2 text-xs text-primary underline"
                                disabled={saving || retryPending}
                                onClick={() =>
                                  updateRow(row.id, {
                                    description: merchant.name,
                                    category:
                                      row.category === "Other" ? merchant.category : row.category,
                                  })
                                }
                              >
                                {t("import.useMerchant", {
                                  name: merchant.name,
                                  category: budgetCategoryLabel(
                                    language,
                                    row.category === "Other" ? merchant.category : row.category,
                                  ),
                                })}
                              </button>
                            )}
                          </td>
                          <td className="p-2">
                            <Select
                              disabled={saving || retryPending}
                              value={row.kind}
                              onValueChange={(value) =>
                                updateRow(row.id, {
                                  kind: value as "expense" | "income",
                                  category: "Other",
                                })
                              }
                            >
                              <SelectTrigger className="h-9">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="expense">{t("import.expenses")}</SelectItem>
                                <SelectItem value="income">{t("import.income")}</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="p-2">
                            <Input
                              disabled={saving || retryPending}
                              type="number"
                              min="0.01"
                              step="any"
                              value={row.amount ?? ""}
                              aria-label={`${t("import.amount")} ${index + 1}`}
                              aria-invalid={row.amount === null || row.amount <= 0}
                              onChange={(event) =>
                                updateRow(row.id, {
                                  amount:
                                    event.target.value === "" ? null : Number(event.target.value),
                                })
                              }
                              className="h-9"
                            />
                            <span className="text-xs text-muted-foreground">
                              {row.bookedCurrency || currency}
                            </span>
                          </td>
                          <td className="p-2">
                            <Select
                              disabled={saving || retryPending}
                              value={
                                categories.some((category) => category === row.category)
                                  ? row.category
                                  : "Other"
                              }
                              onValueChange={(category) => updateRow(row.id, { category })}
                            >
                              <SelectTrigger className="h-9">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {categories.map((category) => (
                                  <SelectItem key={category} value={category}>
                                    {category}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onFileSelect(null);
              }}
              disabled={saving}
            >
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => void importSelected()}
              disabled={importDisabled || Boolean(error)}
            >
              {saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
              {t("import.importSelected", { count: selectedRows.length })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-l-2 border-primary/60 pl-3">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}
