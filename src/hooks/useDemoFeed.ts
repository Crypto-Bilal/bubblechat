"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage, Platform } from "@/lib/types";
import { makeDemoMessage, nextDemoDelay } from "@/lib/demo";

/** Drives the demo display: simulated chat across all three platforms. */
export function useDemoFeed(
  enabled: boolean,
  onMessage: (msg: ChatMessage) => void
) {
  const onMessageRef = useRef(onMessage);
  useEffect(() => {
    onMessageRef.current = onMessage;
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const run = (platform: Platform, index: number) => {
      const tick = () => {
        if (cancelled) return;
        onMessageRef.current(makeDemoMessage(platform));
        timers[index] = setTimeout(tick, nextDemoDelay(platform));
      };
      timers[index] = setTimeout(tick, 300 + Math.random() * 1200);
    };

    run("twitch", 0);
    run("kick", 1);
    run("x", 2);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [enabled]);
}
