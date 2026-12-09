import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import { useAppStore } from "@/lib/app-store";
import { askLhana } from "@/lib/lhana.functions";
import type { LhanaCard } from "@/lib/lhana.logic";

export type LhanaMessageData = {
  role: "user" | "assistant";
  text: string;
  cards?: LhanaCard[];
  tone?: "error" | "stopped" | "degraded";
  startEntry?: boolean;
};

export function useLhanaChat(budgetCategory?: string) {
  const ask = useServerFn(askLhana);
  const { currency, rate } = useCurrency();
  const { language, t } = useLanguage();
  const selectedMonth = useAppStore((state) => state.selectedMonth);
  const [messages, setMessages] = useState<LhanaMessageData[]>([]);
  const [pending, setPending] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  const cancel = () => active.current?.abort();

  const send = useCallback(
    async (raw: string, startEntry = false, retryLast = false) => {
      const text = raw.trim();
      if (!text || active.current) return;
      const controller = new AbortController();
      active.current = controller;
      const history = retryLast ? messages.slice(0, -2) : messages;
      setMessages((prev) => [...(retryLast ? prev.slice(0, -2) : prev), { role: "user", text }]);
      setPending(true);
      try {
        const result = await ask({
          signal: controller.signal,
          data: {
            message: text,
            history: history.slice(-12).map(({ role, text }) => ({ role, text })),
            currency,
            rate,
            month: selectedMonth,
            budgetCategory,
            language,
          },
        });
        if (controller.signal.aborted) throw new Error("aborted");
        if (active.current !== controller) return;
        const answer: LhanaMessageData = result.ok
          ? {
              role: "assistant",
              text: result.reply,
              cards: result.cards,
              tone: result.degraded ? "degraded" : undefined,
              startEntry,
            }
          : {
              role: "assistant",
              text: t(
                result.error === "quota"
                  ? "lhana.limitQuota"
                  : result.error === "cooldown"
                    ? "lhana.limitCooldown"
                    : "lhana.error",
              ),
              tone: "error",
            };
        setMessages((prev) => [...prev, answer]);
      } catch {
        if (active.current !== controller) return;
        const stopped = controller.signal.aborted;
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: t(stopped ? "lhana.stopped" : "lhana.error"),
            tone: stopped ? "stopped" : "error",
          },
        ]);
      } finally {
        if (active.current === controller) {
          active.current = null;
          setPending(false);
        }
      }
    },
    [ask, currency, rate, selectedMonth, budgetCategory, language, messages, t],
  );
  return { messages, setMessages, pending, send, cancel };
}
