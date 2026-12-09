import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useAppStore } from "@/lib/app-store";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { LhanaAvatar } from "@/components/lhana";
import { Character } from "@/components/lhana-character";
import "@/components/lhana-bubble.css";
import { useLanguage } from "@/components/language-provider";
import { useCurrency } from "@/components/currency-provider";
import { useLhanaChat } from "@/hooks/use-lhana-chat";
import { listTransactions } from "@/lib/transactions.functions";
import { budgetCategoryLabel } from "@/lib/i18n";
import { monthBounds } from "@/lib/month";

type BudgetContext = { category: string; month: string; spent: number; limit: number };
const OpenBudgetChat = createContext<
  ((budget: BudgetContext, trigger: HTMLButtonElement) => void) | null
>(null);

export function BudgetChatProvider({ children }: { children: ReactNode }) {
  const month = useAppStore((s) => s.selectedMonth);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [openedBudgets, setOpenedBudgets] = useState<BudgetContext[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    setActiveCategory(null);
  }, [month, pathname]);
  return (
    <OpenBudgetChat.Provider
      value={(next, button) => {
        trigger.current = button;
        setOpenedBudgets((previous) => [
          ...previous.filter((b) => b.month === next.month && b.category !== next.category),
          next,
        ]);
        setActiveCategory(next.category);
      }}
    >
      {children}
      {openedBudgets
        .filter((b) => b.month === month)
        .map((budget) => (
          <BudgetChatPanel
            key={month + ":" + budget.category}
            {...budget}
            open={activeCategory === budget.category}
            onOpenChange={(value) => setActiveCategory(value ? budget.category : null)}
            restoreFocus={() => {
              if (trigger.current?.isConnected) trigger.current.focus();
            }}
          />
        ))}
    </OpenBudgetChat.Provider>
  );
}

export function BudgetChat(budget: BudgetContext) {
  const show = useContext(OpenBudgetChat);
  const { t, language } = useLanguage();
  const label = budgetCategoryLabel(language, budget.category);
  return (
    <Button
      type="button"
      className="mt-4 gap-2 rounded-full"
      variant="secondary"
      aria-haspopup="dialog"
      aria-label={t("budgetChat.ask", { category: label })}
      onClick={(e) => show?.(budget, e.currentTarget)}
    >
      <LhanaAvatar size={26} />
      {t("budgetChat.ask", { category: label })}
    </Button>
  );
}

function BudgetChatPanel({
  category,
  month,
  spent,
  limit,
  open,
  onOpenChange,
  restoreFocus,
}: BudgetContext & {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  restoreFocus: () => void;
}) {
  const { t, language } = useLanguage();
  const { fmt } = useCurrency();
  const label = budgetCategoryLabel(language, category);
  const { messages, send, pending, cancel } = useLhanaChat(category);
  const [paused, setPaused] = useState(false);
  const [purchases, setPurchases] = useState(false);
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const spendingButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const focusOnSwitch = useRef(false);
  const monthLabel = new Date(month + "-01T12:00:00").toLocaleDateString(language, {
    month: "long",
    year: "numeric",
  });
  useEffect(() => {
    if (open && !purchases) end.current?.scrollIntoView({ block: "nearest" });
  }, [open, purchases, messages, pending]);
  useEffect(() => {
    if (focusOnSwitch.current) {
      (purchases ? backButton : spendingButton).current?.focus();
      focusOnSwitch.current = false;
    }
  }, [purchases]);
  const switchView = (value: boolean) => {
    focusOnSwitch.current = true;
    setPurchases(value);
  };
  const ask = (value: string) => {
    if (!value.trim() || pending) return;
    setDraft("");
    void send(value);
  };
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value);
        if (!value) setPurchases(false);
      }}
    >
      <SheetContent
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          restoreFocus();
        }}
        className="flex h-dvh w-full flex-col gap-4 sm:max-w-md"
      >
        <SheetHeader className="flex-row items-center gap-3 pr-6 text-left">
          <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-full bg-lhana-soft">
            <Character
              paused={paused}
              mood={
                pending ? "thinking" : draft ? "listening" : messages.length ? "reply" : "welcome"
              }
            />
          </span>
          <div>
            <SheetTitle>
              {purchases ? t("budgetChat.list", { category: label }) : "Lhana"}
            </SheetTitle>
            <SheetDescription>
              {t("budgetChat.budget", { category: label })} · {monthLabel}
            </SheetDescription>
          </div>
          <Button
            type="button"
            className="ml-auto shrink-0"
            size="icon"
            variant="ghost"
            aria-label={t(paused ? "lhanaBubble.play" : "lhanaBubble.pause")}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </Button>
        </SheetHeader>
        {purchases ? (
          <>
            <Button
              ref={backButton}
              className="self-start"
              variant="outline"
              onClick={() => switchView(false)}
            >
              <ArrowLeft />
              {t("budgetChat.back")}
            </Button>
            <BudgetPurchases month={month} category={category} />
          </>
        ) : (
          <>
            <div
              role="log"
              aria-live="polite"
              className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1"
            >
              <p className="rounded-2xl bg-lhana-soft p-4 text-sm">
                {t(spent > limit ? "budgetChat.over" : "budgetChat.summary", {
                  category: label,
                  spent: fmt(spent),
                  limit: fmt(limit),
                  difference: fmt(Math.abs(limit - spent)),
                })}
              </p>
              <Button ref={spendingButton} variant="outline" onClick={() => switchView(true)}>
                {t("budgetChat.see", { category: label.toLocaleLowerCase(language) })}
                <ArrowRight />
              </Button>
              {messages.length === 0 && (
                <Button className="block" variant="ghost" onClick={() => ask(t("budgetChat.how"))}>
                  {t("budgetChat.how")}
                </Button>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={
                    m.role === "user"
                      ? "ml-10 rounded-2xl bg-secondary p-3 text-sm"
                      : "mr-4 rounded-2xl bg-lhana-soft p-3 text-sm"
                  }
                >
                  <span className="sr-only">
                    {m.role === "user" ? t("lhanaBubble.you") : "Lhana"}:{" "}
                  </span>
                  {m.text}
                  {m.tone === "degraded" && (
                    <small className="mt-1 block text-muted-foreground">
                      {t("lhana.degraded")}
                    </small>
                  )}
                  {m.tone === "error" &&
                    i === messages.length - 1 &&
                    messages[i - 1]?.role === "user" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void send(messages[i - 1].text, false, true)}
                      >
                        {t("dashboard.retry")}
                      </Button>
                    )}
                </div>
              ))}
              {pending && <p className="text-sm text-muted-foreground">{t("lhana.thinking")}</p>}
              <div ref={end} />
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                ask(draft);
              }}
            >
              <Input
                value={draft}
                maxLength={500}
                aria-label={t("lhana.placeholder")}
                placeholder={t("lhana.placeholder")}
                onChange={(e) => setDraft(e.target.value)}
              />
              {pending ? (
                <Button type="button" variant="outline" onClick={cancel}>
                  {t("lhana.cancel")}
                </Button>
              ) : (
                <Button disabled={!draft.trim()} type="submit">
                  {t("lhana.send")}
                </Button>
              )}
            </form>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function BudgetPurchases({ month, category }: { month: string; category: string }) {
  const { t, language } = useLanguage();
  const { fmt } = useCurrency();
  const label = budgetCategoryLabel(language, category);
  const [page, setPage] = useState(1);
  const list = useServerFn(listTransactions);
  const { first, nextFirst } = monthBounds(month);
  const last = new Date(nextFirst + "T12:00:00Z");
  last.setUTCDate(0);
  const filters = {
    kind: "expense" as const,
    category,
    from: first,
    to: last.toISOString().slice(0, 10),
    page,
    pageSize: 10,
  };
  const query = useQuery({
    queryKey: ["transactions", filters],
    queryFn: () => list({ data: filters }),
  });
  if (query.isPending) return <p role="status">{t("budgetChat.loading")}</p>;
  if (query.isError)
    return (
      <div role="alert">
        <p>{t("budgetChat.failed", { category: label })}</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          {t("dashboard.retry")}
        </Button>
      </div>
    );
  const { rows, total } = query.data;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {!rows.length ? (
        <p>{t("budgetChat.empty", { category: label.toLocaleLowerCase(language) })}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">
                  {row.description || t("budgetChat.purchase", { category: label })}
                </p>
                <p className="text-sm text-muted-foreground">
                  {new Date(row.occurred_on + "T12:00:00").toLocaleDateString(language, {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
              <span className="font-semibold tabular-nums">{fmt(row.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {total > filters.pageSize && (
        <div className="flex justify-between gap-3">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            {t("transactions.previous")}
          </Button>
          <Button
            variant="outline"
            disabled={page * filters.pageSize >= total}
            onClick={() => setPage(page + 1)}
          >
            {t("transactions.next")}
          </Button>
        </div>
      )}
    </div>
  );
}
