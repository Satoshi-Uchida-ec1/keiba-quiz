import {
  DIFFICULTIES,
  GENRE_IDS,
  type AnswerRecord,
  type DeliveredQuestion,
  type Difficulty,
  type GenreId,
  type StatBucket,
  type StatsSummary,
} from "../types.ts";

function emptyBucket(): StatBucket {
  return { total: 0, answered: 0, correct: 0, incorrect: 0 };
}

function count(bucket: StatBucket, answer: boolean | undefined) {
  bucket.total += 1;
  if (answer === undefined) return;
  bucket.answered += 1;
  if (answer) bucket.correct += 1;
  else bucket.incorrect += 1;
}

/** records は古い順。問題ごとに最新の回答だけで正誤を決める（同じ問題をやり直しても1問） */
export function summarizeStats(records: readonly AnswerRecord[], questions: readonly DeliveredQuestion[]): StatsSummary {
  // 後ろの回答で上書きする。問題データにない ID（欠番）はここで入っていても、下で引かれないので数えない
  const latest = new Map<string, boolean>();
  for (const record of records) latest.set(record.questionId, record.correct);

  const overall = emptyBucket();
  const genres = new Map<GenreId, StatBucket>(GENRE_IDS.map((genre) => [genre, emptyBucket()]));
  const difficulties = new Map<Difficulty, StatBucket>(DIFFICULTIES.map((difficulty) => [difficulty, emptyBucket()]));

  for (const question of questions) {
    const answer = latest.get(question.id);
    count(overall, answer);
    const genre = genres.get(question.genre);
    const difficulty = difficulties.get(question.difficulty);
    if (genre) count(genre, answer);
    if (difficulty) count(difficulty, answer);
  }

  return {
    overall,
    byGenre: GENRE_IDS.map((genre) => ({ genre, bucket: genres.get(genre) ?? emptyBucket() })),
    byDifficulty: DIFFICULTIES.map((difficulty) => ({ difficulty, bucket: difficulties.get(difficulty) ?? emptyBucket() })),
  };
}

/** 問題数に対する正解・不正解の割合（0〜1）。残りが未回答。リングと棒の長さに使う */
export function bucketShares(bucket: StatBucket): { correct: number; incorrect: number } {
  if (bucket.total === 0) return { correct: 0, incorrect: 0 };
  return { correct: bucket.correct / bucket.total, incorrect: bucket.incorrect / bucket.total };
}

/** 正解 ÷ 回答した問題数を整数％に四捨五入する。回答がなければ null（「未回答」と表示する） */
export function accuracyPercent(bucket: StatBucket): number | null {
  if (bucket.answered === 0) return null;
  return Math.round((bucket.correct * 100) / bucket.answered);
}
