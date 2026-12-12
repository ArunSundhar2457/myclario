import { PageAddButton } from "@/components/page-add-button";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { Plus, Trash2, Pencil, Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/app-store";
import {
  listTodosForMonth,
  listTodosForDay,
  createTodo,
  updateTodo,
  togglePlannerTodo,
  deleteTodo,
} from "@/lib/planner.functions";
import { useLanguage } from "@/components/language-provider";

type Priority = "low" | "medium" | "high";

export const Route = createFileRoute("/_authenticated/planner")({
  head: () => ({
    meta: [
      { title: "Planner — MyClario" },
      { name: "description", content: "Plan your day, one task at a time." },
      { property: "og:title", content: "Planner — MyClario" },
      {
        property: "og:description",
        content: "Keep daily plans and personal priorities together in MyClario.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlannerPage,
  errorComponent: ({ error }) => (
    <div role="alert" className="p-6 text-sm text-destructive">
      {error instanceof Error ? error.message : String(error)}
    </div>
  ),
  notFoundComponent: () => <div className="p-6 text-sm">Not found.</div>,
});

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function PlannerPage() {
  const { t } = useLanguage();
  const { selectedMonth } = useAppStore();
  const [selected, setSelected] = useState<Date>(new Date());
  const [viewMonth, setViewMonth] = useState<Date>(new Date());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoRow | null>(null);
  const selectedIso = isoDate(selected);
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth() + 1;

  // One-directional sync: global month dropdown -> planner calendar.
  const syncedMonthRef = useRef<string | null>(null);
  useEffect(() => {
    if (syncedMonthRef.current === selectedMonth) return;
    syncedMonthRef.current = selectedMonth;
    const [y, m] = selectedMonth.split("-").map(Number);
    if (!y || !m) return;
    const now = new Date();
    const isCurrent = y === now.getFullYear() && m === now.getMonth() + 1;
    setViewMonth(new Date(y, m - 1, 1));
    setSelected(isCurrent ? now : new Date(y, m - 1, 1));
  }, [selectedMonth]);

  const monthFn = useServerFn(listTodosForMonth);
  const dayFn = useServerFn(listTodosForDay);

  const monthQuery = useQuery({
    queryKey: ["planner-month", year, month],
    queryFn: () => monthFn({ data: { year, month } }),
  });
  const dayQuery = useQuery({
    queryKey: ["planner-day", selectedIso],
    queryFn: () => dayFn({ data: { date: selectedIso } }),
  });

  const daysWithTodos = useMemo(() => {
    const set = new Set<string>();
    for (const t of monthQuery.data ?? []) {
      if (t.due_date) set.add(t.due_date);
    }
    return set;
  }, [monthQuery.data]);

  const dayRows = dayQuery.data ?? [];
  const completedCount = dayRows.filter((t) => t.is_completed).length;

  return (
    <div className="space-y-6 pb-12 md:pb-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {t("planner.title")}
          </h1>
          <p className="text-sm text-muted-foreground">Plan your day, one task at a time.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const now = new Date();
              setSelected(now);
              setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
          >
            Today
          </Button>
          <PageAddButton
            label={t("planner.addTask")}
            onClick={() => {
              setEditingTodo(null);
              setSheetOpen(true);
            }}
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[auto_1fr]">
        <div className="rounded-3xl border border-border bg-card p-3 shadow-card">
          <Calendar
            mode="single"
            selected={selected}
            month={viewMonth}
            onMonthChange={setViewMonth}
            onSelect={(d) => d && setSelected(d)}
            modifiers={{
              hasTodos: (d) => daysWithTodos.has(isoDate(d)),
            }}
            modifiersClassNames={{
              hasTodos:
                "relative after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-primary",
            }}
            className={cn("pointer-events-auto")}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-3xl border border-border bg-card px-4 py-3 shadow-card">
            <div>
              <p className="font-display text-lg font-semibold">
                {format(selected, "EEEE, MMM d")}
              </p>
              <p className="text-xs text-muted-foreground">
                {dayRows.length} task{dayRows.length === 1 ? "" : "s"} · {completedCount} completed
              </p>
            </div>
          </div>

          {dayQuery.isLoading ? (
            <div className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground">
              Loading…
            </div>
          ) : dayRows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
              <p className="font-display text-lg">{t("planner.empty")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                {t("planner.emptyHint").replace("{date}", format(selected, "MMM d"))}
              </p>
              <Button onClick={() => setSheetOpen(true)} className="mt-2">
                <Plus className="mr-1 h-4 w-4" /> {t("planner.addTask")}
              </Button>
            </div>
          ) : (
            <ul className="overflow-hidden rounded-3xl border border-border bg-card shadow-card">
              {dayRows.map((t) => (
                <TaskRow
                  key={t.id}
                  row={t}
                  selectedIso={selectedIso}
                  year={year}
                  month={month}
                  onEdit={(row) => {
                    setEditingTodo(row);
                    setSheetOpen(true);
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </div>

      <AddTaskSheet
        open={sheetOpen}
        onOpenChange={(v) => {
          setSheetOpen(v);
          if (!v) setEditingTodo(null);
        }}
        date={selectedIso}
        year={year}
        month={month}
        editing={editingTodo}
      />
    </div>
  );
}

export type TodoRow = {
  id: string;
  title: string;
  notes: string | null;
  is_completed: boolean;
  priority: string;
  due_date: string | null;
  due_time: string | null;
};

const PRIORITY_STYLE: Record<Priority, string> = {
  low: "bg-secondary text-muted-foreground",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  high: "bg-destructive/10 text-destructive",
};

function TaskRow({
  row,
  selectedIso,
  year,
  month,
  onEdit,
}: {
  row: TodoRow;
  selectedIso: string;
  year: number;
  month: number;
  onEdit: (row: TodoRow) => void;
}) {
  const queryClient = useQueryClient();
  const toggleFn = useServerFn(togglePlannerTodo);
  const delFn = useServerFn(deleteTodo);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["planner-day", selectedIso] });
    queryClient.invalidateQueries({ queryKey: ["planner-month", year, month] });
  };

  const toggle = useMutation({
    mutationFn: (v: boolean) => toggleFn({ data: { id: row.id, is_completed: v } }),
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: () => delFn({ data: { id: row.id } }),
    onSuccess: () => {
      toast.success("Task deleted");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pr = (row.priority as Priority) ?? "medium";
  return (
    <li className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
      <Checkbox
        checked={row.is_completed}
        onCheckedChange={(v) => toggle.mutate(!!v)}
        aria-label={row.is_completed ? "Mark incomplete" : "Mark complete"}
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-medium",
            row.is_completed && "text-muted-foreground line-through",
          )}
        >
          {row.title}
        </p>
        {row.due_time && (
          <p className="text-xs text-muted-foreground">{row.due_time.slice(0, 5)}</p>
        )}
      </div>
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
          PRIORITY_STYLE[pr] ?? PRIORITY_STYLE.medium,
        )}
      >
        {pr}
      </span>
      <button
        type="button"
        onClick={() => onEdit(row)}
        className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
        aria-label="Edit task"
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => del.mutate()}
        className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-destructive"
        aria-label="Delete task"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}

export function AddTaskSheet({
  open,
  onOpenChange,
  date,
  year,
  month,
  editing,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  date: string;
  year: number;
  month: number;
  editing: TodoRow | null;
}) {
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState(false);
  const [notes, setNotes] = useState("");
  const [time, setTime] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const queryClient = useQueryClient();
  const createFn = useServerFn(createTodo);
  const updateFn = useServerFn(updateTodo);
  const isEdit = !!editing;

  useMemo(() => {
    if (open) {
      setTitleError(false);
      if (editing) {
        setTitle(editing.title);
        setNotes(editing.notes ?? "");
        setTime(editing.due_time ? editing.due_time.slice(0, 5) : "");
        setPriority((editing.priority as Priority) ?? "medium");
      } else {
        setTitle("");
        setNotes("");
        setTime("");
        setPriority("medium");
      }
    }
  }, [open, editing]);

  const targetDate = editing?.due_date ?? date;

  const save = useMutation({
    mutationFn: async () => {
      if (isEdit && editing) {
        await updateFn({
          data: {
            id: editing.id,
            title: title.trim(),
            notes: notes.trim() || null,
            due_date: targetDate,
            due_time: time || null,
            priority,
          },
        });
      } else {
        await createFn({
          data: {
            title: title.trim(),
            notes: notes.trim() || null,
            due_date: date,
            due_time: time || null,
            priority,
          },
        });
      }
    },
    onSuccess: () => {
      toast.success(isEdit ? "Task updated" : "Task added");
      onOpenChange(false);
      queryClient.invalidateQueries({ queryKey: ["planner-day", date] });
      queryClient.invalidateQueries({ queryKey: ["planner-day", targetDate] });
      queryClient.invalidateQueries({ queryKey: ["planner-month", year, month] });
      queryClient.invalidateQueries({ queryKey: ["today-todos"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      return;
    }
    setTitleError(false);
    save.mutate();
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl md:max-w-lg md:mx-auto">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit task" : "New task"}</SheetTitle>
          <SheetDescription>
            For {format(new Date(targetDate + "T00:00:00"), "MMM d, yyyy")}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Title</label>
            <Input
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (e.target.value.trim()) setTitleError(false);
              }}
              aria-invalid={titleError}
              aria-describedby={titleError ? "task-title-error" : undefined}
              placeholder="e.g. Review this week's budget"
            />
            {titleError && (
              <p
                id="task-title-error"
                className="mt-1 flex items-center gap-1 text-xs font-medium text-destructive"
              >
                <Info className="h-3.5 w-3.5" />
                Title is required
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Time</label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Priority
              </label>
              <div className="inline-flex w-full rounded-md border border-input p-0.5">
                {(["low", "medium", "high"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={cn(
                      "flex-1 rounded px-2 py-1 text-xs font-medium capitalize transition-colors",
                      priority === p
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={save.isPending}>
            {save.isPending ? "Saving…" : isEdit ? "Save changes" : "Save task"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
