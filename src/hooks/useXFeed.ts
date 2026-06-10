"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, SourceStatus } from "@/lib/types";
import { makeDemoMessage, nextDemoDelay } from "@/lib/demo";

/**
 * X lane. Two modes:
 *  - live: polls /api/x (X recent-search API) when a bearer token is configured
 *  - demo: locally generated, clearly-labeled simulated posts
 */
export function useXFeed(
  query: string,
  enabled: boolean,
  hasToken: boolean,
  onMessage: (msg: ChatMessage) => void
) {
  const [status, setStatus] = useState<SourceStatus>({ state: "idle" });
  const onMessageRef = useRef(onMessage);
  useEffect(() => {
    onMessageRef.current = onMessage;
  });

  useEffect(() => {
    if (!enabled) {
      queueMicrotask(() => setStatus({ state: "idle" }));
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (!hasToken) {
      queueMicrotask(() => setStatus({ state: "connected", detail: "demo mode" }));
      const tick = () => {
        if (cancelled) return;
        onMessageRef.current(makeDemoMessage("x"));
        timer = setTimeout(tick, nextDemoDelay("x"));
      };
      timer = setTimeout(tick, 800);
      return () => {
        cancelled = true;
        if (timer) clearTimeout(timer);
      };
    }

    // Live mode — poll the recent-search proxy.
    queueMicrotask(() => setStatus({ state: "connecting" }));
    let sinceId: string | undefined;

    const poll = async () => {
      if (cancelled) return;
      try {
        const params = new URLSearchParams({ q: query });
        if (sinceId) params.set("since_id", sinceId);
        const res = await fetch(`/api/x?${params}`);
        const body = await res.json();
        if (!res.ok) {
          setStatus({ state: "error", detail: body.error || `HTTP ${res.status}` });
        } else {
          setStatus({ state: "connected", detail: "live via X API" });
          for (const t of body.tweets ?? []) {
            onMessageRef.current({
              id: `x-${t.id}`,
              platform: "x",
              user: t.username,
              color: "#E7E9EA",
              segments: [{ kind: "text", value: t.text }],
              text: t.text,
              ts: Date.now(),
            });
            sinceId = t.id;
          }
        }
      } catch {
        setStatus({ state: "error", detail: "network error" });
      }
      timer = setTimeout(poll, 12000);
    };

    poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [query, enabled, hasToken]);

  return status;
}
