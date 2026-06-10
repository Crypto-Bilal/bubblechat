export type Platform = "twitch" | "kick" | "x";

export type Segment =
  | { kind: "text"; value: string }
  | { kind: "emote"; value: string; url: string };

export interface ChatMessage {
  id: string;
  platform: Platform;
  user: string;
  /** hex color for the username, platform-assigned when available */
  color?: string;
  segments: Segment[];
  /** plain-text fallback of the full message */
  text: string;
  ts: number;
  /** true when the message comes from the simulated X feed */
  simulated?: boolean;
  /** originating channel (e.g. "fazebanks") when a lane watches several */
  channel?: string;
}

export type ConnState = "idle" | "connecting" | "connected" | "error";

export interface SourceStatus {
  state: ConnState;
  detail?: string;
}

export const PLATFORM_META: Record<
  Platform,
  { label: string; color: string; glow: string }
> = {
  twitch: { label: "Twitch", color: "#9146FF", glow: "rgba(145,70,255,0.35)" },
  kick: { label: "Kick", color: "#53FC18", glow: "rgba(83,252,24,0.30)" },
  x: { label: "X", color: "#E7E9EA", glow: "rgba(231,233,234,0.25)" },
};
