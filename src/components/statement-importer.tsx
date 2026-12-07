import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { MAX_IMPORT_BATCH_SIZE } from "@/lib/importer/schema";
import { bulkCreateTransactions } from "@/lib/transactions.functions";
import { parseStatementFile, type ParsedStatementRow } from "@/lib/importer/parser";

const MAX_FILE_BYTES = 15 * 1024 * 1024;

interface StatementImporterProps {
  file: File | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFileSelect: (file: File | null) => void;
  onImported: (range: { from: string; to: string }) => void;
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
  const { currency } = useCurrency();
  const queryClient = useQueryClient();
  const bulkCreateFn = useServerFn(bulkCreateTransactions);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ParsedStatementRow[]>([]);
  const [skippedRows, setSkippedRows] = useState(0);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!open || !file) return;
    let active = true;
    setParsing(true);
    setError("");
    setNotice("");
    setRows([]);
    setSkippedRows(0);

    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !["csv", "tsv", "txt", "pdf"].includes(extension)) {
      setError(t("import.errorFileType"));
      setParsing(false);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(t("import.errorFileSize"));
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
        setError(message.startsWith("import.") ? t(message) : t("import.errorCouldNotRead"));
      })
      .finally(() => {
        if (active) setParsing(false);
      });

    return () => {
      active = false;
    };
  }, [file, open, t]);

  const validCount = useMemo(() => rows.filter(isValidRow).length, [rows]);
  const selectedRows = useMemo(() => rows.filter((row) => row.selected && isValidRow(row)), [rows]);
  const selectedIncome = selectedRows
    .filter((row) => row.kind === "income")
    .reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const selectedExpenses = selectedRows
    .filter((row) => row.kind === "expense")
    .reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(language, { style: "currency", currency, maximumFractionDigits: 2 }),
    [currency, language],
  );

  function updateRow(id: string, patch: Partial<ParsedStatementRow>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function selectValidRows() {
    const allSelected = rows.filter(isValidRow).every((row) => row.selected);
    if (allSelected && validCount > 0) {
      setRows((current) => current.map((row) => ({ ...row, selected: false })));
      return;
    }

    let remaining = MAX_IMPORT_BATCH_SIZE;
    setRows((current) =>
      current.map((row) => {
        const selected = isValidRow(row) && remaining > 0;
        if (selected) remaining -= 1;
        return { ...row, selected };
      }),
    );
  }

  async function importSelected() {
    if (selectedRows.length === 0 || selectedRows.length > MAX_IMPORT_BATCH_SIZE) return;
    setSaving(true);
    try {
      const response = await bulkCreateFn({
        data: {
          transactions: selectedRows.map((row) => ({
            kind: row.kind,
            amount: row.amount ?? 0,
            category: row.category,
            description: row.description || null,
            occurred_on: row.occurredOn,
          })),
        },
      });
      const importedIds = new Set(selectedRows.map((row) => row.id));
      const dates = selectedRows.map((row) => row.occurredOn).sort();
      const firstDate = dates[0];
      const lastDate = dates[dates.length - 1];
      if (!firstDate || !lastDate) return;

      setRows((current) => current.filter((row) => !importedIds.has(row.id)));
      setNotice(t("import.moreRows", { count: Math.max(0, rows.length - response.imported) }));
      toast.success(t("import.success", { count: response.imported }));
      onImported({ from: firstDate, to: lastDate });
      void queryClient.invalidateQueries();

      if (rows.length === response.imported) {
        onOpenChange(false);
        onFileSelect(null);
      }
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("import.errorCouldNotRead"));
    } finally {
      setSaving(false);
    }
  }

  const importDisabled = parsing || saving || selectedRows.length === 0;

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
              <p>{error}</p>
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
                <Summary label={t("import.expenses")} value={formatter.format(selectedExpenses)} />
                <Summary label={t("import.income")} value={formatter.format(selectedIncome)} />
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
                  disabled={validCount === 0}
                >
                  {rows.filter(isValidRow).every((row) => row.selected) && validCount > 0
                    ? t("import.deselectAll")
                    : t("import.selectValid")}
                </Button>
              </div>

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
                      const valid = isValidRow(row);
                      const categories =
                        row.kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
                      return (
                        <tr key={row.id} className="border-t border-border align-top">
                          <td className="p-2 pt-4">
                            <Checkbox
                              checked={row.selected}
                              disabled={!valid || saving}
                              aria-label={`${t("import.include")} ${index + 1}`}
                              onCheckedChange={(checked) =>
                                updateRow(row.id, { selected: checked === true })
                              }
                            />
                          </td>
                          <td className="p-2">
                            <Input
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
                              value={row.description}
                              aria-label={`${t("import.descriptionColumn")} ${index + 1}`}
                              onChange={(event) =>
                                updateRow(row.id, { description: event.target.value })
                              }
                              maxLength={500}
                              className="h-9"
                            />
                          </td>
                          <td className="p-2">
                            <Select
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
                          </td>
                          <td className="p-2">
                            <Select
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
