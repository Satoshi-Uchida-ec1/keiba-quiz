"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { StatsSummary } from "@/lib/types";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { DIFFICULTY_LABELS, GENRE_LABELS } from "@/lib/quiz/labels";
import { loadQuestions } from "@/lib/quiz/load";
import { openProgressStore } from "@/lib/progress/store";
import { summarizeStats } from "@/lib/progress/stats";
import { StatCard } from "./StatCard";
import { StatHero } from "./StatHero";
import { StatRing } from "./StatRing";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; stats: StatsSummary };
type View = "genre" | "difficulty";

const VIEWS = [
  { value: "genre", label: "ジャンル別" },
  { value: "difficulty", label: "難易度別" },
] as const;

const PRIMARY_LINK =
  "flex min-h-12 w-full items-center justify-center rounded-2xl bg-zinc-900 px-4 py-3 text-base font-bold text-white transition-transform hover:bg-zinc-700 active:scale-[0.98] motion-reduce:transition-none dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

const EMPTY_BUCKET = { total: 0, answered: 0, correct: 0, incorrect: 0 };

export function StatsScreen() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [view, setView] = useState<View>("genre");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        // 履歴の読み込み失敗は withFallback が空にする。ここで失敗するのは問題データの取得だけ
        const store = await openProgressStore();
        const [questions, records] = await Promise.all([loadQuestions(), store.loadAnswers()]);
        if (!cancelled) setState({ status: "ready", stats: summarizeStats(records, questions) });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const empty = state.status === "ready" && state.stats.overall.answered === 0;
  const rows =
    state.status !== "ready"
      ? []
      : view === "genre"
        ? state.stats.byGenre.map(({ genre, bucket }) => ({ key: String(genre), label: GENRE_LABELS[genre], bucket }))
        : state.stats.byDifficulty.map(({ difficulty, bucket }) => ({ key: difficulty, label: DIFFICULTY_LABELS[difficulty], bucket }));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <div className="flex flex-1 flex-col gap-4 px-4 pb-4 pt-6">
        <h1 className="text-2xl font-bold">成績</h1>
        {state.status === "loading" && <p role="status">読み込み中…</p>}
        {state.status === "error" && <p role="alert">成績を読み込めませんでした。時間をおいて、もう一度開いてください。</p>}
        {empty && (
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-surface px-4 py-8 text-center">
            <StatRing bucket={EMPTY_BUCKET} />
            <p className="text-base">まだ回答がありません。遊ぶと、ここに成績が出ます。</p>
          </div>
        )}
        {state.status === "ready" && !empty && (
          <>
            <StatHero bucket={state.stats.overall} />
            <SegmentedControl name="stats-view" legend="成績の分け方" options={VIEWS} value={view} onChange={setView} />
            <ul key={view} className="flex flex-col gap-3">
              {rows.map((row) => (
                <StatCard key={row.key} label={row.label} bucket={row.bucket} />
              ))}
            </ul>
          </>
        )}
      </div>
      {/* 一覧が長くても押せるよう、選択画面と同じく画面下に固定する */}
      <div className="sticky bottom-0 border-t border-zinc-300 bg-background px-4 py-3 dark:border-zinc-700">
        <Link href="/play" className={PRIMARY_LINK}>
          {empty ? "遊ぶ" : "選択画面にもどる"}
        </Link>
      </div>
    </main>
  );
}
