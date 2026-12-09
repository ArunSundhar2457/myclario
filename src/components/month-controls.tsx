import { useAppStore } from "@/lib/app-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function monthOptions(): { value: string; label: string }[] {
  const opts: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString(undefined, { month: "long", year: "numeric" });
    opts.push({ value, label });
  }
  return opts;
}

export function MonthControls() {
  const { selectedMonth, setSelectedMonth } = useAppStore();
  const now = new Date();
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const isCurrent = selectedMonth === current;
  return (
    <div className="flex items-center gap-2">
      {!isCurrent && (
        <button
          type="button"
          onClick={() => setSelectedMonth(current)}
          className="h-11 rounded-full border border-primary/40 bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary/20 md:h-9"
          title="Jump back to this month"
        >
          This month
        </button>
      )}
      <Select value={selectedMonth} onValueChange={setSelectedMonth}>
        <SelectTrigger className="h-11 w-max max-w-[calc(100vw-1.5rem)] text-sm md:h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {monthOptions().map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
              {o.value === current ? " · Current" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
