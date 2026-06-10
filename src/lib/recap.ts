import type { ChatMessage } from "./types";
import { computeIndex, indexLabel } from "./sentiment";
import { isQuestion } from "./questions";

/**
 * Keyless "What did I miss?" recap. Extractive summary of the trailing
 * window — used when no ANTHROPIC_API_KEY is configured (the /api/recap
 * route upgrades this to a Claude-written recap when a key exists).
 */

const STOPWORDS = new Set(
  "the and for that this with you your just like what when where they them have has are was were will from about there here been being going gonna wanna only also very really then than over under into onto out not but can could should would dont doesnt didnt isnt arent its his her she him who how why all any some more most much many lol lmao lmaooo omg fr ngl tbh imo rn btw one two get got make made said says said".split(" ")
);

export function heuristicRecap(messages: ChatMessage[], now: number): string {
  const cutoff = now - 10 * 60_000;
  const window = messages.filter((m) => m.ts > cutoff);
  if (window.length === 0) return "Nothing yet — the floor has been quiet for the last 10 minutes.";

  const byPlatform = { twitch: 0, kick: 0, x: 0 };
  const words = new Map<string, number>();
  const cashtags = new Map<string, number>();
  const chatters = new Map<string, number>();
  const questions: ChatMessage[] = [];

  for (const m of window) {
    byPlatform[m.platform]++;
    chatters.set(m.user, (chatters.get(m.user) ?? 0) + 1);
    if (isQuestion(m)) questions.push(m);
    for (const raw of m.text.toLowerCase().split(/[^a-z0-9$#]+/)) {
      if (raw.startsWith("$") && raw.length >= 3 && raw.length <= 9) {
        cashtags.set(raw.toUpperCase(), (cashtags.get(raw.toUpperCase()) ?? 0) + 1);
      } else if (raw.length >= 4 && !STOPWORDS.has(raw)) {
        words.set(raw, (words.get(raw) ?? 0) + 1);
      }
    }
  }

  const top = (m: Map<string, number>, n: number) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

  const minutes = Math.min(10, Math.max(1, Math.round((now - window[0].ts) / 60_000)));
  const idx = computeIndex(messages, now);
  const topWords = top(words, 5).map(([w]) => w);
  const topTags = top(cashtags, 3).map(([t, c]) => `${t} (×${c})`);
  const [topChatter] = top(chatters, 1);

  const lines = [
    `Last ${minutes} min — ${window.length} messages (Twitch ${byPlatform.twitch} · Kick ${byPlatform.kick} · X ${byPlatform.x}). Mood: ${idx} / 100, ${indexLabel(idx)}.`,
  ];
  if (topWords.length) lines.push(`Hot topics: ${topWords.join(", ")}.`);
  if (topTags.length) lines.push(`Tickers in play: ${topTags.join(", ")}.`);
  if (topChatter) lines.push(`Loudest voice: ${topChatter[0]} (${topChatter[1]} messages).`);
  if (questions.length) {
    lines.push(`${questions.length} question${questions.length > 1 ? "s" : ""} for the hosts, e.g. “${questions[questions.length - 1].text.slice(0, 90)}”.`);
  }
  return lines.join("\n");
}

/** Compact transcript for the AI recap route. */
export function buildTranscript(messages: ChatMessage[], now: number): string {
  const cutoff = now - 10 * 60_000;
  return messages
    .filter((m) => m.ts > cutoff)
    .slice(-250)
    .map((m) => `${m.platform.toUpperCase()} | ${m.user}: ${m.text.slice(0, 200)}`)
    .join("\n")
    .slice(-12_000);
}
