"use client";

import type { ChatMessage } from "@/lib/types";
import { PLATFORM_META } from "@/lib/types";
import { PlatformIcon } from "./PlatformBadge";

function timeOf(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function QuestionRadar({
  questions,
  onDismiss,
  onClear,
}: {
  questions: ChatMessage[];
  onDismiss: (id: string) => void;
  onClear: () => void;
}) {
  return (
    <aside className="hidden w-72 shrink-0 flex-col overflow-hidden rounded-xl border border-[var(--border-cream)] bg-white/[0.035] lg:flex">
      <div className="flex items-center justify-between border-b border-[var(--border-cream)] px-3 py-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-lime">
          ⌖ Question Radar
        </span>
        {questions.length > 0 && (
          <button
            onClick={onClear}
            className="font-mono text-[9px] uppercase tracking-wider text-cream-dim transition-colors hover:text-cream"
          >
            clear
          </button>
        )}
      </div>
      <div className="feed-scroll flex flex-1 flex-col gap-1.5 overflow-y-auto p-2">
        {questions.length === 0 && (
          <p className="px-2 py-4 text-center text-[11px] leading-relaxed text-cream-dim/80">
            Questions from any of the three chats get caught here, so the hosts
            never miss one.
          </p>
        )}
        {[...questions].reverse().map((q) => {
          const meta = PLATFORM_META[q.platform];
          return (
            <div
              key={q.id}
              className="msg-row group relative rounded-lg px-2.5 py-2"
              style={{ background: `color-mix(in srgb, ${meta.color} 6%, transparent)` }}
            >
              <div className="mb-0.5 flex items-center gap-1.5">
                <span style={{ color: meta.color }}>
                  <PlatformIcon platform={q.platform} size={10} />
                </span>
                <span
                  className="truncate font-mono text-[10.5px] font-semibold"
                  style={{ color: q.color || "var(--cream-dim)" }}
                >
                  {q.platform === "x" ? `@${q.user}` : q.user}
                </span>
                <span className="ml-auto font-mono text-[8.5px] text-cream-dim/60">
                  {timeOf(q.ts)}
                </span>
                <button
                  onClick={() => onDismiss(q.id)}
                  title="Dismiss"
                  className="font-mono text-[10px] text-cream-dim/50 opacity-0 transition-opacity hover:text-cream group-hover:opacity-100"
                >
                  ✕
                </button>
              </div>
              <p className="text-[12px] leading-snug text-cream/90">{q.text}</p>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
