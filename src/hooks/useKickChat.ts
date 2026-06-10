"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, Segment, SourceStatus } from "@/lib/types";

// Kick chat rides on Pusher; this app key is public (it ships in Kick's own frontend).
const KICK_PUSHER =
  "wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=8.4.0&flash=false";

/** Kick encodes emotes inline as [emote:12345:name]. */
function buildSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const re = /\[emote:(\d+):([^\]]*)\]/g;
  let cursor = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    if (m.index > cursor) segments.push({ kind: "text", value: content.slice(cursor, m.index) });
    segments.push({
      kind: "emote",
      value: m[2] || "emote",
      url: `https://files.kick.com/emotes/${m[1]}/fullsize`,
    });
    cursor = m.index + m[0].length;
  }
  if (cursor < content.length) segments.push({ kind: "text", value: content.slice(cursor) });
  return segments.length ? segments : [{ kind: "text", value: content }];
}

export function useKickChat(
  channels: string,
  onMessage: (msg: ChatMessage) => void
) {
  const [status, setStatus] = useState<SourceStatus>({ state: "idle" });
  const onMessageRef = useRef(onMessage);
  useEffect(() => {
    onMessageRef.current = onMessage;
  });

  useEffect(() => {
    const slugs = Array.from(
      new Set(
        channels
          .split(",")
          .map((c) => c.trim().toLowerCase().replace(/^[@#]/, ""))
          .filter(Boolean)
      )
    );
    if (!slugs.length) {
      queueMicrotask(() => setStatus({ state: "idle" }));
      return;
    }

    let ws: WebSocket | null = null;
    let cancelled = false;
    let retryMs = 1000;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const connect = async () => {
      if (cancelled) return;
      setStatus({ state: "connecting" });

      // Resolve each slug to a chatroom id through our server proxy
      // (Kick's API blocks cross-origin browser requests).
      const roomToSlug = new Map<number, string>();
      const failed: string[] = [];
      await Promise.all(
        slugs.map(async (slug) => {
          try {
            const res = await fetch(`/api/kick?slug=${encodeURIComponent(slug)}`);
            const body = await res.json();
            if (res.ok && body.chatroomId) roomToSlug.set(body.chatroomId, slug);
            else failed.push(slug);
          } catch {
            failed.push(slug);
          }
        })
      );
      if (cancelled) return;
      if (!roomToSlug.size) {
        setStatus({ state: "error", detail: "channel not found" });
        return;
      }

      ws = new WebSocket(KICK_PUSHER);

      ws.onopen = () => {
        retryMs = 1000;
        for (const roomId of roomToSlug.keys()) {
          ws?.send(
            JSON.stringify({
              event: "pusher:subscribe",
              data: { auth: "", channel: `chatrooms.${roomId}.v2` },
            })
          );
        }
        const joined = [...roomToSlug.values()].join(" ");
        setStatus({
          state: "connected",
          detail: failed.length ? `${joined} (${failed.join(", ")} not found)` : joined,
        });
        pingTimer = setInterval(() => {
          ws?.send(JSON.stringify({ event: "pusher:ping", data: {} }));
        }, 60000);
      };

      ws.onmessage = (ev) => {
        let frame: { event?: string; data?: string; channel?: string };
        try {
          frame = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (frame.event !== "App\\Events\\ChatMessageEvent" || !frame.data) return;
        try {
          const payload = JSON.parse(frame.data);
          const content: string = payload.content ?? "";
          onMessageRef.current({
            id: payload.id || `kick-${Date.now()}-${Math.random()}`,
            platform: "kick",
            user: payload.sender?.username ?? "unknown",
            color: payload.sender?.identity?.color || undefined,
            segments: buildSegments(content),
            text: content.replace(/\[emote:\d+:([^\]]*)\]/g, "$1"),
            ts: Date.now(),
            channel:
              roomToSlug.size > 1
                ? roomToSlug.get(Number(frame.channel?.match(/\d+/)?.[0]))
                : undefined,
          });
        } catch {
          // malformed frame — skip
        }
      };

      ws.onclose = () => {
        if (pingTimer) clearInterval(pingTimer);
        if (cancelled) return;
        setStatus({ state: "connecting", detail: "reconnecting…" });
        retryTimer = setTimeout(connect, retryMs);
        retryMs = Math.min(retryMs * 2, 15000);
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (pingTimer) clearInterval(pingTimer);
      ws?.close();
    };
  }, [channels]);

  return status;
}
