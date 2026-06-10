"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage, Platform } from "@/lib/types";
import { useTwitchChat } from "@/hooks/useTwitchChat";
import { useKickChat } from "@/hooks/useKickChat";
import { useXFeed } from "@/hooks/useXFeed";
import { MessageRow } from "./MessageRow";
import { SourceCard } from "./SourceCard";
import { Ticker } from "./Ticker";

const MAX_MESSAGES = 400;

interface Channels {
  twitch: string;
  kick: string;
  x: string;
}

const PRESETS: { name: string; desc: string; channels: Channels }[] = [
  {
    name: "Market Bubble",
    desc: "the show's channels",
    channels: { twitch: "fazebanks", kick: "fazebanks", x: "MarketBubble" },
  },
  {
    name: "Always-live demo",
    desc: "guaranteed busy chats",
    channels: { twitch: "xqc", kick: "xqc", x: "MarketBubble" },
  },
];

const DEFAULT_CHANNELS: Channels = {
  twitch: "fazebanks",
  kick: "fazebanks",
  x: "MarketBubble",
};

function loadChannels(): Channels {
  if (typeof window === "undefined") return DEFAULT_CHANNELS;
  try {
    const raw = localStorage.getItem("bubblechat.channels");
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
  const [hasToken, setHasToken] = useState(false);
  const [stuck, setStuck] = useState(true);
  const [seenCount, setSeenCount] = useState(0);
  const [now, setNow] = useState(0);

  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // microtask defers the setState out of the synchronous effect body,
    // keeping hydration consistent without cascading renders
    queueMicrotask(() => {
      setChannels(loadChannels());
      setHydrated(true);
      setNow(Date.now());
    });
    fetch("/api/x?check=1")
      .then((r) => r.json())
      .then((b) => setHasToken(Boolean(b.hasToken)))
      .catch(() => setHasToken(false));
  }, []);

  useEffect(() => {
    if (hydrated)
      localStorage.setItem("bubblechat.channels", JSON.stringify(channels));
  }, [channels, hydrated]);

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
  }, []);

  const twitchStatus = useTwitchChat(hydrated ? channels.twitch : "", push);
  const kickStatus = useKickChat(hydrated ? channels.kick : "", push);
  const xStatus = useXFeed(channels.x, hydrated, hasToken, push);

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

  const unseen = stuck ? 0 : Math.max(0, visible.length - seenCount);
  const totalRate = rate("twitch") + rate("kick") + rate("x");

  return (
    <div className="flex h-screen flex-col">
      <Ticker />

      {/* masthead */}
      <header className="px-4 pb-3 pt-4 text-center sm:pt-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.45em] text-gold-dim">
          Market Bubble presents
        </p>
        <h1 className="gold-title mt-1 text-3xl font-bold sm:text-4xl">
          Bubble Chat
        </h1>
        <p className="mt-1.5 text-[12px] text-ink-dim">
          Twitch <span className="text-gold-dim">✦</span> X{" "}
          <span className="text-gold-dim">✦</span> Kick — every voice on the
          floor, one real-time feed
        </p>
        <div className="gold-rule mx-auto mt-3 max-w-3xl" />
      </header>

      {/* sources */}
      <section className="mx-auto w-full max-w-5xl px-4">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <SourceCard
            key={`tw-${channels.twitch}`}
            platform="twitch"
            prefix="twitch.tv/"
            value={channels.twitch}
            placeholder="channel"
            status={twitchStatus}
            rate={rate("twitch")}
            shown={shown.twitch}
            onApply={(v) => setChannels((c) => ({ ...c, twitch: v }))}
            onToggleShown={() => setShown((s) => ({ ...s, twitch: !s.twitch }))}
          />
          <SourceCard
            key={`k-${channels.kick}`}
            platform="kick"
            prefix="kick.com/"
            value={channels.kick}
            placeholder="channel"
            status={kickStatus}
            rate={rate("kick")}
            shown={shown.kick}
            onApply={(v) => setChannels((c) => ({ ...c, kick: v }))}
            onToggleShown={() => setShown((s) => ({ ...s, kick: !s.kick }))}
            hint={kickStatus.state === "error" ? "try another channel" : undefined}
          />
          <SourceCard
            key={`x-${channels.x}`}
            platform="x"
            prefix="search:"
            value={channels.x}
            placeholder="MarketBubble"
            status={xStatus}
            rate={rate("x")}
            shown={shown.x}
            onApply={(v) => setChannels((c) => ({ ...c, x: v }))}
            onToggleShown={() => setShown((s) => ({ ...s, x: !s.x }))}
            hint={!hasToken ? "set X_BEARER_TOKEN to go live" : undefined}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => setChannels(p.channels)}
                title={p.desc}
                className="rounded-md border border-[var(--border-gold)] bg-black/30 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider text-gold-bright/80 transition-colors hover:border-[var(--border-gold-strong)] hover:text-gold-bright"
              >
                {p.name}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10.5px] tabular-nums text-ink-dim">
            volume{" "}
            <span className="text-gold-bright">{totalRate}</span> msg/min ·{" "}
            <span className="text-gold-bright">{messages.length}</span> total
          </span>
        </div>
      </section>

      {/* feed */}
      <main className="relative mx-auto mt-3 w-full max-w-5xl flex-1 overflow-hidden px-4 pb-4">
        <div
          ref={feedRef}
          onScroll={onFeedScroll}
          className="feed-scroll flex h-full flex-col gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-gold)] bg-black/30 p-3"
        >
          {visible.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <p className="gold-title text-xl">Waiting for the floor to open…</p>
              <p className="max-w-sm text-[12px] text-ink-dim">
                Messages stream in live as they hit Twitch, X, and Kick. Pick a
                preset above or point any source at a busier channel.
              </p>
            </div>
          )}
          {visible.map((m) => (
            <MessageRow key={m.id} msg={m} />
          ))}
        </div>

        {!stuck && (
          <button
            onClick={() => {
              setStuck(true);
              setSeenCount(visible.length);
              const el = feedRef.current;
              if (el) el.scrollTop = el.scrollHeight;
            }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full border border-[var(--border-gold-strong)] bg-black/85 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-gold-bright shadow-[0_0_20px_rgba(212,175,55,0.25)] backdrop-blur transition-transform hover:scale-105"
          >
            ↓ {unseen > 0 ? `${unseen} new — ` : ""}back to live
          </button>
        )}
      </main>

      <footer className="border-t border-[var(--border-gold)] bg-black/40 py-1.5 text-center font-mono text-[9.5px] uppercase tracking-[0.3em] text-gold-dim/80">
        Built for the $10,000 Vibe Code Challenge · Market Bubble
      </footer>
    </div>
  );
}
