const ITEMS = [
  "$10,000 VIBE CODE CHALLENGE",
  "UNIFIED CHAT AGGREGATOR",
  "TWITCH ✦ X ✦ KICK",
  "ONE REAL-TIME FEED",
  "MARKET BUBBLE",
  "LIVE THURSDAYS · 1PM PT",
  "SPECULATION · ATTENTION · CULTURE",
];

export function Ticker() {
  const run = ITEMS.map((t) => `${t}`).join("   ◆   ");
  return (
    <div className="relative overflow-hidden border-b border-[var(--border-cream)] bg-black/40 py-1.5">
      <div className="ticker-track font-mono text-[10px] font-medium tracking-[0.25em] text-cream-dim">
        <span className="px-4">{run}</span>
        <span className="px-4" aria-hidden>
          {run}
        </span>
      </div>
    </div>
  );
}
