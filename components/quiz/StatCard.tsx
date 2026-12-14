import { useGrown } from "@/components/ui/useGrown";
import { accuracyPercent, bucketShares } from "@/lib/progress/stats";
import type { StatBucket } from "@/lib/types";

const INCORRECT_STRIPES = "repeating-linear-gradient(135deg, var(--incorrect) 0 3px, var(--incorrect-soft) 3px 6px)";
const GROW = "transition-[width] duration-700 ease-out motion-reduce:transition-none";

interface StatCardProps {
  label: string;
  bucket: StatBucket;
}

// 件数と正答率は文字ですべて出す。棒は補助で、不正解は斜線にして色だけに頼らない
export function StatCard({ label, bucket }: StatCardProps) {
  const grown = useGrown();
  const percent = accuracyPercent(bucket);
  const shares = bucketShares(bucket);
  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 text-base font-bold">{label}</h3>
        <p className="shrink-0 text-xl font-bold">
          {percent === null ? <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">未回答</span> : `${percent}%`}
        </p>
      </div>
      <p className="text-sm text-zinc-700 dark:text-zinc-300">
        {bucket.total}問中 {bucket.answered}問に回答 ／ ✓ 正解 {bucket.correct}問 ／ ✗ 不正解 {bucket.incorrect}問
      </p>
      {bucket.total > 0 && (
        <div aria-hidden="true" className="flex h-2.5 overflow-hidden rounded-full bg-track">
          <div className={`bg-correct ${GROW}`} style={{ width: grown ? `${shares.correct * 100}%` : "0%" }} />
          <div className={GROW} style={{ width: grown ? `${shares.incorrect * 100}%` : "0%", backgroundImage: INCORRECT_STRIPES }} />
        </div>
      )}
    </li>
  );
}
