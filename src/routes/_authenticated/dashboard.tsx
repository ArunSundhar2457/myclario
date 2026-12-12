import { MonthControls } from "@/components/month-controls";
import { budgetCategoryLabel } from "@/lib/i18n";
import { BudgetChat } from "@/components/budget-chat";
import { DashboardBubble } from "@/components/dashboard-bubble";
import { openDashboardLhana, LHANA_START_ENTRY } from "@/lib/dashboard-lhana";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Pencil,
} from "lucide-react";
import { useAppStore } from "@/lib/app-store";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import type { Currency } from "@/lib/currency";
import { getDailyBriefing } from "@/lib/briefing.functions";
import { toggleTodo } from "@/lib/todos.functions";
import { getProfile } from "@/lib/profile.functions";
import { isoDate } from "@/lib/month";
import { AddTaskSheet, type TodoRow } from "@/routes/_authenticated/planner";
import {
  getSnapshot,
  getSpendingTrend,
  getCategoryBreakdown,
  getBudgetAlerts,
  getTodayTodos,
} from "@/lib/dashboard.functions";
import { AddTransactionSheet } from "@/routes/_authenticated/transactions";
import { currentMonth } from "@/lib/month";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { LhanaAvatar } from "@/components/lhana";

function QueryContent<T>({
  query,
  errorText,
  children,
}: {
  query: UseQueryResult<T>;
  errorText: string;
  children: (data: T) => ReactNode;
}) {
  const { t } = useLanguage();
  if (query.data !== undefined) return children(query.data);
  if (query.isError && !query.isFetching) {
    return (
      <div className="mt-4 space-y-2">
        <p role="alert" className="text-sm text-muted-foreground">
          {errorText}
        </p>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full"
          onClick={() => void query.refetch()}
        >
          <RotateCcw aria-hidden="true" />
          {t("dashboard.retry")}
        </Button>
      </div>
    );
  }
  return (
    <div role="status" className="mt-4">
      <span className="sr-only">{t("dashboard.loading")}</span>
      <Skeleton className="h-14 w-full" />
    </div>
  );
}

function WhyAskLhana() {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => openDashboardLhana(t("lhanaBubble.briefingQuestion"))}
      className="inline-flex items-center gap-2 rounded-full border border-lhana/30 bg-lhana-soft px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-lhana/60"
    >
      <LhanaAvatar size={20} />
      {t("lhana.why")}
    </button>
  );
}

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — MyClario" },
      {
        name: "description",
        content: "See your monthly balance, spending, income, and daily plan in MyClario.",
      },
      { property: "og:title", content: "Dashboard — MyClario" },
      { property: "og:description", content: "A clear view of your money and today's priorities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

type Range = "month" | "all";

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function Dashboard() {
  const { selectedMonth } = useAppStore();
  const { currency, rate } = useCurrency();
  const { language } = useLanguage();
  const today = isoDate(new Date());

  // Bento command center: deliberate visual weights, single-column on mobile.
  const cell = "[&>section]:h-full";
  return (
    <>
      <div className="space-y-5">
        <Header />
        <div className="grid auto-rows-min gap-4 lg:grid-cols-6">
          <div className={`lg:col-span-4 ${cell}`}>
            <MoneyPulse currency={currency} selectedMonth={selectedMonth} />
          </div>
          <div className={`lg:col-span-2 ${cell}`}>
            <BriefingCard
              monthLabelText={monthLabel(selectedMonth)}
              currency={currency}
              month={selectedMonth}
              rate={rate}
              language={language}
              today={today}
            />
          </div>
          <div className={`lg:col-span-4 ${cell}`}>
            <SpendingTrendCard today={today} currency={currency} selectedMonth={selectedMonth} />
          </div>
          <div className={`lg:col-span-2 ${cell}`}>
            <CategoryDonutCard selectedMonth={selectedMonth} currency={currency} />
          </div>
          <div className={`lg:col-span-3 ${cell}`}>
            <BudgetAlertStrip currency={currency} selectedMonth={selectedMonth} />
          </div>
          <div className={`lg:col-span-3 ${cell}`}>
            <TasksCard today={today} />
          </div>
        </div>
      </div>
      <DashboardBubble />
    </>
  );
}

function Header() {
  const { t } = useLanguage();
  const profileFn = useServerFn(getProfile);
  const { data: profile } = useQuery({
    queryKey: ["profile", "me"],
    queryFn: () => profileFn(),
  });
  const displayName = profile?.display_name;
  const greeting = displayName
    ? t("dashboard.greetingNamed").replace("{name}", displayName)
    : t("dashboard.greeting");

  return (
    <header className="flex items-center justify-between gap-4 md:sticky md:top-0 md:z-10 md:bg-background/95 md:py-1 md:backdrop-blur">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{todayLabel()}</p>
        <h1 className="mt-1 break-words font-display text-3xl font-semibold tracking-tight">
          {greeting}
        </h1>
      </div>
      <div className="hidden shrink-0 md:block">
        <MonthControls />
      </div>
    </header>
  );
}

type SnapshotCardProps = {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "primary" | "success" | "destructive" | "accent";
  delay: number;
};

function SnapshotCard({ label, value, icon: Icon, tone, delay }: SnapshotCardProps) {
  const toneBg: Record<SnapshotCardProps["tone"], string> = {
    primary: "bg-primary-soft text-primary",
    success: "bg-[color-mix(in_oklab,var(--success)_18%,var(--background))] text-success",
    destructive:
      "bg-[color-mix(in_oklab,var(--destructive)_15%,var(--background))] text-destructive",
    accent: "bg-[color-mix(in_oklab,var(--accent)_30%,var(--background))] text-accent-foreground",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="rounded-3xl border border-border bg-card p-4 shadow-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <span className={`grid h-8 w-8 place-items-center rounded-lg ${toneBg[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-3 font-display text-2xl font-semibold tabular-nums tracking-tight">
        {value}
      </div>
    </motion.div>
  );
}

/** Dominant bento tile: the month's headline figures, balance first. */
function MoneyPulse({ selectedMonth, currency }: { currency: Currency; selectedMonth: string }) {
  const [range, setRange] = useState<Range>("month");
  const { fmt } = useCurrency();
  const { t } = useLanguage();
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    const begin = () => setAdding(true);
    window.addEventListener(LHANA_START_ENTRY, begin);
    return () => window.removeEventListener(LHANA_START_ENTRY, begin);
  }, []);
  const snapshotFn = useServerFn(getSnapshot);
  const query = useQuery({
    queryKey: ["snapshot", range, selectedMonth],
    queryFn: () => snapshotFn({ data: { range, month: selectedMonth } }),
  });

  return (
    <motion.section
      id="lh-balance"
      tabIndex={-1}
      aria-label={t("dashboard.balance")}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-3xl border border-border bg-gradient-to-br from-lhana-soft via-card to-card p-5 shadow-card md:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("dashboard.balance")}
          </p>
          <p className="text-xs text-muted-foreground">
            {range === "month" ? monthLabel(selectedMonth) : t("dashboard.allTime")}
          </p>
        </div>
        <Select value={range} onValueChange={(v) => setRange(v as Range)}>
          <SelectTrigger className="h-8 w-[130px] rounded-full border-border/60 bg-card/70 text-xs text-muted-foreground">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="month">{t("lhana.card.thisMonth")}</SelectItem>
            <SelectItem value="all">{t("dashboard.allTime")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <QueryContent query={query} errorText={t("dashboard.transactionsError")}>
        {(data) =>
          data.hasEntries ? (
            <>
              <p
                className={`mt-3 font-display text-4xl font-bold tabular-nums tracking-tight md:text-5xl ${
                  data.balance >= 0 ? "text-foreground" : "text-destructive"
                }`}
              >
                {fmt(data.balance)}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SnapshotCard
                  label={t("dashboard.income")}
                  value={fmt(data.income)}
                  icon={TrendingUp}
                  tone="success"
                  delay={0.05}
                />
                <SnapshotCard
                  label={t("dashboard.spent")}
                  value={fmt(data.spent)}
                  icon={TrendingDown}
                  tone="destructive"
                  delay={0.1}
                />
              </div>
            </>
          ) : (
            <div className="mt-5 flex items-start gap-3">
              <button
                type="button"
                aria-label={t("lhanaBubble.dashboardChat")}
                className="self-start rounded-full transition-transform hover:-rotate-6"
                onClick={() => openDashboardLhana()}
              >
                <LhanaAvatar pose="welcome" size={40} />
              </button>
              <div>
                <p className="font-display text-lg font-semibold">
                  {t(range === "all" ? "dashboard.emptyAll" : "dashboard.emptyMonth")}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("dashboard.firstEntryHint")}
                </p>
                <Button size="sm" className="mt-3 rounded-full" onClick={() => setAdding(true)}>
                  {t("dashboard.firstExpense")}
                </Button>
              </div>
            </div>
          )
        }
      </QueryContent>
      {adding && (
        <AddTransactionSheet
          open
          onOpenChange={setAdding}
          defaultKind="expense"
          defaultDate={
            range === "month" && selectedMonth !== currentMonth()
              ? selectedMonth + "-01"
              : undefined
          }
          currency={currency}
          editing={null}
        />
      )}
    </motion.section>
  );
}

function BudgetAlertStrip({
  currency,
  selectedMonth,
}: {
  currency: Currency;
  selectedMonth: string;
}) {
  const { t, language } = useLanguage();
  const fn = useServerFn(getBudgetAlerts);
  const { fmt } = useCurrency();
  const query = useQuery({
    queryKey: ["budget-alerts", selectedMonth],
    queryFn: () => fn({ data: { month: selectedMonth } }),
  });

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-display text-lg font-semibold tracking-tight">{t("budgets.title")}</h2>
      <QueryContent query={query} errorText={t("dashboard.budgetsError")}>
        {(budgets) =>
          budgets.length === 0 ? (
            <div className="mt-3">
              <p className="text-sm text-muted-foreground">{t("dashboard.emptyBudget")}</p>
              <Button asChild size="sm" variant="outline" className="mt-2 rounded-full">
                <Link to="/budgets">{t("dashboard.addBudget")}</Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {budgets.map((b) => {
                const label = budgetCategoryLabel(language, b.category);
                return (
                  <li key={b.id} className="py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold">{label}</span>
                      {b.percent_used >= 80 && (
                        <span className="flex items-center gap-1 text-xs font-medium text-destructive">
                          <AlertTriangle size={14} aria-hidden="true" />
                          {t("budgetChat.percent", { percent: Math.round(b.percent_used) })}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {b.spent === 0
                        ? t("budgetChat.empty", { category: label.toLocaleLowerCase(language) })
                        : t(b.spent > b.monthly_limit ? "budgetChat.over" : "budgetChat.summary", {
                            category: label,
                            spent: fmt(b.spent),
                            limit: fmt(b.monthly_limit),
                            difference: fmt(Math.abs(b.monthly_limit - b.spent)),
                          })}
                    </p>
                    <BudgetChat
                      month={selectedMonth}
                      category={b.category}
                      spent={b.spent}
                      limit={b.monthly_limit}
                    />
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryContent>
    </section>
  );
}

function BriefingCard({
  monthLabelText,
  month,
  currency,
  rate,
  language,
  today,
}: {
  monthLabelText: string;
  month: string;
  currency: string;
  rate: number;
  language: "en" | "de" | "es" | "fr";
  today: string;
}) {
  const { t } = useLanguage();
  const briefingFn = useServerFn(getDailyBriefing);
  const query = useQuery({
    queryKey: ["daily-briefing", monthLabelText, month, currency, rate, language, today],
    queryFn: () =>
      briefingFn({ data: { monthLabel: monthLabelText, month, currency, rate, language, today } }),
    staleTime: 1000 * 60 * 30,
  });

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="rounded-3xl border border-lhana/25 bg-gradient-to-br from-lhana-soft to-card p-5 shadow-card"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={t("lhanaBubble.briefingChat")}
          className="rounded-full"
          onClick={() => openDashboardLhana()}
        >
          <LhanaAvatar size={32} />
        </button>
        <span className="text-xs font-semibold uppercase tracking-wide text-lhana">
          AI Daily Briefing
        </span>
      </div>
      <QueryContent query={query} errorText={t("dashboard.briefingError")}>
        {(data) => (
          <div className="mt-3 space-y-2">
            <p className="font-display text-xl font-semibold tracking-tight">{data.greeting}</p>
            <p className="text-sm leading-relaxed text-foreground/90">{data.insight}</p>
            <p className="text-sm font-medium text-primary">→ {data.nudge}</p>
            <div className="pt-1">
              <WhyAskLhana />
            </div>
          </div>
        )}
      </QueryContent>
    </motion.section>
  );
}

function TasksCard({ today: todayIso }: { today: string }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const listFn = useServerFn(getTodayTodos);
  const toggleFn = useServerFn(toggleTodo);
  const [editing, setEditing] = useState<TodoRow | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const todoQueryKey = ["today-todos", todayIso] as const;
  const query = useQuery({
    queryKey: todoQueryKey,
    queryFn: () => listFn({ data: { today: todayIso } }),
  });

  const mutate = useMutation({
    mutationFn: (vars: { id: string; is_completed: boolean }) => toggleFn({ data: vars }),
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: todoQueryKey });
      const prev = queryClient.getQueryData<{
        rows: Array<{ id: string; is_completed: boolean }>;
        total: number;
      }>(todoQueryKey);
      if (prev) {
        queryClient.setQueryData(todoQueryKey, {
          ...prev,
          rows: prev.rows.map((r) =>
            r.id === vars.id ? { ...r, is_completed: vars.is_completed } : r,
          ),
        });
      }
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(todoQueryKey, ctx.prev);
      toast.error(e.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: todoQueryKey }),
  });

  const today = new Date(`${todayIso}T00:00:00`);
  const y = today.getFullYear();
  const m = today.getMonth() + 1;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="rounded-3xl border border-border bg-card p-5 shadow-card"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold tracking-tight">
          {t("dashboard.todaysTasks")}
        </h2>
        <Button asChild variant="ghost" size="sm" className="text-xs text-muted-foreground">
          <Link to="/planner">{t("dashboard.viewAll")}</Link>
        </Button>
      </div>
      <QueryContent query={query} errorText={t("dashboard.tasksError")}>
        {({ rows, total }) =>
          rows.length === 0 ? (
            <div className="mt-4 space-y-2 rounded-xl border border-dashed border-border p-4">
              <p className="text-sm text-muted-foreground">{t("dashboard.noTasks")}</p>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => setSheetOpen(true)}
              >
                {t("planner.addTask")}
              </Button>
            </div>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-border">
                {rows.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <Checkbox
                      checked={t.is_completed}
                      onCheckedChange={(c) => mutate.mutate({ id: t.id, is_completed: c === true })}
                    />
                    <span
                      className={
                        t.is_completed
                          ? "flex-1 text-sm text-muted-foreground line-through"
                          : "flex-1 text-sm text-foreground"
                      }
                    >
                      {t.title}
                    </span>
                    {t.is_completed && <CheckCircle2 className="h-4 w-4 text-success" />}
                    <button
                      type="button"
                      onClick={() => {
                        setEditing({
                          id: t.id,
                          title: t.title,
                          notes: t.notes ?? null,
                          is_completed: t.is_completed,
                          priority: t.priority,
                          due_date: t.due_date ?? todayIso,
                          due_time: t.due_time ?? null,
                        });
                        setSheetOpen(true);
                      }}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                      aria-label="Edit task"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              {total > rows.length && (
                <p className="mt-3 text-xs text-muted-foreground">
                  +{total - rows.length} more due today
                </p>
              )}
            </>
          )
        }
      </QueryContent>
      <AddTaskSheet
        open={sheetOpen}
        onOpenChange={(v) => {
          setSheetOpen(v);
          if (!v) setEditing(null);
        }}
        date={todayIso}
        year={y}
        month={m}
        editing={editing}
      />
    </motion.section>
  );
}

function SpendingTrendCard({
  currency,
  selectedMonth,
  today,
}: {
  currency: Currency;
  selectedMonth: string;
  today: string;
}) {
  const fn = useServerFn(getSpendingTrend);
  const { fmt } = useCurrency();
  const { t } = useLanguage();
  const query = useQuery({
    queryKey: ["spending-trend", selectedMonth, today],
    queryFn: () => fn({ data: { month: selectedMonth, today } }),
  });

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
      className="rounded-3xl border border-border bg-card p-5 shadow-card"
    >
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight">
            {t("dashboard.spendingTrend")}
          </h2>
          <p className="text-xs text-muted-foreground">{monthLabel(selectedMonth)}</p>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-success" />
            Income
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-destructive" />
            Spent
          </span>
        </div>
      </div>
      <QueryContent query={query} errorText={t("dashboard.trendError")}>
        {(chartData) =>
          chartData.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("dashboard.emptyTrend")}</p>
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--destructive)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--destructive)" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--success)" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="var(--success)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickFormatter={(v: string) => {
                      const [, m, d] = v.split("-");
                      return `${m}/${d}`;
                    }}
                    minTickGap={24}
                  />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number) => fmt(v)}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    stroke="var(--success)"
                    strokeWidth={2}
                    fill="url(#incomeFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="spent"
                    stroke="var(--destructive)"
                    strokeWidth={2}
                    fill="url(#spendFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )
        }
      </QueryContent>
    </motion.section>
  );
}

const DONUT_COLORS = [
  "var(--primary)",
  "var(--success)",
  "var(--accent)",
  "var(--destructive)",
  "var(--muted-foreground)",
];

function CategoryDonutCard({
  selectedMonth,
  currency,
}: {
  selectedMonth: string;
  currency: Currency;
}) {
  const fn = useServerFn(getCategoryBreakdown);
  const { fmt } = useCurrency();
  const { t } = useLanguage();
  const query = useQuery({
    queryKey: ["category-breakdown", selectedMonth],
    queryFn: () => fn({ data: { month: selectedMonth } }),
  });

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="rounded-3xl border border-border bg-card p-5 shadow-card"
    >
      <h2 className="font-display text-lg font-semibold tracking-tight">
        {t("dashboard.byCategory")}
      </h2>
      <p className="text-xs text-muted-foreground">{monthLabel(selectedMonth)}</p>
      <QueryContent query={query} errorText={t("dashboard.categoryError")}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("dashboard.emptyCategory")}</p>
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rows}
                    dataKey="total"
                    nameKey="category"
                    innerRadius={48}
                    outerRadius={75}
                    stroke="none"
                  >
                    {rows.map((_, i) => (
                      <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number) => fmt(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )
        }
      </QueryContent>
    </motion.section>
  );
}
