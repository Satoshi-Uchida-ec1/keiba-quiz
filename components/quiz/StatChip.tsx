import type { ReactNode } from "react";

const STYLES = {
  correct: "bg-correct-soft text-on-correct-soft",
  incorrect: "bg-incorrect-soft text-on-incorrect-soft",
  none: "bg-track text-zinc-800 dark:text-zinc-200",
} as const;

const MARKS = { correct: "✓", incorrect: "✗", none: "–" } as const;

interface StatChipProps {
  kind: keyof typeof STYLES;
  children: ReactNode;
}

// 記号と文字でも伝える。色だけで正解・不正解を区別しない（WCAG 1.4.1）
export function StatChip({ kind, children }: StatChipProps) {
  return (
    <span className={`inline-flex min-h-7 items-center gap-1 rounded-full px-3 text-sm font-medium ${STYLES[kind]}`}>
      <span aria-hidden="true">{MARKS[kind]}</span>
      {children}
    </span>
  );
}
