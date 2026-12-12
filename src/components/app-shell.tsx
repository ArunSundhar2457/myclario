import { ClarioMark } from "@/components/clario-mark";
import { openDashboardLhana } from "@/lib/dashboard-lhana";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Home,
  Wallet,
  PiggyBank,
  CalendarCheck,
  Sparkles,
  LogOut,
  Settings as SettingsIcon,
} from "lucide-react";

import { useState, type ReactNode } from "react";
import { MonthControls } from "@/components/month-controls";
import { CurrencyProvider } from "@/components/currency-provider";
import { LanguageProvider, useLanguage } from "@/components/language-provider";
import { supabase } from "@/integrations/supabase/client";
import { SettingsModal } from "@/components/settings-modal";
import { LhanaAvatar } from "@/components/lhana";

import { toast } from "sonner";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", labelKey: "nav.dashboard", icon: Home, enabled: true },
  { to: "/transactions", labelKey: "nav.transactions", icon: Wallet, enabled: true },
  { to: "/budgets", labelKey: "nav.budgets", icon: PiggyBank, enabled: true },
  { to: "/planner", labelKey: "nav.planner", icon: CalendarCheck, enabled: true },
  { to: "/insights", labelKey: "nav.insights", icon: Sparkles, enabled: true },
] as const;

function Brand() {
  const { t } = useLanguage();
  return (
    <Link
      to="/dashboard"
      className="flex items-center gap-2.5 px-3 py-2 self-start"
      aria-label="MyClario home"
    >
      <ClarioMark className="h-10 w-10 shrink-0" />
      <div className="flex flex-col leading-none">
        <span
          className="font-display tracking-tight text-foreground"
          style={{ fontSize: "22px", fontWeight: 700 }}
        >
          MyClario
        </span>
        <span className="mt-1 hidden text-muted-foreground sm:block" style={{ fontSize: "10px" }}>
          {t("brand.tagline")}
        </span>
      </div>
    </Link>
  );
}

function AssistantEntry({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const pathname = useRouterState({
    select: (state) => state.location.pathname.replace(/\/$/, ""),
  });
  if (compact && pathname === "/lhana") return null;
  const label = t("nav.lhana");
  return (
    <Link
      to="/lhana"
      data-lhana-entry=""
      aria-label={label}
      title={label}
      aria-haspopup={pathname === "/dashboard" ? "dialog" : undefined}
      onClick={(event) => {
        if (
          pathname === "/dashboard" &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          openDashboardLhana(undefined, event.currentTarget);
        }
      }}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border border-lhana/30 bg-lhana-soft text-sm font-semibold text-foreground hover:border-lhana/60 focus-visible:outline-2 focus-visible:outline-lhana",
        compact ? "min-w-11 justify-center px-2" : "mt-3 rounded-xl px-3 py-2",
      )}
    >
      <span aria-hidden="true">
        <LhanaAvatar size={28} />
      </span>
      <span className={compact ? "hidden min-[410px]:inline" : undefined}>{label}</span>
    </Link>
  );
}

function Sidebar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  async function signOut() {
    await supabase.auth.signOut();
    toast.success(t("nav.signedOut"));
    navigate({ to: "/auth", replace: true });
  }

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-sidebar px-3 py-5 md:flex">
      <div className="px-0">
        <Brand />
      </div>
      <nav className="mt-8 flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          const content = (
            <span
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary-soft text-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                !item.enabled && "cursor-not-allowed opacity-60",
              )}
            >
              <Icon className="h-4 w-4" />
              {t(item.labelKey)}
              {!item.enabled && (
                <span className="ml-auto text-[10px] uppercase tracking-wide text-muted-foreground">
                  soon
                </span>
              )}
            </span>
          );
          return item.enabled ? (
            <Link key={item.to} to={item.to}>
              {content}
            </Link>
          ) : (
            <button
              key={item.to}
              type="button"
              onClick={() => toast.info(`${t(item.labelKey)} arrives in the next build.`)}
              className="text-left"
            >
              {content}
            </button>
          );
        })}
        <AssistantEntry />
      </nav>
      <div className="flex flex-col gap-1 border-t border-border pt-3">
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <SettingsIcon className="h-4 w-4" /> {t("nav.settings")}
        </button>

        <button
          type="button"
          onClick={signOut}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="h-4 w-4" /> {t("nav.signOut")}
        </button>
      </div>
    </aside>
  );
}

function MobileHeader({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  async function signOut() {
    await supabase.auth.signOut();
    toast.success(t("nav.signedOut"));
    navigate({ to: "/auth", replace: true });
  }
  return (
    <header className="sticky top-0 z-20 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-background/85 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur md:hidden">
      <div className="min-w-0">
        <Brand />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <AssistantEntry compact />
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t("nav.settings")}
          className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <SettingsIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={signOut}
          aria-label={t("nav.signOut")}
          className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
      <div className="col-span-2 flex justify-end">
        <MonthControls />
      </div>
    </header>
  );
}

function DesktopHeader() {
  const dashboard = useRouterState({
    select: (s) => s.location.pathname.replace(/\/$/, "") === "/dashboard",
  });
  if (dashboard) return null;
  return (
    <header className="sticky top-0 z-10 hidden items-center justify-end border-b border-border bg-background/85 px-8 py-4 backdrop-blur md:flex">
      <MonthControls />
    </header>
  );
}

function BottomNav() {
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 flex items-stretch justify-around border-t border-border bg-background/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.to;
        const inner = (
          <span
            className={cn(
              "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1.5 text-[10px] font-medium",
              active ? "text-primary" : "text-muted-foreground",
              !item.enabled && "opacity-60",
            )}
          >
            <Icon className="h-5 w-5" />
            {t(item.labelKey)}
          </span>
        );
        return item.enabled ? (
          <Link key={item.to} to={item.to} className="flex flex-1">
            {inner}
          </Link>
        ) : (
          <button
            key={item.to}
            type="button"
            className="flex flex-1"
            onClick={() => toast.info(`${t(item.labelKey)} arrives in the next build.`)}
          >
            {inner}
          </button>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <LanguageProvider>
      <CurrencyProvider>
        <div className="flex min-h-screen w-full bg-background">
          <Sidebar onOpenSettings={() => setSettingsOpen(true)} />
          <div className="flex min-w-0 flex-1 flex-col">
            <MobileHeader onOpenSettings={() => setSettingsOpen(true)} />
            <DesktopHeader />
            <main className="flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-6">
              <div className="mx-auto w-full max-w-[1200px]">{children}</div>
            </main>
          </div>
          <BottomNav />
          <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
        </div>
      </CurrencyProvider>
    </LanguageProvider>
  );
}
