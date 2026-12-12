import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { LhanaMessage, LhanaPromptChip, LhanaThinking, LhanaWelcome } from "@/components/lhana";
import { Button } from "@/components/ui/button";

import { useLhanaChat } from "@/hooks/use-lhana-chat";
import { LhanaCards } from "@/components/lhana-cards";

const searchSchema = (search: Record<string, unknown>): { q?: string } => ({
  q: typeof search.q === "string" && search.q.trim() ? search.q.trim().slice(0, 500) : undefined,
});

export const Route = createFileRoute("/_authenticated/lhana")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Ask Lhana — MyClario" },
      {
        name: "description",
        content:
          "Ask Lhana, MyClario's AI money guide, about your spending, budgets, and month — in plain language.",
      },
      { property: "og:title", content: "Ask Lhana — MyClario" },
      {
        property: "og:description",
        content: "Your calm AI guide to your money, inside MyClario.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LhanaPage,
});

function LhanaPage() {
  const { t } = useLanguage();
  const { q } = Route.useSearch();
  const { messages, pending, send, cancel } = useLhanaChat();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prefilled = useRef(false);

  const prompts = [
    t("lhana.promptSpending"),
    t("lhana.promptAfford"),
    t("lhana.promptMonth"),
    t("lhana.promptChange"),
  ];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, pending]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [pending]);

  // Prefill from "Why? Ask Lhana" links — send once, never persist.
  useEffect(() => {
    if (!q || prefilled.current) return;
    // Wait for mounting to settle before starting a cancellable request.
    const timer = window.setTimeout(() => {
      prefilled.current = true;
      void send(q);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [q, send]);

  return (
    <div className="mx-auto flex h-[calc(100dvh-11rem)] max-w-3xl flex-col md:h-[calc(100dvh-7rem)]">
      <div className="flex items-center justify-between pb-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t("lhana.title")}</h1>
          <p className="text-xs text-muted-foreground">{t("lhana.readonlyNote")}</p>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto rounded-3xl border border-border bg-secondary/40 p-4 md:p-6"
        aria-live="polite"
      >
        {messages.length === 0 && !pending ? (
          <LhanaWelcome title={t("lhana.greeting")} body={t("lhana.intro")}>
            <div className="mt-2 flex max-w-md flex-wrap justify-center gap-2">
              {prompts.map((p) => (
                <LhanaPromptChip key={p} label={p} onClick={() => void send(p)} />
              ))}
            </div>
          </LhanaWelcome>
        ) : (
          <>
            {messages.map((m, i) => (
              <div key={i}>
                <LhanaMessage role={m.role}>
                  <span
                    className={
                      m.tone === "error"
                        ? "whitespace-pre-wrap text-destructive"
                        : m.tone === "stopped"
                          ? "whitespace-pre-wrap text-muted-foreground"
                          : "whitespace-pre-wrap"
                    }
                  >
                    {m.text}
                  </span>
                  {m.tone === "degraded" && (
                    <span className="mt-2 block text-xs text-muted-foreground">
                      {t("lhana.degraded")}
                    </span>
                  )}
                </LhanaMessage>
                {m.role === "assistant" && m.cards && m.cards.length > 0 && (
                  <div className="pl-[46px]">
                    <LhanaCards cards={m.cards} />
                  </div>
                )}
              </div>
            ))}
            {pending && <LhanaThinking label={t("lhana.thinking")} />}
          </>
        )}
      </div>

      <form
        className="mt-3 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim() && !pending) {
            void send(input);
            setInput("");
          }
        }}
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (input.trim() && !pending) {
                void send(input);
                setInput("");
              }
            }
          }}
          placeholder={t("lhana.placeholder")}
          aria-label={t("lhana.placeholder")}
          rows={1}
          maxLength={500}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-input bg-card px-4 py-3 text-sm shadow-card outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        {pending ? (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={cancel}
            aria-label={t("lhana.cancel")}
            className="h-11 w-11 rounded-2xl"
          >
            <X className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim()}
            aria-label={t("lhana.send")}
            className="h-11 w-11 rounded-2xl"
          >
            <Send className="h-4 w-4" />
          </Button>
        )}
      </form>
    </div>
  );
}
