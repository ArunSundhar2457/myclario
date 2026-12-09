import type { LhanaCard } from "@/lib/lhana.logic";
import { useLanguage } from "./language-provider";
import {
  LhanaBudgetCard,
  LhanaComparisonCard,
  LhanaMetricCard,
  LhanaTransactionsCard,
} from "./lhana";

/** Deterministic, server-computed result cards. The model never supplies figures. */
export function LhanaCards({ cards }: { cards: LhanaCard[] }) {
  const { t } = useLanguage();
  if (cards.length === 0) return null;
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {cards.map((card, i) => {
        switch (card.type) {
          case "metric":
            return (
              <LhanaMetricCard
                key={i}
                label={card.label}
                value={card.value}
                {...(card.hint ? { hint: card.hint } : {})}
                tone={card.tone ?? "default"}
              />
            );
          case "comparison":
            return (
              <LhanaComparisonCard
                key={i}
                label={card.label}
                currentLabel={card.currentLabel}
                currentValue={card.currentValue}
                previousLabel={card.previousLabel}
                previousValue={card.previousValue}
                deltaText={card.deltaText}
                tone={card.tone}
              />
            );
          case "budget":
            return (
              <LhanaBudgetCard
                key={i}
                category={card.category}
                spent={card.spent}
                limit={card.limit}
                percentUsed={card.percentUsed}
                usedLabel={t("lhana.card.used")}
                tone={card.tone}
              />
            );
          case "transactions":
            return <LhanaTransactionsCard key={i} title={card.title} items={card.items} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
