"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage, Platform } from "@/lib/types";
import { useTwitchChat } from "@/hooks/useTwitchChat";
import { useKickChat } from "@/hooks/useKickChat";
import { useXFeed } from "@/hooks/useXFeed";
import { useDemoFeed } from "@/hooks/useDemoFeed";
import { MessageRow } from "./MessageRow";
import { SourceCard } from "./SourceCard";
import { Ticker } from "./Ticker";
import { BubbleIndex } from "./BubbleIndex";
import { QuestionRadar } from "./QuestionRadar";
import { RecapCard } from "./RecapCard";
import { computeIndex } from "@/lib/sentiment";
import { isQuestion, questionKey } from "@/lib/questions";
import { heuristicRecap, buildTranscript } from "@/lib/recap";

const MAX_MESSAGES = 400;

interface Channels {
  twitch: string;
  kick: string;
  x: string;
}

// Every channel the crew streams on, watched simultaneously —
// each lane accepts a comma-separated list.
const DEFAULT_CHANNELS: Channels = {
  twitch: "fazebanks, blknoiz06",
  kick: "fazebanks, blknoiz06",
  x: "MarketBubble",
};

type Mode = "demo" | "live";

const STORE_KEY = "bubblechat.channels.v3";
const MODE_KEY = "bubblechat.mode";

function loadChannels(): Channels {
  if (typeof window === "undefined") return DEFAULT_CHANNELS;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { ...DEFAULT_CHANNELS, ...JSON.parse(raw) };
  } catch {
    // fall through to defaults
  }
  return DEFAULT_CHANNELS;
}

export default function App() {
  const [channels, setChannels] = useState<Channels>(DEFAULT_CHANNELS);
  const [hydrated, setHydrated] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [shown, setShown] = useState<Record<Platform, boolean>>({
    twitch: true,
    kick: true,
    x: true,
  });
  const [mode, setMode] = useState<Mode>("demo");
  const [hasToken, setHasToken] = useState(false);
  const [stuck, setStuck] = useState(true);
  const [seenCount, setSeenCount] = useState(0);
  const [now, setNow] = useState(0);
  const [bubbleIdx, setBubbleIdx] = useState(50);
  const [questions, setQuestions] = useState<ChatMessage[]>([]);
  const [recap, setRecap] = useState({ open: false, loading: false, text: "", ai: false });
  const seenQuestions = useRef(new Set<string>());

  const feedRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  });

  // smooth the Bubble Index with an EMA so the needle glides
  useEffect(() => {
    const t = setInterval(() => {
      setBubbleIdx((prev) => {
        const raw = computeIndex(messagesRef.current, Date.now());
        return prev + 0.35 * (raw - prev);
      });
    }, 1500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    // microtask defers the setState out of the synchronous effect body,
    // keeping hydration consistent without cascading renders
    queueMicrotask(() => {
      setChannels(loadChannels());
      const m = localStorage.getItem(MODE_KEY);
      if (m === "live" || m === "demo") setMode(m);
      setHydrated(true);
      setNow(Date.now());
    });
    fetch("/api/x?check=1")
      .then((r) => r.json())
      .then((b) => setHasToken(Boolean(b.hasToken)))
      .catch(() => setHasToken(false));
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORE_KEY, JSON.stringify(channels));
  }, [channels, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(MODE_KEY, mode);
  }, [mode, hydrated]);

  // periodic clock update so the msgs/min counters stay fresh
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 3000);
    return () => clearInterval(t);
  }, []);

  const push = useCallback((msg: ChatMessage) => {
    setMessages((prev) => {
      const next = prev.length >= MAX_MESSAGES ? prev.slice(-MAX_MESSAGES + 1) : prev.slice();
      next.push(msg);
      return next;
    });
    if (isQuestion(msg)) {
      const key = questionKey(msg);
      if (!seenQuestions.current.has(key)) {
        seenQuestions.current.add(key);
        setQuestions((prev) => [...prev.slice(-29), msg]);
      }
    }
  }, []);

  const live = hydrated && mode === "live";
  const realTwitch = useTwitchChat(live ? channels.twitch : "", push);
  const realKick = useKickChat(live ? channels.kick : "", push);
  const realX = useXFeed(channels.x, live, hasToken, push);
  useDemoFeed(hydrated && mode === "demo", push);

  const SIMULATED = { state: "connected" as const, detail: "simulated" };
  const twitchStatus = mode === "demo" ? SIMULATED : realTwitch;
  const kickStatus = mode === "demo" ? SIMULATED : realKick;
  const xStatus = mode === "demo" ? SIMULATED : realX;

  const visible = useMemo(
    () => messages.filter((m) => shown[m.platform]),
    [messages, shown]
  );

  // pin to bottom unless the user scrolled up
  useEffect(() => {
    const el = feedRef.current;
    if (el && stuck) el.scrollTop = el.scrollHeight;
  }, [visible, stuck]);

  const onFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (atBottom) setSeenCount(visible.length);
    setStuck(atBottom);
  };

  const rate = (platform: Platform) => {
    if (!now) return 0;
    const cutoff = now - 60_000;
    return messages.filter((m) => m.platform === platform && m.ts > cutoff).length;
  };

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    setMessages([]);
    setQuestions([]);
    seenQuestions.current.clear();
    setSeenCount(0);
    setStuck(true);
  };

  const runRecap = async () => {
    setRecap({ open: true, loading: true, text: "", ai: false });
    const msgs = messagesRef.current;
    const transcript = buildTranscript(msgs, Date.now());
    try {
      const res = await fetch("/api/recap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      if (res.ok) {
        const body = await res.json();
        setRecap({ open: true, loading: false, text: body.summary, ai: true });
        return;
      }
    } catch {
      // fall through to heuristic
    }
    setRecap({
      open: true,
      loading: false,
      text: heuristicRecap(msgs, Date.now()),
      ai: false,
    });
  };

  const unseen = stuck ? 0 : Math.max(0, visible.length - seenCount);
  const totalRate = rate("twitch") + rate("kick") + rate("x");

  // an open chat with no traffic usually just means the streamer is offline
  const quietHint = (platform: Platform, state: string) =>
    state === "connected" && rate(platform) === 0
      ? "quiet — flows when they're live"
      : undefined;

  return (
    <div className="relative z-10 flex h-screen flex-col">
      <Ticker />

      {/* masthead — the business card */}
      <header className="flex justify-center px-4 pb-4 pt-5">
        <div className="biz-card relative flex w-full max-w-2xl flex-col items-center gap-3 px-8 py-4 sm:flex-row sm:justify-between sm:gap-8">
          <span className="card-script absolute right-4 top-2 hidden text-[17px] leading-none sm:block">
            live every Thursday
          </span>
          <div className="text-center sm:text-left">
            <p className="card-sub font-mono text-[8.5px] uppercase">
              Make Money · Command Attention · Leverage AI
            </p>
            <h1 className="card-logo mt-1 text-[34px] leading-none">
              Bubble&nbsp;Chat
            </h1>
            <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.22em] text-[#6e6e69]">
              Twitch · X · Kick — one real-time feed
            </p>
          </div>
          <div className="hidden h-20 w-px bg-[#1414121f] sm:block" />
          <BubbleIndex value={bubbleIdx} />
        </div>
      </header>

      {/* sources */}
      <section className="mx-auto w-full max-w-6xl px-4">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <SourceCard
            key={`tw-${channels.twitch}`}
            platform="twitch"
            disabled={mode === "demo"}
            prefix="twitch.tv/"
            value={channels.twitch}
            placeholder="channel, channel…"
            status={twitchStatus}
            rate={rate("twitch")}
            shown={shown.twitch}
            onApply={(v) => setChannels((c) => ({ ...c, twitch: v }))}
            onToggleShown={() => setShown((s) => ({ ...s, twitch: !s.twitch }))}
            hint={quietHint("twitch", twitchStatus.state)}
          />
          <SourceCard
            key={`k-${channels.kick}`}
            platform="kick"
            disabled={mode === "demo"}
            prefix="kick.com/"
            value={channels.kick}
            placeholder="channel, channel…"
            status={kickStatus}
            rate={rate("kick")}
            shown={shown.kick}
            onApply={(v) => setChannels((c) => ({ ...c, kick: v }))}
            onToggleShown={() => setShown((s) => ({ ...s, kick: !s.kick }))}
            hint={
              kickStatus.state === "error"
                ? "try another channel"
                : quietHint("kick", kickStatus.state)
            }
          />
          <SourceCard
            key={`x-${channels.x}`}
            platform="x"
            disabled={mode === "demo"}
            prefix="search:"
            value={channels.x}
            placeholder="MarketBubble"
            status={xStatus}
            rate={rate("x")}
            shown={shown.x}
            onApply={(v) => setChannels((c) => ({ ...c, x: v }))}
            onToggleShown={() => setShown((s) => ({ ...s, x: !s.x }))}
            hint={
              mode === "live" && !hasToken
                ? "set X_BEARER_TOKEN for real posts"
                : undefined
            }
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex overflow-hidden rounded-md border border-[var(--border-cream)]">
              {(["demo", "live"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => switchMode(m)}
                  className={`px-3 py-1 font-mono text-[10.5px] uppercase tracking-wider transition-colors ${
                    mode === m
                      ? "bg-[var(--lime)] font-bold text-black"
                      : "bg-white/[0.05] text-cream/65 hover:text-cream"
                  }`}
                >
                  {m === "demo" ? "Demo display" : "Live chats"}
                </button>
              ))}
            </div>
            <span className="font-mono text-[9.5px] uppercase tracking-wider text-cream-dim/80">
              {mode === "demo"
                ? "simulated messages, all platforms"
                : "real-time connections"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={runRecap}
              className="rounded-md border border-[var(--border-cream-strong)] bg-white/[0.05] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider text-lime transition-colors hover:bg-[var(--lime)] hover:text-black"
            >
              ✦ What did I miss?
            </button>
            <span className="font-mono text-[10.5px] tabular-nums text-cream-dim">
              volume <span className="text-lime">{totalRate}</span> msg/min ·{" "}
              <span className="text-lime">{messages.length}</span> total
            </span>
          </div>
        </div>
      </section>

      {/* feed */}
      <main className="relative mx-auto mt-3 flex w-full max-w-6xl flex-1 gap-3 overflow-hidden px-4 pb-4">
        <div
          ref={feedRef}
          onScroll={onFeedScroll}
          className="feed-scroll flex h-full min-w-0 flex-1 flex-col gap-0.5 overflow-y-auto rounded-xl border border-[var(--border-cream)] bg-white/[0.035] p-2.5"
        >
          {visible.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <p className="font-serif text-2xl text-cream">
                Waiting for the floor to open…
              </p>
              <p className="max-w-md text-[12.5px] leading-relaxed text-cream-dim">
                You&apos;re connected — messages appear the moment anyone chats.
                Quiet Twitch/Kick lanes usually mean the streamer is offline
                (the show is live Thursdays 1PM PT). Hit{" "}
                <span className="text-lime">Live demo</span> above to watch the
                feed run on busy channels right now.
              </p>
            </div>
          )}
          {visible.map((m) => (
            <MessageRow key={m.id} msg={m} />
          ))}
        </div>

        <QuestionRadar
          questions={questions}
          onDismiss={(id) => setQuestions((prev) => prev.filter((q) => q.id !== id))}
          onClear={() => setQuestions([])}
        />

        <RecapCard
          open={recap.open}
          loading={recap.loading}
          text={recap.text}
          ai={recap.ai}
          onClose={() => setRecap((r) => ({ ...r, open: false }))}
        />

        {!stuck && (
          <button
            onClick={() => {
              setStuck(true);
              setSeenCount(visible.length);
              const el = feedRef.current;
              if (el) el.scrollTop = el.scrollHeight;
            }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full border border-[var(--border-cream-strong)] bg-black/85 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-lime shadow-[0_0_20px_rgba(232,255,156,0.18)] backdrop-blur transition-transform hover:scale-105"
          >
            ↓ {unseen > 0 ? `${unseen} new — ` : ""}back to live
          </button>
        )}
      </main>

      <footer className="border-t border-[var(--border-cream)] bg-black/25 py-1.5 text-center font-mono text-[9.5px] uppercase tracking-[0.3em] text-cream-dim/85">
        Live · Thursdays · 1PM PT — built for the $10,000 Vibe Code Challenge
      </footer>
    </div>
  );
}
