import { useId } from "react";
import { useGrown } from "@/components/ui/useGrown";
import { accuracyPercent, bucketShares } from "@/lib/progress/stats";
import type { StatBucket } from "@/lib/types";
import { StatChip } from "./StatChip";

const SIZE = 104;
const STROKE = 12;
// 不正解は斜線の模様で塗る。色が見分けにくくても、形で正解と区別できる
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface RingProps {
  bucket: StatBucket;
}

export function StatRing({ bucket }: RingProps) {
  const patternId = useId();
  const grown = useGrown();
  const percent = accuracyPercent(bucket);
  const shares = bucketShares(bucket);
  const correctLength = grown ? shares.correct * CIRCUMFERENCE : 0;
  const incorrectLength = grown ? shares.incorrect * CIRCUMFERENCE : 0;
  const arcTransition = "transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none";

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={percent === null ? "正答率 未回答" : `正答率 ${percent}%`} className="shrink-0">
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
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="fill-foreground text-2xl font-bold">
        {percent === null ? "—" : `${percent}%`}
      </text>
    </svg>
  );
}

export function StatHero({ bucket }: RingProps) {
  return (
    <section aria-labelledby="stat-hero" className="flex items-center gap-4 rounded-3xl bg-surface p-4">
      <StatRing bucket={bucket} />
      <div className="flex min-w-0 flex-col gap-2">
        <h2 id="stat-hero" className="text-base font-bold">
          {bucket.total}問中 {bucket.answered}問に回答
        </h2>
        <div className="flex flex-wrap gap-1.5">
          <StatChip kind="correct">正解 {bucket.correct}問</StatChip>
          <StatChip kind="incorrect">不正解 {bucket.incorrect}問</StatChip>
          <StatChip kind="none">未回答 {bucket.total - bucket.answered}問</StatChip>
        </div>
      </div>
    </section>
  );
}
