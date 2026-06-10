"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, Segment, SourceStatus } from "@/lib/types";

const TWITCH_WS = "wss://irc-ws.chat.twitch.tv:443";

/** Parse IRCv3 tags into a map. */
function parseTags(raw: string): Record<string, string> {
  const tags: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    tags[part.slice(0, eq)] = part.slice(eq + 1);
  }
  return tags;
}

/**
 * Build text/emote segments from the message body and the IRC `emotes` tag
 * (format: "emoteId:start-end,start-end/emoteId:start-end").
 */
function buildSegments(text: string, emotesTag: string): Segment[] {
  if (!emotesTag) return [{ kind: "text", value: text }];
  const chars = Array.from(text);
  const ranges: { start: number; end: number; id: string }[] = [];
  for (const group of emotesTag.split("/")) {
    const [id, positions] = group.split(":");
    if (!id || !positions) continue;
    for (const pos of positions.split(",")) {
      const [s, e] = pos.split("-").map(Number);
      if (Number.isFinite(s) && Number.isFinite(e)) ranges.push({ start: s, end: e, id });
    }
  }
  ranges.sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) segments.push({ kind: "text", value: chars.slice(cursor, r.start).join("") });
    segments.push({
      kind: "emote",
      value: chars.slice(r.start, r.end + 1).join(""),
      url: `https://static-cdn.jtvnw.net/emoticons/v2/${r.id}/default/dark/1.0`,
    });
    cursor = r.end + 1;
  }
  if (cursor < chars.length) segments.push({ kind: "text", value: chars.slice(cursor).join("") });
  return segments.length ? segments : [{ kind: "text", value: text }];
}

export function useTwitchChat(
  channels: string,
  onMessage: (msg: ChatMessage) => void
) {
  const [status, setStatus] = useState<SourceStatus>({ state: "idle" });
  const onMessageRef = useRef(onMessage);
  useEffect(() => {
    onMessageRef.current = onMessage;
  });

  useEffect(() => {
    const chans = Array.from(
      new Set(
        channels
          .split(",")
          .map((c) => c.trim().toLowerCase().replace(/^[@#]/, ""))
          .filter(Boolean)
      )
    );
    if (!chans.length) {
      queueMicrotask(() => setStatus({ state: "idle" }));
      return;
    }

    let ws: WebSocket | null = null;
    let cancelled = false;
    let retryMs = 1000;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (cancelled) return;
      setStatus({ state: "connecting" });
      ws = new WebSocket(TWITCH_WS);

      ws.onopen = () => {
        retryMs = 1000;
        ws?.send("CAP REQ :twitch.tv/tags");
        ws?.send(`NICK justinfan${Math.floor(10000 + Math.random() * 80000)}`);
        ws?.send(`JOIN ${chans.map((c) => `#${c}`).join(",")}`);
        setStatus({ state: "connected", detail: chans.map((c) => `#${c}`).join(" ") });
      };

      ws.onmessage = (ev) => {
        const data = String(ev.data);
        for (const line of data.split("\r\n")) {
          if (!line) continue;
          if (line.startsWith("PING")) {
            ws?.send("PONG :tmi.twitch.tv");
            continue;
          }
          const m = line.match(/^@([^ ]+) :([^!]+)![^ ]+ PRIVMSG #([^ ]+) :(.*)$/);
          if (!m) continue;
          const tags = parseTags(m[1]);
          const text = m[4];
          const user = tags["display-name"] || m[2];
          onMessageRef.current({
            id: tags["id"] || `tw-${Date.now()}-${Math.random()}`,
            platform: "twitch",
            user,
            color: tags["color"] || undefined,
            segments: buildSegments(text, tags["emotes"] || ""),
            text,
            ts: Date.now(),
            channel: chans.length > 1 ? m[3] : undefined,
          });
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setStatus({ state: "connecting", detail: "reconnecting…" });
        retryTimer = setTimeout(connect, retryMs);
        retryMs = Math.min(retryMs * 2, 15000);
      };

      ws.onerror = () => {
        // onclose fires right after; reconnect is handled there
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      ws?.close();
    };
  }, [channels]);

  return status;
}
