"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { SessionResult } from "@/lib/types";
import { formatDuration, toResultBucket } from "@/lib/quiz/result";
import { StatChip } from "./StatChip";
import { StatRing } from "./StatRing";

interface ResultScreenProps {
  result: SessionResult;
  onRestart: () => void;
}

const BUTTON = "flex min-h-12 w-full items-center justify-center rounded-2xl px-4 py-3 font-bold transition-transform active:scale-[0.98] motion-reduce:transition-none";

export function ResultScreen({ result, onRestart }: ResultScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // 結果から読ませるため、表示時に見出しへフォーカスを移す（出題画面と同じ）
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <div className="flex flex-1 flex-col gap-5 px-4 pb-4 pt-6">
        <section className="flex items-center gap-4 rounded-3xl bg-surface p-4">
          {/* 見出しが同じ内容を持つので、リングは読み上げに出さない */}
          <StatRing
            bucket={toResultBucket(result)}
            center={{ main: String(result.correctCount), sub: `/${result.total}` }}
            ariaLabel={null}
          />
          <div className="flex min-w-0 flex-col gap-2">
            <h1 ref={headingRef} tabIndex={-1} className="text-xl font-bold">
              {result.total}問中{result.correctCount}問正解
            </h1>
            <p className="text-sm text-zinc-700 dark:text-zinc-300">回答にかかった時間 {formatDuration(result.totalDurationMs)}</p>
            <div className="flex flex-wrap gap-1.5">
              <StatChip kind="correct">正解 {result.correctCount}問</StatChip>
              {result.missed.length > 0 && <StatChip kind="incorrect">不正解 {result.missed.length}問</StatChip>}
            </div>
          </div>
        </section>

        {result.missed.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl bg-correct-soft p-4 text-xl font-bold text-on-correct-soft">
            <span aria-hidden="true">✓</span>全問正解！
          </p>
        ) : (
          <section aria-labelledby="missed-heading" className="flex flex-col gap-3">
            <h2 id="missed-heading" className="text-lg font-bold">
              間違えた問題（{result.missed.length}問）
            </h2>
            <ol className="flex flex-col gap-3">
              {result.missed.map(({ question, correctChoice }) => (
                <li key={question.id} className="flex flex-col gap-2 rounded-2xl bg-surface p-4">
                  {question.unverified && (
                    <span className="self-start rounded-full border border-amber-700 px-2 text-sm text-amber-800 dark:border-amber-400 dark:text-amber-300">
                      未確認の下書き
                    </span>
                  )}
                  <p className="font-medium leading-relaxed">{question.question}</p>
                  <p className="font-bold">
                    <span aria-hidden="true">✗ </span>正解: {correctChoice}
                  </p>
                  <p className="leading-relaxed">{question.explanationShort}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      {/* 一覧が長くなっても、親指の届く位置から次へ進めるようにする */}
      <div className="sticky bottom-0 flex flex-col gap-2 border-t border-zinc-300 bg-background px-4 py-3 dark:border-zinc-700">
        <button
          type="button"
          onClick={onRestart}
          className={`${BUTTON} bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300`}
        >
          もう一度
        </button>
        <Link href="/play" className={`${BUTTON} border-2 border-zinc-500 hover:bg-zinc-100 dark:border-zinc-400 dark:hover:bg-zinc-800`}>
          条件を変える
        </Link>
      </div>
    </main>
  );
}
