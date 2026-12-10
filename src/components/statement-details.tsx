import { useLanguage } from "@/components/language-provider";
import type { StatementOriginal } from "@/lib/importer/parser";

export function StatementDetails({ source }: { source: StatementOriginal }) {
  const { t, language } = useLanguage();
  const missing = t("import.notProvided");
  const amount =
    source.amount === null
      ? missing
      : new Intl.NumberFormat(language, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 12,
        }).format(source.amount);
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer font-medium text-primary">
        {t("import.originalDetails")}
      </summary>
      <dl className="mt-2 grid gap-1 break-words">
        {[
          ["import.originalAmount", amount],
          ["import.originalCurrency", source.currency],
          ["import.sourceAccount", source.account],
          ["import.bankReference", source.reference],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="inline text-muted-foreground">{t(label!)} · </dt>
            <dd className="inline">{value ?? missing}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
