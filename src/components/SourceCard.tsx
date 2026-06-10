"use client";

import { useState } from "react";
import type { Platform, SourceStatus } from "@/lib/types";
import { PLATFORM_META } from "@/lib/types";
import { PlatformIcon } from "./PlatformBadge";

const STATE_COLOR: Record<SourceStatus["state"], string> = {
  idle: "#6e6e69",
  connecting: "#b8b8b3",
  connected: "#e8ff9c",
  error: "#ff5c5c",
};

export function SourceCard({
  platform,
  disabled,
  prefix,
  value,
  placeholder,
  status,
  rate,
  shown,
  onApply,
  onToggleShown,
  hint,
}: {
  platform: Platform;
  disabled?: boolean;
  prefix: string;
  value: string;
  placeholder: string;
  status: SourceStatus;
  rate: number;
  shown: boolean;
  onApply: (v: string) => void;
  onToggleShown: () => void;
  hint?: string;
}) {
  const meta = PLATFORM_META[platform];
  // parent remounts this card (via key) when the applied value changes
  const [draft, setDraft] = useState(value);

  const stateLabel =
    status.state === "connected"
      ? status.detail || "live"
      : status.state === "connecting"
        ? status.detail || "connecting…"
        : status.state === "error"
          ? status.detail || "error"
          : "off";

  return (
    <div
      className={`flex-1 rounded-xl border bg-[rgba(0,0,0,0.35)] p-3 transition-opacity ${shown ? "" : "opacity-45"}`}
      style={{ borderColor: "var(--border-cream)" }}
    >
      <div className="mb-2 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em]"
          style={{ color: meta.color }}
        >
          <PlatformIcon platform={platform} size={13} />
          {meta.label}
        </span>
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] tabular-nums text-cream-dim">
            {rate}/min
          </span>
          <button
            onClick={onToggleShown}
            title={shown ? "Hide from feed" : "Show in feed"}
            className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cream-dim transition-colors hover:border-[var(--border-cream-strong)] hover:text-lime"
          >
            {shown ? "on" : "off"}
          </button>
        </div>
      </div>

      <div className={`flex items-center gap-2 ${disabled ? "hidden" : ""}`}>
        <span className="shrink-0 font-mono text-[12px] text-cream-dim/70">
          {prefix}
        </span>
        <input
          className="field w-full min-w-0 rounded-md px-2 py-1 font-mono text-[12.5px] disabled:opacity-50"
          disabled={disabled}
          title={disabled ? "Switch to Live chats to pick channels" : undefined}
          value={draft}
          placeholder={placeholder}
          spellCheck={false}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => draft.trim() !== value && onApply(draft.trim())}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${status.state === "connected" ? "dot-live" : ""}`}
          style={
            {
              background: STATE_COLOR[status.state],
              "--pulse-color": `${STATE_COLOR[status.state]}80`,
            } as React.CSSProperties
          }
        />
        <span className="truncate font-mono text-[10px] text-cream-dim">
          {stateLabel}
          {hint ? ` — ${hint}` : ""}
        </span>
      </div>
    </div>
  );
}
