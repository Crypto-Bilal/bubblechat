import type { Platform } from "@/lib/types";
import { PLATFORM_META } from "@/lib/types";

export function PlatformIcon({
  platform,
  size = 14,
}: {
  platform: Platform;
  size?: number;
}) {
  const common = { width: size, height: size, fill: "currentColor" } as const;
  if (platform === "twitch") {
    return (
      <svg viewBox="0 0 24 24" {...common} aria-hidden>
        <path d="M4.265 3 3 6.236v13.223h4.502V21l2.531.001L12.247 19h3.797l5.063-5.059V3H4.265Zm15.155 10.236-2.892 2.892h-4.502l-2.25 2.248v-2.248H6.012V4.687h13.408v8.549ZM16.89 7.785v4.764h-1.687V7.785h1.688Zm-4.502 0v4.764h-1.687V7.785h1.687Z" />
      </svg>
    );
  }
  if (platform === "kick") {
    return (
      <svg viewBox="0 0 24 24" {...common} aria-hidden>
        <path d="M4 2h6v6h2V6h2V4h2V2h6v8h-2v2h-2v2h2v2h2v8h-6v-2h-2v-2h-2v2H8v2H4V2Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" {...common} aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

export function PlatformBadge({
  platform,
  sim,
}: {
  platform: Platform;
  sim?: boolean;
}) {
  const meta = PLATFORM_META[platform];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide"
      style={{
        color: meta.color,
        borderColor: `color-mix(in srgb, ${meta.color} 45%, transparent)`,
        background: `color-mix(in srgb, ${meta.color} 7%, transparent)`,
        boxShadow: `0 0 12px -4px ${meta.glow}`,
      }}
    >
      <PlatformIcon platform={platform} />
      {meta.label}
      {sim && (
        <span className="ml-0.5 rounded-sm bg-white/10 px-1 text-[9px] uppercase tracking-widest text-white/50">
          sim
        </span>
      )}
    </span>
  );
}
