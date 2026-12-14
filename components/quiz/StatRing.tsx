import { useId } from "react";
import { useGrown } from "@/components/ui/useGrown";
import { accuracyPercent, bucketShares } from "@/lib/progress/stats";
import type { StatBucket } from "@/lib/types";

const SIZE = 104;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface StatRingProps {
  bucket: StatBucket;
  /** 中央に出す文字。省略すると正答率。sub は小さく下に出す（結果画面の「/10」） */
  center?: { main: string; sub?: string };
  /** 読み上げ用の文字。省略すると正答率。null なら読み上げに出さない（隣の見出しが同じ内容を持つとき） */
  ariaLabel?: string | null;
}

// 不正解は斜線の模様で塗る。色が見分けにくくても、形で正解と区別できる
export function StatRing({ bucket, center, ariaLabel }: StatRingProps) {
  const patternId = useId();
  const grown = useGrown();
  const percent = accuracyPercent(bucket);
  const shares = bucketShares(bucket);
  const correctLength = grown ? shares.correct * CIRCUMFERENCE : 0;
  const incorrectLength = grown ? shares.incorrect * CIRCUMFERENCE : 0;
  const arcTransition = "transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none";
  const main = center?.main ?? (percent === null ? "—" : `${percent}%`);
  const label = ariaLabel === undefined ? (percent === null ? "正答率 未回答" : `正答率 ${percent}%`) : ariaLabel;
  const a11y = label === null ? { "aria-hidden": true as const } : { role: "img" as const, "aria-label": label };

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} {...a11y} className="shrink-0">
      <defs>
        <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--incorrect-soft)" />
          <rect width="3" height="6" fill="var(--incorrect)" />
        </pattern>
      </defs>
      <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} fill="none" strokeWidth={STROKE}>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke="var(--track)" />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke="var(--correct)"
          strokeDasharray={`${correctLength} ${CIRCUMFERENCE}`}
          className={arcTransition}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={`url(#${patternId})`}
          strokeDasharray={`${incorrectLength} ${CIRCUMFERENCE}`}
          strokeDashoffset={-correctLength}
          className={arcTransition}
        />
      </g>
      <text
        x="50%"
        y={center?.sub ? "45%" : "50%"}
        textAnchor="middle"
        dominantBaseline="central"
        className={`fill-foreground font-bold ${center?.sub ? "text-3xl" : "text-2xl"}`}
      >
        {main}
      </text>
      {center?.sub && (
        <text x="50%" y="68%" textAnchor="middle" dominantBaseline="central" className="fill-zinc-700 text-xs font-medium dark:fill-zinc-300">
          {center.sub}
        </text>
      )}
    </svg>
  );
}
