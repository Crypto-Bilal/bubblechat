import type { ChatMessage } from "./types";

/**
 * Question Radar — detects questions flying by in chat so the hosts
 * never miss one. Pure heuristics, no API needed.
 */

export function isQuestion(msg: ChatMessage): boolean {
  const t = msg.text.trim();
  if (!t.includes("?")) return false;
  if (t.length < 10 || t.length > 280) return false;
  // require real words, not "???" spam or emote walls
  const letters = t.replace(/[^a-zA-Z]/g, "");
  if (letters.length < 8) return false;
  return true;
}

/** Normalized key for deduping near-identical questions. */
export function questionKey(msg: ChatMessage): string {
  return msg.text.trim().toLowerCase().replace(/[^a-z0-9$ ]/g, "").slice(0, 80);
}
