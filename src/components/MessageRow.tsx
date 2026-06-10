import { memo } from "react";
import type { ChatMessage } from "@/lib/types";
import { PlatformBadge } from "./PlatformBadge";

function timeOf(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export const MessageRow = memo(function MessageRow({
  msg,
}: {
  msg: ChatMessage;
}) {
  return (
    <div className="msg-row flex items-start gap-3 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2 hover:bg-white/[0.04]">
      <div className="w-[88px] shrink-0 pt-px">
        <PlatformBadge platform={msg.platform} sim={msg.simulated} />
      </div>
      <div className="min-w-0 flex-1 text-[13.5px] leading-relaxed">
        <span
          className="mr-2 font-mono font-semibold"
          style={{ color: msg.color || "var(--cream-dim)" }}
        >
          {msg.platform === "x" ? `@${msg.user}` : msg.user}
        </span>
        <span className="break-words text-cream/90">
          {msg.segments.map((seg, i) =>
            seg.kind === "emote" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={seg.url}
                alt={seg.value}
                title={seg.value}
                className="mx-0.5 inline-block h-6 w-auto align-middle"
              />
            ) : (
              <span key={i}>{seg.value}</span>
            )
          )}
        </span>
      </div>
      <span className="shrink-0 pt-0.5 font-mono text-[10px] tabular-nums text-cream-dim/60">
        {timeOf(msg.ts)}
      </span>
    </div>
  );
});
