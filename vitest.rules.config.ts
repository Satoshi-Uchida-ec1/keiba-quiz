import { defineConfig } from "vitest/config";

// セキュリティルールのテスト用。`npm test` は Java（エミュレータ）がない環境でも通したいので、
// ファイル名を `*.rulestest.ts` にして既定の対象から外し、`npm run test:rules` だけが拾う。
export default defineConfig({
  test: {
    include: ["firestore/**/*.rulestest.ts"],
    environment: "node",
    // エミュレータのデータを共有するので、ファイルは1つずつ動かす。
    fileParallelism: false,
  },
});
