import { memo } from "react";
import type { ChatMessage, Platform, Segment } from "@/lib/types";
import { PLATFORM_META } from "@/lib/types";
import { PlatformIcon } from "./PlatformBadge";

function timeOf(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** Stable hue from a username so avatars stay consistent without network. */
function hueOf(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

const PROFILE_URL: Record<Platform, (user: string) => string> = {
  twitch: (u) => `https://twitch.tv/${u.toLowerCase()}`,
  kick: (u) => `https://kick.com/${u.toLowerCase()}`,
  x: (u) => `https://x.com/${u}`,
};

const TOKEN_RE = /(\$[A-Za-z]{2,8}\b|@[A-Za-z0-9_]{2,30}\b|https?:\/\/\S+)/g;

/** Highlight cashtags, mentions, and links inside a text run. */
function RichText({ value, accent }: { value: string; accent: string }) {
  const parts = value.split(TOKEN_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (/^\$[A-Za-z]{2,8}$/.test(part)) {
          return (
            <span key={i} className="font-mono font-semibold text-[var(--mkt-green)]">
              {part.toUpperCase()}
            </span>
          );
        }
        if (/^@[A-Za-z0-9_]{2,30}$/.test(part)) {
          return (
            <span key={i} className="font-medium" style={{ color: accent }}>
              {part}
            </span>
          );
        }
        if (/^https?:\/\//.test(part)) {
          return (
            <span key={i} className="break-all text-cream-dim underline decoration-cream-dim/40 underline-offset-2">
              {part.length > 42 ? `${part.slice(0, 40)}…` : part}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function isEmoteOnly(segments: Segment[]): boolean {
  return segments.every(
    (s) => s.kind === "emote" || (s.kind === "text" && !s.value.trim())
  );
}

export const MessageRow = memo(function MessageRow({
  msg,
}: {
  msg: ChatMessage;
}) {
  const meta = PLATFORM_META[msg.platform];
  const hue = hueOf(msg.user);
  const bigEmotes = isEmoteOnly(msg.segments);
  const name = msg.platform === "x" ? `@${msg.user}` : msg.user;

  return (
    <div
      className="msg-row group relative flex items-start gap-2.5 rounded-lg py-1.5 pl-3.5 pr-2.5 transition-colors hover:bg-white/[0.04]"
      style={{
        background: `linear-gradient(90deg, color-mix(in srgb, ${meta.color} 5%, transparent), transparent 36%)`,
      }}
    >
      {/* platform edge */}
      <span
        className="absolute bottom-1.5 left-0 top-1.5 w-[3px] rounded-full"
        style={{ background: meta.color, opacity: 0.65 }}
      />

      {/* avatar with platform chip */}
      <span className="relative mt-px shrink-0">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-[12px] font-bold text-black/70"
          style={{
            background: `linear-gradient(135deg, hsl(${hue} 55% 72%), hsl(${(hue + 40) % 360} 60% 48%))`,
          }}
        >
          {msg.user.charAt(0).toUpperCase()}
        </span>
        <span
          className="absolute -bottom-1 -right-1 flex h-[15px] w-[15px] items-center justify-center rounded-full border border-black/70 bg-[#141412]"
          style={{ color: meta.color }}
          title={meta.label + (msg.simulated ? " (simulated)" : "")}
        >
          <PlatformIcon platform={msg.platform} size={8.5} />
        </span>
      </span>

      {/* body */}
      <div className="min-w-0 flex-1 text-[13.5px] leading-snug">
        <a
          href={PROFILE_URL[msg.platform](msg.user)}
          target="_blank"
          rel="noreferrer"
          className="mr-2 font-mono text-[12.5px] font-semibold hover:underline"
          style={{ color: msg.color || `hsl(${hue} 45% 70%)` }}
        >
          {name}
        </a>
        {msg.simulated && (
          <span className="mr-2 rounded-sm bg-white/10 px-1 font-mono text-[8.5px] uppercase tracking-widest text-white/45">
            sim
          </span>
        )}
        <span className="break-words text-cream/90">
          {msg.segments.map((seg, i) =>
            seg.kind === "emote" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={seg.url}
                alt={seg.value}
                title={seg.value}
                className={`mx-0.5 inline-block w-auto align-middle ${bigEmotes ? "h-10" : "h-6"}`}
              />
            ) : (
              <RichText key={i} value={seg.value} accent={meta.color} />
            )
          )}
        </span>
      </div>

      <span className="shrink-0 pt-1 font-mono text-[9.5px] tabular-nums text-cream-dim/70 opacity-0 transition-opacity group-hover:opacity-100">
        {timeOf(msg.ts)}
      </span>
    </div>
  );
});
