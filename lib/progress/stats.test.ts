import { describe, expect, it } from "vitest";
import { accuracyPercent, bucketShares, summarizeStats } from "./stats.ts";
import type { AnswerRecord, DeliveredQuestion, Difficulty, GenreId, StatBucket, StatsSummary } from "../types.ts";

function question(id: string, genre: GenreId, difficulty: Difficulty): DeliveredQuestion {
  return {
    id,
    genre,
    difficulty,
    question: "問題文",
    choices: ["a", "b", "c", "d"],
    answerIndex: 0,
    explanationShort: "解説",
    isTimeSensitive: false,
    updatedAt: "2026-10-01",
  };
}

function record(questionId: string, correct: boolean): AnswerRecord {
  return { questionId, correct, answeredAt: "2026-12-12T00:00:00.000Z", durationMs: 1000 };
}

const QUESTIONS = [
  question("a", 1, "easy"),
  question("b", 1, "normal"),
  question("c", 2, "easy"),
  question("d", 2, "hard"),
];

function genreBucket(stats: StatsSummary, genre: GenreId): StatBucket {
  const row = stats.byGenre.find((r) => r.genre === genre);
  if (!row) throw new Error(`ジャンル${genre}の行がない`);
  return row.bucket;
}

function difficultyBucket(stats: StatsSummary, difficulty: Difficulty): StatBucket {
  const row = stats.byDifficulty.find((r) => r.difficulty === difficulty);
  if (!row) throw new Error(`難易度${difficulty}の行がない`);
  return row.bucket;
}

describe("summarizeStats", () => {
  it("回答がなくても、問題数（分母）は入る", () => {
    const stats = summarizeStats([], QUESTIONS);
    expect(stats.overall).toEqual({ total: 4, answered: 0, correct: 0, incorrect: 0 });
    expect(genreBucket(stats, 1)).toEqual({ total: 2, answered: 0, correct: 0, incorrect: 0 });
  });

  it("ジャンルと難易度は、問題データにあるものを全部並べる（問題のない項目は 0 問）", () => {
    const stats = summarizeStats([], QUESTIONS);
    expect(stats.byGenre.map((row) => row.genre)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(stats.byDifficulty.map((row) => row.difficulty)).toEqual(["easy", "normal", "hard"]);
    expect(genreBucket(stats, 7).total).toBe(0);
  });

  it("問題ごとに1問と数え、正解と不正解を振り分ける", () => {
    const stats = summarizeStats([record("a", true), record("b", false), record("c", true)], QUESTIONS);
    expect(stats.overall).toEqual({ total: 4, answered: 3, correct: 2, incorrect: 1 });
    expect(genreBucket(stats, 1)).toEqual({ total: 2, answered: 2, correct: 1, incorrect: 1 });
    expect(genreBucket(stats, 2)).toEqual({ total: 2, answered: 1, correct: 1, incorrect: 0 });
    expect(difficultyBucket(stats, "easy")).toEqual({ total: 2, answered: 2, correct: 2, incorrect: 0 });
    expect(difficultyBucket(stats, "normal")).toEqual({ total: 1, answered: 1, correct: 0, incorrect: 1 });
    expect(difficultyBucket(stats, "hard")).toEqual({ total: 1, answered: 0, correct: 0, incorrect: 0 });
  });

  it("同じ問題を何度回答しても1問。最新の回答で判定する（不正解→正解は正解）", () => {
    const stats = summarizeStats([record("a", false), record("a", false), record("a", true)], QUESTIONS);
    expect(stats.overall).toEqual({ total: 4, answered: 1, correct: 1, incorrect: 0 });
  });

  it("正解→不正解は不正解", () => {
    const stats = summarizeStats([record("a", true), record("a", false)], QUESTIONS);
    expect(stats.overall).toEqual({ total: 4, answered: 1, correct: 0, incorrect: 1 });
  });

  it("問題データにない ID（欠番）は無視する", () => {
    const stats = summarizeStats([record("zzz", true), record("a", true)], QUESTIONS);
    expect(stats.overall).toEqual({ total: 4, answered: 1, correct: 1, incorrect: 0 });
  });

  it("全体は、ジャンル別の合計・難易度別の合計と一致する", () => {
    const stats = summarizeStats([record("a", true), record("b", false), record("d", true)], QUESTIONS);
    const sum = (buckets: StatBucket[], key: keyof StatBucket) => buckets.reduce((n, b) => n + b[key], 0);
    for (const key of ["total", "answered", "correct", "incorrect"] as const) {
      expect(sum(stats.byGenre.map((row) => row.bucket), key)).toBe(stats.overall[key]);
      expect(sum(stats.byDifficulty.map((row) => row.bucket), key)).toBe(stats.overall[key]);
    }
  });
});

describe("accuracyPercent", () => {
  function bucket(correct: number, incorrect: number): StatBucket {
    return { total: 10, answered: correct + incorrect, correct, incorrect };
  }

  it("回答 0 問なら null", () => {
    expect(accuracyPercent(bucket(0, 0))).toBeNull();
  });

  it("整数％に四捨五入する", () => {
    expect(accuracyPercent(bucket(1, 2))).toBe(33);
    expect(accuracyPercent(bucket(2, 1))).toBe(67);
    expect(accuracyPercent(bucket(1, 1))).toBe(50);
  });

  it("全問正解は 100、全問不正解は 0", () => {
    expect(accuracyPercent(bucket(3, 0))).toBe(100);
    expect(accuracyPercent(bucket(0, 3))).toBe(0);
  });
});

describe("bucketShares", () => {
  it("問題数に対する正解・不正解の割合を返す（残りが未回答）", () => {
    expect(bucketShares({ total: 10, answered: 7, correct: 5, incorrect: 2 })).toEqual({ correct: 0.5, incorrect: 0.2 });
  });

  it("問題が 0 問なら、どちらも 0（0 で割らない）", () => {
    expect(bucketShares({ total: 0, answered: 0, correct: 0, incorrect: 0 })).toEqual({ correct: 0, incorrect: 0 });
  });

  it("全問回答すると、2つの合計が 1 になる", () => {
    const shares = bucketShares({ total: 4, answered: 4, correct: 3, incorrect: 1 });
    expect(shares.correct + shares.incorrect).toBe(1);
  });
});
