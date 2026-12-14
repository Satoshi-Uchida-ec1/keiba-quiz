import type { StatBucket } from "@/lib/types";
import { StatChip } from "./StatChip";
import { StatRing } from "./StatRing";

export function StatHero({ bucket }: { bucket: StatBucket }) {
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
