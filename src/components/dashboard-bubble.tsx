import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUp, Compass, Pause, Play, X } from "lucide-react";
import { useLanguage } from "./language-provider";
import { Character, type Mood } from "./lhana-character";
import "./lhana-bubble.css";

import { useLhanaChat } from "@/hooks/use-lhana-chat";
import { LHANA_OPEN, LHANA_START_ENTRY, LHANA_ENTRY_SAVED } from "@/lib/dashboard-lhana";
import { LhanaCards } from "./lhana-cards";

type Trip = {
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  duration: number;
  pace: number;
};

export function DashboardBubble() {
  const [open, setOpen] = useState(false);
  const [replay, setReplay] = useState<"thinking" | "running" | null>(null);
  const [replayId, setReplayId] = useState(0);
  const [paused, setPaused] = useState(false);
  const { messages: lines, setMessages: setLines, send: ask, pending, cancel } = useLhanaChat();
  const [draft, setDraft] = useState("");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [saved, setSaved] = useState(false);
  const [arrived, setArrived] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const historyEnd = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const restoreFocus = useRef(false);
  const { t } = useLanguage();

  useEffect(() => {
    const show = (event: Event) => {
      const nav =
        event.target instanceof HTMLElement && event.target.hasAttribute("data-lhana-entry");
      const source = nav ? event.target : document.activeElement;
      if (source instanceof HTMLElement) opener.current = source;
      restoreFocus.current = true;
      setOpen((current) => (nav ? !current : true));
      setReplay(null);
      const question = (event as CustomEvent<string | undefined>).detail;
      if (question) {
        if (pending) setDraft(question);
        else void ask(question);
      }
    };
    window.addEventListener(LHANA_OPEN, show);
    return () => window.removeEventListener(LHANA_OPEN, show);
  }, [ask, pending]);

  useEffect(() => {
    let timer: number;
    const celebrate = () => {
      setSaved(true);
      clearTimeout(timer);
      timer = window.setTimeout(() => setSaved(false), 3400);
      setLines((prev) => [...prev, { role: "assistant", text: t("lhanaBubble.savedNote") }]);
    };
    window.addEventListener(LHANA_ENTRY_SAVED, celebrate);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(LHANA_ENTRY_SAVED, celebrate);
    };
  }, [setLines, t]);
  useEffect(() => {
    if (open) historyEnd.current?.scrollIntoView({ block: "nearest" });
  }, [lines, pending, open]);
  useEffect(() => {
    if (!trip) return;
    const travelTime =
      paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : trip.duration;
    const land = window.setTimeout(() => setArrived(true), travelTime);
    const finish = window.setTimeout(() => {
      setTrip(null);
      setArrived(false);
    }, travelTime + 1650);
    return () => {
      clearTimeout(land);
      clearTimeout(finish);
    };
  }, [trip, paused]);

  useEffect(() => {
    if (!open || !replay) return;
    const done = window.setTimeout(() => setReplay(null), replay === "running" ? 4200 : 3200);
    return () => clearTimeout(done);
  }, [open, replay, replayId]);

  function preview(pose: "running" | "thinking") {
    setReplay(pose);
    setReplayId((value) => value + 1);
  }

  function send(raw: string) {
    const text = raw.trim();
    if (!text || pending) return;
    setReplay(null);
    setDraft("");
    // Keep the entry shortcut with the onboarding prompt, including common typed variants.
    const startEntry =
      text === t("lhanaBubble.firstExpense") ||
      /\b(?:add|log|record)\b.*\b(?:income|expense|transaction|entry)\b/i.test(text);
    void ask(text, startEntry);
  }

  function showBalance() {
    const card = document.getElementById("lh-balance");
    const start = document.querySelector("#lh-stage canvas")?.getBoundingClientRect();
    if (!card || !start) return;
    setReplay(null);
    setOpen(false);
    restoreFocus.current = false;
    card.scrollIntoView({ behavior: "instant", block: "center" });
    card.focus({ preventScroll: true });
    const box = card.getBoundingClientRect();
    const startX = start.left + start.width / 2 - 44;
    const startY = start.bottom - 128;
    const endX = Math.min(window.innerWidth - 65, box.left + 20);
    const endY = Math.max(2, box.top - 106);
    const dx = endX - startX,
      dy = endY - startY;
    const duration = Math.max(1450, Math.min(6500, Math.hypot(dx, dy) / 0.192));
    const pace = Math.min(
      3.7,
      Math.max(1.7, ((Math.abs(dx) / (duration / 1000)) * 0.42) / ((49 * 128) / 250)),
    );
    setArrived(false);
    setTrip({ startX, startY, dx, dy, duration, pace });
    setLines((prev) => [...prev, { role: "assistant", text: t("lhanaBubble.balanceNote") }]);
  }
  const mood: Mood = pending
    ? "thinking"
    : draft
      ? "listening"
      : lines.length
        ? "reply"
        : "welcome";
  const stageMood = replay ?? (saved ? "celebrating" : mood);
  return (
    <div data-lh-paused={paused} className="lh-widget">
      <Dialog.Root open={open} onOpenChange={setOpen} modal={false}>
        <Dialog.Content
          className="lh-panel"
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            if (window.matchMedia("(min-width: 640px)").matches)
              field.current?.focus({ preventScroll: true });
          }}
          onInteractOutside={(event) => {
            if (event.target instanceof Element && event.target.closest("[data-lhana-entry]"))
              event.preventDefault();
            else restoreFocus.current = false;
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (restoreFocus.current && opener.current?.isConnected)
              opener.current.focus({ preventScroll: true });
          }}
        >
          <header className="lh-head">
            <div>
              <Dialog.Title className="font-display text-lg font-bold">Lhana</Dialog.Title>
              <p className="text-xs text-muted-foreground">{t("lhanaBubble.guide")}</p>
            </div>
            <button
              type="button"
              aria-label={paused ? t("lhanaBubble.play") : t("lhanaBubble.pause")}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
            <Dialog.Close aria-label={t("lhanaBubble.close")}>
              <X size={19} />
            </Dialog.Close>
          </header>
          <div className="lh-stage" id="lh-stage" data-replay={replay ?? ""}>
            <div className="lh-stage-orbit" aria-hidden="true" />
            <span className="lh-stage-actor" key={replay === "running" ? replayId : "portrait"}>
              <Character
                mood={stageMood}
                paused={paused}
                shot={replay === "running" ? "full" : "portrait"}
                pace={2.25}
              />
            </span>
            <span role="status">
              {replay === "running"
                ? t("lhanaBubble.running")
                : replay === "thinking" || pending
                  ? t("lhanaBubble.thinking")
                  : draft
                    ? t("lhanaBubble.listening")
                    : lines.length
                      ? t("lhanaBubble.reply")
                      : t("lhanaBubble.welcome")}
            </span>
          </div>
          <div className="lh-replays" aria-label={t("lhanaBubble.motions")}>
            <button type="button" disabled={pending} onClick={() => preview("running")}>
              {t("lhanaBubble.replayRun")}
            </button>
            <button type="button" disabled={pending} onClick={() => preview("thinking")}>
              {t("lhanaBubble.replayThinking")}
            </button>
          </div>
          <div
            className="lh-history"
            role="log"
            aria-label={t("lhanaBubble.history")}
            aria-live="polite"
          >
            {!lines.length && (
              <>
                <p className="lh-line">{t("lhanaBubble.prompt")}</p>
                <button
                  className="lh-suggestion"
                  onClick={() => void send(t("lhanaBubble.firstExpense"))}
                >
                  {t("lhanaBubble.firstExpense")}
                </button>
                <button
                  className="lh-suggestion"
                  onClick={() => void send(t("lhanaBubble.spending"))}
                >
                  {t("lhanaBubble.spending")}
                </button>
              </>
            )}
            {lines.map((line, i) => (
              <Fragment key={i}>
                <p className="lh-line" data-speaker={line.role} data-tone={line.tone}>
                  <span className="sr-only">
                    {line.role === "user" ? t("lhanaBubble.you") : "Lhana"}:{" "}
                  </span>
                  {line.text}
                  {line.tone === "degraded" && (
                    <small className="mt-2 block text-muted-foreground">
                      {t("lhana.degraded")}
                    </small>
                  )}
                </p>
                {line.cards && <LhanaCards cards={line.cards} />}
              </Fragment>
            ))}
            {lines[lines.length - 1]?.startEntry && (
              <button
                type="button"
                className="lh-suggestion"
                onClick={() => {
                  setOpen(false);
                  restoreFocus.current = false;
                  window.dispatchEvent(new Event(LHANA_START_ENTRY));
                }}
              >
                {t("lhanaBubble.openForm")}
              </button>
            )}
            <div ref={historyEnd} />
          </div>
          <button type="button" className="lh-guide" onClick={showBalance}>
            <Compass size={15} /> {t("lhanaBubble.showBalance")}
          </button>
          <form
            className="lh-form"
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
          >
            <input
              ref={field}
              aria-label={t("lhanaBubble.input")}
              placeholder={t("lhanaBubble.placeholder")}
              maxLength={500}
              value={draft}
              onChange={(e) => {
                setReplay(null);
                setDraft(e.target.value);
              }}
            />
            {pending ? (
              <button type="button" aria-label={t("lhana.cancel")} onClick={cancel}>
                <X size={18} />
              </button>
            ) : (
              <button type="submit" aria-label={t("lhanaBubble.send")} disabled={!draft.trim()}>
                <ArrowUp size={18} />
              </button>
            )}
          </form>
        </Dialog.Content>
      </Dialog.Root>
      {trip && (
        <div
          role="status"
          className="lh-trip"
          data-arrived={arrived}
          style={
            {
              left: trip.startX,
              top: trip.startY,
              "--lh-dx": trip.dx + "px",
              "--lh-dy": trip.dy + "px",
              "--lh-duration": trip.duration + "ms",
            } as CSSProperties
          }
        >
          <Character
            mood={arrived ? "celebrating" : "running"}
            shot="full"
            paused={paused}
            direction={trip.dx < 0 ? -1 : 1}
            pace={trip.pace}
          />
          {arrived && <span className="lh-arrived">{t("lhanaBubble.arrived")}</span>}
        </div>
      )}
    </div>
  );
}
