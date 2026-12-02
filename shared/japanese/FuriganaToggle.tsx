"use client";

import { useFurigana } from "@/shared/settings/use-furigana";

export function FuriganaToggle() {
  const [furigana, setFurigana] = useFurigana();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={furigana}
      onClick={() => setFurigana(!furigana)}
      className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm font-semibold"
    >
      Furigana
      <span
        aria-hidden
        className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
          furigana ? "justify-end bg-primary" : "justify-start bg-muted/40"
        }`}
      >
        <span className="size-4 rounded-full bg-white" />
      </span>
    </button>
  );
}
