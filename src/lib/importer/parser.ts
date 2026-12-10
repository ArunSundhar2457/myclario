import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";

export type ImportedKind = "expense" | "income";

export interface ParsedStatementRow {
  id: string;
  occurredOn: string;
  description: string;
  amount: number | null;
  kind: ImportedKind;
  category: string;
  selected: boolean;
  bookedCurrency: string | null;
  original: StatementOriginal;
  usesBookedCurrency: boolean;
}

export interface StatementOriginal {
  amount: number | null;
  currency: string | null;
  account: string | null;
  reference: string | null;
}

export interface StatementParseResult {
  rows: ParsedStatementRow[];
  skippedRows: number;
}

type Column =
  | "date"
  | "description"
  | "debit"
  | "credit"
  | "amount"
  | "kind"
  | "category"
  | "currency"
  | "account"
  | "reference"
  | "originalAmount"
  | "originalCurrency";

const HEADER_ALIASES: Record<Column, string[]> = {
  currency: [
    "currency",
    "transaction currency",
    "currency code",
    "account currency",
    "billing currency",
    "booked currency",
    "wahrung",
    "devise",
    "moneda",
  ],
  account: [
    "account",
    "account name",
    "source account",
    "account number",
    "account id",
    "cuenta",
    "compte",
    "konto",
  ],
  reference: [
    "reference",
    "ref",
    "bank ref",
    "reference no",
    "bank reference",
    "transaction reference",
    "transaction id",
    "reference number",
    "utr",
    "rrn",
    "referenz",
    "referencia",
    "reference bancaire",
  ],
  originalAmount: [
    "original amount",
    "foreign amount",
    "montant d origine",
    "importe original",
    "originalbetrag",
  ],
  originalCurrency: [
    "original currency",
    "foreign currency",
    "devise d origine",
    "moneda original",
    "originalwahrung",
  ],
  date: [
    "date",
    "transaction date",
    "trans date",
    "txn date",
    "value date",
    "booking date",
    "posting date",
    "datum",
    "buchungsdatum",
    "fecha",
    "fecha operacion",
    "date operation",
    "date de valeur",
    "date operation",
  ],
  description: [
    "description",
    "narration",
    "particulars",
    "remarks",
    "details",
    "memo",
    "payee",
    "merchant",
    "verwendungszweck",
    "buchungstext",
    "libelle",
    "concepto",
    "descripcion",
  ],
  debit: [
    "debit",
    "withdrawal",
    "paid out",
    "money out",
    "expense",
    "ausgabe",
    "debit amount",
    "debitbetrag",
    "debit amount",
  ],
  credit: [
    "credit",
    "deposit",
    "paid in",
    "money in",
    "income",
    "einnahme",
    "credit amount",
    "creditbetrag",
  ],
  amount: ["amount", "transaction amount", "value", "betrag", "importe", "montant", "net amount"],
  kind: ["type", "transaction type", "dr cr", "debit credit", "direction"],
  category: ["category", "kategorie", "categoria", "categorie"],
};

const INCOME_WORDS = new Set([
  "income",
  "credit",
  "cr",
  "deposit",
  "paid in",
  "money in",
  "salary",
  "einnahme",
  "einnahmen",
  "ingreso",
  "ingresos",
  "revenu",
  "recette",
]);

const EXPENSE_WORDS = new Set([
  "expense",
  "debit",
  "dr",
  "withdrawal",
  "paid out",
  "money out",
  "purchase",
  "ausgabe",
  "ausgaben",
  "gasto",
  "gastos",
  "depense",
  "depenses",
]);

const MONTH_NAMES: Record<string, number> = {
  jan: 1,
  january: 1,
  januar: 1,
  enero: 1,
  janvier: 1,
  feb: 2,
  february: 2,
  februar: 2,
  febrero: 2,
  fevrier: 2,
  mar: 3,
  march: 3,
  marz: 3,
  marzo: 3,
  mars: 3,
  apr: 4,
  april: 4,
  abril: 4,
  avr: 4,
  mai: 5,
  may: 5,
  mayo: 5,
  jun: 6,
  june: 6,
  juni: 6,
  junio: 6,
  juin: 6,
  jul: 7,
  july: 7,
  juli: 7,
  julio: 7,
  juil: 7,
  aug: 8,
  august: 8,
  augusto: 8,
  agosto: 8,
  aout: 8,
  sep: 9,
  sept: 9,
  september: 9,
  septiembre: 9,
  oct: 10,
  october: 10,
  oktober: 10,
  octubre: 10,
  octobre: 10,
  nov: 11,
  november: 11,
  noviembre: 11,
  novembre: 11,
  dec: 12,
  december: 12,
  dezember: 12,
  diciembre: 12,
  decembre: 12,
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseDelimitedRows(input: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = input.replace(/^\uFEFF/, "");

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && character === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (!quoted && (character === "\n" || character === "\r")) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((entry) => entry.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  row.push(cell.trim());
  if (row.some((entry) => entry.length > 0)) rows.push(row);
  return rows;
}

function chooseDelimiter(input: string): string {
  const candidates = [",", ";", "\t", "|"];
  const sample = input
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .slice(0, 12)
    .join("\n");
  let best = ",";
  let bestScore = -1;

  for (const delimiter of candidates) {
    const rows = parseDelimitedRows(sample, delimiter).slice(0, 8);
    if (rows.length === 0) continue;
    const widths = rows.map((candidate) => candidate.length);
    const width = Math.max(...widths);
    const consistency = widths.filter((count) => count === width).length;
    const score = width > 1 ? width * consistency : 0;
    if (score > bestScore) {
      best = delimiter;
      bestScore = score;
    }
  }

  return best;
}

function headerColumns(cells: string[]) {
  const columns: Partial<Record<Column, number>> = {};
  const names = cells.map(normalize);
  for (const column of Object.keys(HEADER_ALIASES) as Column[]) {
    const aliases = HEADER_ALIASES[column];
    const exact = names.findIndex((name) => aliases.includes(name));
    const index =
      exact >= 0
        ? exact
        : names.findIndex((name) => {
            if (Object.values(HEADER_ALIASES).some((other) => other.includes(name))) return false;
            if (
              ["currency", "originalCurrency", "originalAmount", "account", "reference"].includes(
                column,
              )
            )
              return false;
            // Do not mistake a "Value Date" or "Debit / Credit" heading for an amount.
            if (HEADER_ALIASES.date.includes(name) || HEADER_ALIASES.kind.includes(name))
              return false;
            return aliases.some(
              (alias) => name.startsWith(alias + " ") || name.endsWith(" " + alias),
            );
          });
    if (index >= 0) columns[column] = index;
  }
  return columns.date !== undefined &&
    (columns.amount !== undefined ||
      columns.debit !== undefined ||
      columns.credit !== undefined ||
      columns.originalAmount !== undefined)
    ? columns
    : null;
}

function detectHeader(rows: string[][]) {
  for (let index = 0; index < Math.min(rows.length, 20); index++) {
    const columns = headerColumns(rows[index]);
    if (columns) return { index, columns };
  }
  throw new Error("import.errorHeaders");
}

function validDate(year: number, month: number, day: number): string {
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) return "";
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return "";
  }
  return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

export function parseStatementDate(value: string, monthFirst = false): string {
  const clean = value.trim();
  if (!clean) return "";

  const serial = Number(clean);
  if (/^\d{5}(?:\.0+)?$/.test(clean) && serial >= 20000 && serial <= 100000) {
    const date = new Date(Date.UTC(1899, 11, 30) + Math.trunc(serial) * 86_400_000);
    return validDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }

  const iso = clean.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (iso) return validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  const numeric = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (numeric) {
    const first = Number(numeric[1]);
    const second = Number(numeric[2]);
    const year = Number(numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]);
    const useMonthFirst = second > 12 || (first <= 12 && monthFirst);
    const day = useMonthFirst ? second : first;
    const month = useMonthFirst ? first : second;
    return validDate(year, month, day);
  }

  const monthText = normalize(clean).match(/^(\d{1,2}) ([a-z]+) (\d{2,4})$/);
  const dayText = normalize(clean).match(/^([a-z]+) (\d{1,2}) (\d{2,4})$/);
  const match = monthText ?? dayText;
  if (match) {
    const monthIndex = monthText ? 2 : 1;
    const month = MONTH_NAMES[match[monthIndex] ?? ""];
    const day = Number(match[monthText ? 1 : 2]);
    const yearRaw = match[monthText ? 3 : 3] ?? "";
    const year = Number(yearRaw.length === 2 ? `20${yearRaw}` : yearRaw);
    return month ? validDate(year, month, day) : "";
  }

  return "";
}

export function parseStatementAmount(value: string): number | null {
  let clean = value.trim().replace(/[\s\u00a0\u202f]/g, "");
  if (!clean) return null;

  const negativeByParentheses = /^\(.*\)$/.test(clean);
  clean = clean.replace(/[()']/g, "").replace(/[^\d,.'+-]/g, "");
  if (!/\d/.test(clean)) return null;

  const lastComma = clean.lastIndexOf(",");
  const lastDot = clean.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    const decimalSeparator = lastComma > lastDot ? "," : ".";
    const groupSeparator = decimalSeparator === "," ? "." : ",";
    clean = clean.split(groupSeparator).join("").replace(decimalSeparator, ".");
  } else {
    const separator = lastComma >= 0 ? "," : lastDot >= 0 ? "." : "";
    if (separator) {
      const occurrences = clean.split(separator).length - 1;
      const decimals = clean.length - clean.lastIndexOf(separator) - 1;
      const isGrouping = occurrences > 1 || decimals === 3;
      clean = isGrouping ? clean.split(separator).join("") : clean.replace(separator, ".");
    }
  }

  const amount = Number(clean);
  if (!Number.isFinite(amount)) return null;
  return negativeByParentheses ? -Math.abs(amount) : amount;
}

function readCell(row: string[], index: number | undefined): string {
  return index === undefined ? "" : (row[index] ?? "").trim();
}

const currencyCodes = new Set<string>(
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("currency")
    : ["EUR", "GBP", "INR", "USD"],
);

function moneyCurrency(value: string): string | null {
  const code = value
    .toUpperCase()
    .match(/[A-Z]+/g)
    ?.find((word) => currencyCodes.has(word));
  return (
    code ??
    (value.includes("₹") ? "INR" : value.includes("€") ? "EUR" : value.includes("£") ? "GBP" : null)
  );
}

function parseKind(value: string, signedAmount: number | null): ImportedKind {
  const normalized = normalize(value);
  if (INCOME_WORDS.has(normalized)) return "income";
  if (EXPENSE_WORDS.has(normalized)) return "expense";
  return signedAmount !== null && signedAmount > 0 ? "income" : "expense";
}

function validCategory(value: string, kind: ImportedKind): string {
  const categories: readonly string[] = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const normalized = normalize(value);
  return categories.find((category) => normalize(category) === normalized) ?? "Other";
}

export function parseStatementCsv(input: string): StatementParseResult {
  return parseStatementRows(parseDelimitedRows(input, chooseDelimiter(input)));
}

function parseStatementRows(rows: string[][]): StatementParseResult {
  if (rows.length === 0) throw new Error("import.errorEmpty");
  const { index: headerIndex, columns } = detectHeader(rows);

  if (columns.description === undefined) {
    const used = new Set(Object.values(columns));
    const inferredDescription = rows[headerIndex]?.findIndex(
      (_, columnIndex) => !used.has(columnIndex),
    );
    if (inferredDescription !== undefined && inferredDescription >= 0) {
      columns.description = inferredDescription;
    }
  }

  const dataRows = rows.slice(headerIndex + 1);
  if (dataRows.length > 2000) throw new Error("import.errorTooManyRows");
  let skippedRows = 0;
  const parsedRows: ParsedStatementRow[] = [];

  // A date such as 03/24 disambiguates the remaining numeric dates in a US statement.
  const monthFirst = dataRows.some((row) =>
    /^\d{1,2}[-/.](?:1[3-9]|2\d|3[01])[-/.]\d{2,4}$/.test(readCell(row, columns.date)),
  );
  dataRows.forEach((row) => {
    if (!row.some((cell) => cell.trim())) return;
    const occurredOn = parseStatementDate(readCell(row, columns.date), monthFirst);
    const description = readCell(row, columns.description).slice(0, 500);
    const rawKind = readCell(row, columns.kind);
    const rawCategory = readCell(row, columns.category);
    const debit = parseStatementAmount(readCell(row, columns.debit));
    const credit = parseStatementAmount(readCell(row, columns.credit));
    const originalOnly =
      columns.amount === undefined && columns.debit === undefined && columns.credit === undefined;
    const amountColumn = originalOnly ? columns.originalAmount : columns.amount;
    const signedAmount = parseStatementAmount(readCell(row, amountColumn));

    let kind = parseKind(rawKind, signedAmount);
    let amount: number | null = null;
    if (columns.debit !== undefined || columns.credit !== undefined) {
      if (credit !== null && Math.abs(credit) > 0) {
        amount = Math.abs(credit);
        kind = "income";
      } else if (debit !== null && Math.abs(debit) > 0) {
        amount = Math.abs(debit);
        kind = "expense";
      }
    } else if (signedAmount !== null) {
      amount = Math.abs(signedAmount);
    }

    if (!occurredOn && amount === null) {
      skippedRows += 1;
      return;
    }

    const bookedColumn =
      columns.debit !== undefined || columns.credit !== undefined
        ? kind === "income"
          ? columns.credit
          : columns.debit
        : amountColumn;
    const bookedText = readCell(row, bookedColumn);
    const currencyText =
      (originalOnly ? readCell(row, columns.originalCurrency) : "") ||
      readCell(row, columns.currency);
    const bookedCurrency =
      (currencyText ? (moneyCurrency(currencyText) ?? currencyText.toUpperCase()) : null) ??
      moneyCurrency(bookedText) ??
      moneyCurrency(readCell(rows[headerIndex], bookedColumn));
    const originalText = readCell(row, columns.originalAmount);
    const explicitCurrency = readCell(row, columns.originalCurrency).toUpperCase();
    const originalCurrency =
      (explicitCurrency ? (moneyCurrency(explicitCurrency) ?? explicitCurrency) : null) ??
      moneyCurrency(originalText);
    const separate = !originalOnly && Boolean(originalText || originalCurrency);
    const sourceAmount = separate ? parseStatementAmount(originalText) : amount;
    parsedRows.push({
      bookedCurrency,
      usesBookedCurrency: !separate,
      original: {
        amount:
          sourceAmount === null ? null : (kind === "expense" ? -1 : 1) * Math.abs(sourceAmount),
        currency: separate ? originalCurrency : bookedCurrency,
        account: readCell(row, columns.account) || null,
        reference: readCell(row, columns.reference) || null,
      },
      id: crypto.randomUUID(),
      occurredOn,
      description,
      amount,
      kind,
      category: validCategory(rawCategory, kind),
      selected: Boolean(occurredOn && amount !== null && amount > 0),
    });
  });

  if (parsedRows.length === 0) throw new Error("import.errorNoRows");
  return { rows: parsedRows, skippedRows };
}

interface PdfLinePart {
  x: number;
  text: string;
}

function isPdfTextItem(value: unknown): value is { str: string; transform: number[] } {
  if (!value || typeof value !== "object") return false;
  const item = value as { str?: unknown; transform?: unknown };
  return typeof item.str === "string" && Array.isArray(item.transform);
}

async function extractPdfRows(file: File): Promise<string[][]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const workerModule = await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useWasm: false,
    verbosity: 0,
  });
  const output: string[][] = [];
  let columnStarts: number[] = [];
  try {
    const document = await loadingTask.promise;
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const lines: { y: number; parts: PdfLinePart[] }[] = [];

      for (const item of content.items) {
        if (!isPdfTextItem(item) || !item.str.trim()) continue;
        const x = item.transform[4] ?? 0;
        const y = item.transform[5] ?? 0;
        let line = lines.find((candidate) => Math.abs(candidate.y - y) < 3);
        if (!line) {
          line = { y, parts: [] };
          lines.push(line);
        }
        line.parts.push({ x, text: item.str.trim() });
      }

      lines.sort((first, second) => second.y - first.y);
      for (const line of lines) {
        const parts = line.parts.sort((first, second) => first.x - second.x);
        const cells = parts.map((part) => part.text);
        if (headerColumns(cells)) {
          columnStarts = parts.map((part) => part.x);
          if (output.length === 0) output.push(cells);
          continue;
        }
        if (!columnStarts.length) continue;
        // PDFs omit empty cells. Use the horizontal positions to keep credits in their column.
        const row = columnStarts.map(() => "");
        for (const part of parts) {
          let column = 0;
          for (let i = 1; i < columnStarts.length; i++) {
            if (part.x < columnStarts[i] - 8) break;
            column = i;
          }
          row[column] = row[column] ? row[column] + " " + part.text : part.text;
        }
        output.push(row);
        if (output.length > 2001) throw new Error("import.errorTooManyRows");
      }
    }
  } finally {
    await loadingTask.destroy();
  }

  return output;
}

export async function parseStatementFile(file: File): Promise<StatementParseResult> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "pdf") return parseStatementRows(await extractPdfRows(file));
  const bytes = new Uint8Array(await file.arrayBuffer());
  const encoding =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? "utf-16le"
      : bytes[0] === 0xfe && bytes[1] === 0xff
        ? "utf-16be"
        : "utf-8";
  return parseStatementCsv(new TextDecoder(encoding).decode(bytes));
}
