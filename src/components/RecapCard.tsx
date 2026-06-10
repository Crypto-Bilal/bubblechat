"use client";

export function RecapCard({
  open,
  loading,
  text,
  ai,
  onClose,
}: {
  open: boolean;
  loading: boolean;
  text: string;
  ai: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="biz-card w-full max-w-lg px-7 py-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="card-sub font-mono text-[8.5px] uppercase">
              Producer&apos;s Note
            </p>
            <h2 className="card-logo mt-0.5 text-[22px] leading-none">
              What did I miss?
            </h2>
          </div>
          <button
            onClick={onClose}
            className="font-mono text-[13px] text-[#6e6e69] transition-colors hover:text-[#141412]"
            title="Close"
          >
            ✕
          </button>
        </div>

        <div className="my-4 h-px bg-[#1414121f]" />

        {loading ? (
          <p className="animate-pulse py-4 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-[#6e6e69]">
            reading the room…
          </p>
        ) : (
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#2b2b28]">
            {text}
          </p>
        )}

        <div className="mt-4 h-px bg-[#1414121f]" />
        <p className="mt-2 font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#6e6e69]">
          {ai
            ? "Written by Claude · last 10 minutes, all platforms"
            : "Heuristic mode · set ANTHROPIC_API_KEY for AI-written recaps"}
        </p>
      </div>
    </div>
  );
}
