import type { ChatMessage } from "./types";

/**
 * The Bubble Index — live crowd sentiment scored from chat vocabulary.
 * 0 = popped, 50 = flat, 100 = full bubble.
 */

const BULLISH = [
  "pump", "moon", "mooning", "send it", "sending", "cook", "cooking", "cooks",
  "bull", "bullish", "up only", "print", "printed", "printing", "lfg", "rip",
  "ripping", "ath", "green", "buy", "long", "based", "alpha", "gmi", "wagmi",
  "w in chat", "huge w", "big w", "pamp", "higher", "breakout", "giga",
  "🔥", "📈", "🚀", "💚", "🟢",
];

const BEARISH = [
  "rug", "rugged", "dump", "dumping", "bear", "bearish", "ngmi", "rekt",
  "fade", "fading", "short", "sell", "selling", "red", "crash", "crashing",
  "cooked", "down bad", "bag holder", "bagholder", "exit", "top signal",
  "l in chat", "big l", "huge l", "pop", "popped", "drawdown", "lower",
  "📉", "💀", "🩸", "🔴",
];

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// word-ish boundaries for ascii terms; emoji match anywhere
const BULL_RE = new RegExp(
  BULLISH.map((t) => (/^[\x20-\x7e]+$/.test(t) ? `\\b${escapeRe(t)}\\b` : escapeRe(t))).join("|"),
  "gi"
);
const BEAR_RE = new RegExp(
  BEARISH.map((t) => (/^[\x20-\x7e]+$/.test(t) ? `\\b${escapeRe(t)}\\b` : escapeRe(t))).join("|"),
  "gi"
);

/** Net sentiment of one message, clamped to [-2, 2]. */
export function scoreMessage(text: string): number {
  const bulls = text.match(BULL_RE)?.length ?? 0;
  const bears = text.match(BEAR_RE)?.length ?? 0;
  return Math.max(-2, Math.min(2, bulls - bears));
}

/** Raw index over a trailing window. Drifts to 50 when chat is quiet. */
export function computeIndex(
  messages: ChatMessage[],
  now: number,
  windowMs = 120_000
): number {
  const cutoff = now - windowMs;
  let bull = 0;
  let bear = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.ts < cutoff) break;
    const s = scoreMessage(m.text);
    if (s > 0) bull += s;
    else if (s < 0) bear -= s;
  }
  const total = bull + bear;
  if (total === 0) return 50;
  return Math.round(50 + 50 * ((bull - bear) / total) * Math.min(1, total / 8));
}

export function indexLabel(value: number): string {
  if (value < 25) return "POPPING";
  if (value < 45) return "DEFLATING";
  if (value <= 55) return "FLAT";
  if (value <= 75) return "INFLATING";
  return "FULL BUBBLE";
}
