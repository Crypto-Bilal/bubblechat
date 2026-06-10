"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage, Platform } from "@/lib/types";
import { useTwitchChat } from "@/hooks/useTwitchChat";
import { useKickChat } from "@/hooks/useKickChat";
import { useXFeed } from "@/hooks/useXFeed";
import { MessageRow } from "./MessageRow";
import { SourceCard } from "./SourceCard";
import { Ticker } from "./Ticker";
import { BubbleIndex } from "./BubbleIndex";
import { computeIndex } from "@/lib/sentiment";

const MAX_MESSAGES = 400;

interface Channels {
  twitch: string;
  kick: string;
  x: string;
}

const PRESETS: { name: string; desc: string; channels: Channels }[] = [
  {
    name: "Market Bubble",
    desc: "the show — twitch.tv/fazebanks · kick.com/fazebanks · @MarketBubble",
    channels: { twitch: "fazebanks", kick: "fazebanks", x: "MarketBubble" },
  },
  {
    name: "Banks",
    desc: "FaZe Banks — fazebanks on Twitch & Kick · @Banks on X",
    channels: { twitch: "fazebanks", kick: "fazebanks", x: "Banks" },
  },
  {
    name: "Ansem",
    desc: "Ansem — blknoiz06 on Twitch & Kick · @blknoiz06 on X",
    channels: { twitch: "blknoiz06", kick: "blknoiz06", x: "blknoiz06" },
  },
  {
    name: "Live demo",
    desc: "guaranteed busy chats for a quick demo",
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
  const [bubbleIdx, setBubbleIdx] = useState(50);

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
            hint={quietHint("twitch", twitchStatus.state)}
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
            hint={
              kickStatus.state === "error"
                ? "try another channel"
                : quietHint("kick", kickStatus.state)
            }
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
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => setChannels(p.channels)}
                title={p.desc}
                className="rounded-md border border-[var(--border-cream)] bg-black/30 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider text-cream/75 transition-colors hover:border-[var(--border-cream-strong)] hover:text-lime"
              >
                {p.name}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10.5px] tabular-nums text-cream-dim">
            volume <span className="text-lime">{totalRate}</span> msg/min ·{" "}
            <span className="text-lime">{messages.length}</span> total
          </span>
        </div>
      </section>

      {/* feed */}
      <main className="relative mx-auto mt-3 w-full max-w-5xl flex-1 overflow-hidden px-4 pb-4">
        <div
          ref={feedRef}
          onScroll={onFeedScroll}
          className="feed-scroll flex h-full flex-col gap-0.5 overflow-y-auto rounded-xl border border-[var(--border-cream)] bg-black/45 p-2.5"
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

      <footer className="border-t border-[var(--border-cream)] bg-black/45 py-1.5 text-center font-mono text-[9.5px] uppercase tracking-[0.3em] text-cream-dim/85">
        Live · Thursdays · 1PM PT — built for the $10,000 Vibe Code Challenge
      </footer>
    </div>
  );
}
