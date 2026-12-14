# 設計: 成績の可視化（M-09 / P-08）

- 日付: 2026-12-12
- ブランチ: `feat/stats`（`main` から分岐）
- 状態: 本人承認済み（設計案・この設計書）・メンター合意待ち。実装は設計書どおり。差分は `indexeddb.ts` の `load()` も共通の読み出し関数（`readAll`）を使うようにした点だけ（§4 では「そのままにする」としたが、クエリは同じで挙動は変わらない）
- 対象: spec §2.1 の M-09、`screens.md` の P-08
- 経緯: `docs/worklog/2026-12-11.md` セッション 2（`docs/admin-spec` ブランチ）の案を、本人の仮説（`docs/worklog/2026-12-12-stats.md`）に合わせて直した。数え方は「全回答の回数」から「問題ベース」に変わった

## 1. 決めたこと

| # | 決定 | 理由 |
| --- | --- | --- |
| Q1 | 数え方は**問題ベース**。「N問中M問に回答、正解a・不正解b」。N は、そのジャンル・難易度の問題数（配信している問題データの件数）。M は一度でも回答した問題の数 | 本人の仮説（「何問中何問を回答して、そのうち何問正解／不正解」）。同じ問題をやり直しても件数が増えないので、10問しかない間も「N問中」の意味が崩れない |
| Q2 | 正解・不正解は、その問題への**最新の回答**で決める。間違えたあとに正解した問題は正解に数える | 本人承認。復習（`review.ts`）が「間違えたら戻る」状態遷移で動いているのと同じ見方で、現在の習熟に近い。「一度でも正解」だと、間違えたままの問題が成績から消える |
| Q3 | 入口は選択画面（P-03）の「始める」の上の小さなリンク「成績を見る」 | 本人が選択（仮説はホーム画面だった）。ホームは spec §3 で3要素に限り、結果画面も「もう一度」「条件を変える」以外を置かないと決めているので、どちらも変えずに済む |
| Q4 | URL は `/stats` | AI の案を本人が承認 |
| Q5 | 正答率は「正解 ÷ 回答した問題数」を整数％（四捨五入）。回答0の項目は「未回答」 | M-09 に「正答率」とある。仮説にはなかったので、本人が不要としたら外す |
| — | 回答数の少なさによる出し分け（「N問未満は％を出さない」等）はしない | 閾値は新しい【未決】になる。件数を必ず併記して判断を読む人に任せる |
| — | 解答数の推移は作らない | spec の M-09 にない（`screens.md` P-08 の記述は直す） |

## 2. 範囲

| 含める | 含めない（理由） |
| --- | --- |
| `ProgressStore.loadAnswers()`（`indexeddb.ts`・`memory.ts`・`withFallback`） | DB のバージョン・スキーマの変更 |
| `lib/progress/stats.ts`（`summarizeStats`・`accuracyPercent`）と単体テスト | 解答数の推移・日別の集計 |
| `StatsScreen` と `app/(quiz)/stats/page.tsx` | 回答時間（`durationMs`）の集計 |
| `SelectScreen` の「成績を見る」リンク。リング・切り替え・カードの見せ方（§6）と、意味色・部品（`docs/design-guidelines.md`） | ホーム・結果画面の変更 |
| spec.md・screens.md の更新 | 成績のリセット・エクスポート、他端末との同期 |
| | 「この端末では記録できない場合があります」の表示（下記 [要確認]） |
| | グラフ用の新しい依存パッケージ（リングは SVG、棒は CSS で描く） |
| 既存の画面（トップ・選択・出題・結果）の見た目の作り直し（別の機能として、本人が決めてから） |

## 3. Approaches

データの取り方について、3案を比べた。

| 案 | 内容 | 良い点 | 悪い点 |
| --- | --- | --- | --- |
| A（採用） | `ProgressStore` に `loadAnswers()` を足し、`summarizeStats` で集計する | DB を変えない。集計が純関数でテストしやすい。`load()` の戻り値（出題・復習が使う `Progress`）に触れない | 回答履歴を全件読む。ただし1回の回答は小さな行で、成績画面を開くときだけなので許容 |
| B | `Progress` に「問題ごとの最新の正誤」を足し、`load()` で返す | 新しいメソッドが要らない | 出題・復習で使う型を、成績のために広げる。`summarize.ts` と既存テストが変わる |
| C | 問題ごとの集計を IndexedDB に別ストアで持つ | 読み込みが速い | DB のバージョンを上げて移行が要る。回答履歴との二重管理になる |

A を採る。回答履歴が原本で、成績は計算できる値という既存の方針（復習も「回答履歴から計算し、保存しない」）と揃う。

### 見せ方の2案（2026-12-12 追記）

| 案 | 内容 | 結果 |
| --- | --- | --- |
| A（採用） | 全体はリングでまとめ、ジャンル別・難易度別はタブで切り替える | 1画面が短くなる。全体が一目で分かる。切り替えが触りたくなる動きになる |
| B | 全体は数字だけ、区分は折りたたみカード（タップで開閉） | 開閉のたびに高さが変わり、見比べにくい |
| （初版） | 全区分を縦に並べる | 長くて見づらいと本人が判断し、A に変更 |

## 4. データ

`lib/types.ts` に追加・変更:

```ts
export interface ProgressStore {
  load(): Promise<Progress>;
  /** 回答履歴を古い順に返す。成績の集計に使う */
  loadAnswers(): Promise<AnswerRecord[]>;
  recordAnswer(record: AnswerRecord): Promise<void>;
}

/** 問題ベースの件数。answered = correct + incorrect */
export interface StatBucket {
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
}

export interface StatsSummary {
  overall: StatBucket;
  /** GENRE_IDS の順 */
  byGenre: { genre: GenreId; bucket: StatBucket }[];
  /** DIFFICULTIES の順 */
  byDifficulty: { difficulty: Difficulty; bucket: StatBucket }[];
}
```

`lib/progress/stats.ts`:

- `summarizeStats(records: readonly AnswerRecord[], questions: readonly DeliveredQuestion[]): StatsSummary`
  - `records` は古い順。同じ `questionId` は後ろの回答で上書きし、最新の `correct` を使う
  - `questions` にない ID（欠番。`data-schema.md`）は無視する
  - `total` は `questions` の件数。ジャンル別・難易度別は、各問題の `genre`・`difficulty` で振り分ける
  - 回答が0件でも、`total` は入った `StatsSummary` を返す
- `accuracyPercent(bucket: StatBucket): number | null`: `answered` が 0 なら `null`、そうでなければ `Math.round(correct * 100 / answered)`
- `bucketShares(bucket: StatBucket): { correct: number; incorrect: number }`: 問題数に対する正解・不正解の割合（0〜1）。`total` が 0 なら両方 0。リングと棒の長さに使う

`loadAnswers` の実装:

- `indexeddb.ts`: `load()` と同じく `answeredAt` のインデックスで `getAll()`。同じ時刻の回答は挿入順（プライマリキー順）で並ぶ
- `memory.ts`: 内部配列のコピーを返す
- `withFallback`: 失敗したら `[]`（CLAUDE.md ルール5）。`load()` のフォールバックと同じ扱い
- `load()` は `loadAnswers()` に寄せず、そのままにする（出題の既存の動きを変えない）

## 5. 構成

| ファイル | 役割 |
| --- | --- |
| `lib/types.ts` | 上の型を追加 |
| `lib/progress/stats.ts`（新規）・`stats.test.ts`（新規） | 集計（`summarizeStats`・`accuracyPercent`・`bucketShares`） |
| `lib/progress/indexeddb.ts`・`memory.ts`・`store.ts` | `loadAnswers` |
| `lib/progress/store.test.ts` | `loadAnswers` のフォールバック |
| `components/quiz/StatsScreen.tsx`（新規） | 画面。読み込み（問題データ・回答履歴）と、状態の出し分け |
| `components/quiz/StatHero.tsx`・`StatCard.tsx`・`StatChip.tsx`（新規） | 全体のリング、区分ごとのカード、正解・不正解のチップ |
| `components/ui/SegmentedControl.tsx`・`useGrown.ts`（新規） | 切り替え（ラジオを隠して作る）、リング・棒を 0 から伸ばす演出。ほかの画面でも使える |
| `app/globals.css` | 正解・不正解などの意味色を追加（`docs/design-guidelines.md`） |
| `app/(quiz)/stats/page.tsx`（新規） | `StatsScreen` を置く。メタデータは `play/page.tsx` に合わせる |
| `components/quiz/SelectScreen.tsx` | 「成績を見る」リンク |

実装前に `node_modules/next/dist/docs/` の、ページ・クライアントコンポーネント・静的出力（`output: 'export'`）のガイドを読む（AGENTS.md）。

## 6. 画面 `StatsScreen`（2026-12-12 に案Aへ変更）

最初は全区分を縦に並べた画面を作ったが、1画面が長く見づらいため、本人が案A（リング＋タブ切り替え）を選んだ。内容（数え方・正答率の定義）は変えず、見せ方だけを変える。

読み込み中 → 表示 / 記録なし / 読み込み失敗 のいずれか。

```
成績
┌──────────────────────────────┐
│ (リング 71%)  10問中 7問に回答 │  ← 全体（ヒーロー）
│               ✓正解 5問 ✗不正解 2問 –未回答 3問 │
└──────────────────────────────┘
[ ジャンル別 | 難易度別 ]            ← 切り替え
┌──────────────────────────────┐
│ 馬の生物学                100%  │  ← 区分ごとのカード
│ 3問中 3問に回答 ／ ✓正解 3問 ／ ✗不正解 0問 │
│ [■■■■■■■■■■■■■■■■■■]       │
└──────────────────────────────┘
… （ジャンル7枚。難易度別に切り替えると3枚）
[ 選択画面にもどる ]                 ← 画面下に固定
```

- ヒーロー: リングは問題数に対する正解（塗り）・不正解（斜線）・未回答（空き）の割合。中央に正答率（回答0問なら「—」）。右に「N問中M問に回答」と、正解・不正解・未回答のチップ（✓・✗・– の記号つき）
- 切り替え: 「ジャンル別」「難易度別」の2択。初期は「ジャンル別」。ラジオボタンを隠して作り、矢印キーで切り替えられる。選択中は背景・太字・枠で示す（色だけに頼らない）。選択は保存しない
- カード: ラベル、正答率（回答0問は「未回答」）、「N問中M問に回答 ／ ✓ 正解a問 ／ ✗ 不正解b問」、棒（問題が0問の区分は棒を出さない）。件数と正答率は文字ですべて出し、リング・棒は補助（`aria-hidden`）。リングは `role="img"` で「正答率 71%」と読ませる
- 色: 正解は緑、不正解は橙。不正解は斜線の模様にして、色が見分けにくくても形で区別できるようにする。色の値と約束事は `docs/design-guidelines.md`
- 動き: 表示時にリングと棒が 0 から伸びる（0.7 秒）。`prefers-reduced-motion` では止める。切り替え時はカードが入れ替わり、棒が伸びる
- 回答が全くないとき: 空のリングと「まだ回答がありません。遊ぶと、ここに成績が出ます。」、下の固定リンクは「遊ぶ」
- 読み込み失敗（問題データの取得失敗）: `role="alert"`
- 375×667 で横スクロールなし。タッチターゲットは 44px 以上（切り替え 44px、下のリンク 48px）
- 投げ銭・広告・トラッキングは置かない（固有ルール 2）

`SelectScreen`: 画面下に固定した領域の「始める」の上に、「成績を見る」（`/stats` へのリンク、小さく、高さ 44px 以上）。

## 7. テスト

`lib/progress/stats.test.ts`（問題データは各ジャンル・難易度に振り分けた小さな配列を、テスト内に作る）:

- 回答なし: `total` だけが入り、`answered`・`correct`・`incorrect` は 0
- 同じ問題への複数回答: 最新の回答で判定される（不正解→正解は正解、正解→不正解は不正解）。`answered` は1問と数える
- 問題データにない ID は無視される
- ジャンル別・難易度別の `total`・`answered`・`correct`・`incorrect` が振り分けどおり
- `overall` が、ジャンル別の合計・難易度別の合計と一致する
- `accuracyPercent`: 0回答 → `null`、1/3 → 33、2/3 → 67、1/2 → 50（四捨五入）、全問正解 → 100
- `bucketShares`: 10問中 正解5・不正解2 → 0.5 / 0.2、0問 → 0 / 0、全問回答で合計 1

`lib/progress/store.test.ts`: `loadAnswers` が失敗する `ProgressStore` を `withFallback` に通すと `[]`。メモリ実装は古い順に返す。

コンポーネントのテストは作らない（Vitest は node 環境で DOM がなく、新しい依存パッケージも入れない。既存の方針）。

## 8. ブラウザでの確認（375×667 を含む）

下書き10問を使う（開発サーバーは下書きも出る）。

1. IndexedDB を空にして `/stats` → 「まだ回答がありません」と「遊ぶ」リンク
2. 数セット遊び、回答した問題と、正解・不正解を紙に控える。`/stats` の件数と、その控えを突き合わせる
3. 同じ問題をやり直して、不正解→正解になった問題が、不正解ではなく正解に数えられている
4. 選択画面の「成績を見る」→ `/stats` → 「選択画面にもどる」で `/play` に戻る
   - 「ジャンル別」「難易度別」を切り替えられる（クリック・矢印キー）。リング・棒が表示時に伸びる
   - 正答率が、リング中央・カードの数値と、回答の記録から数えた値で一致する
5. 375×667 で横スクロールなし。リンクが押せる大きさ
6. ダークモード、キーボードだけの操作（Tab で「成績を見る」→ 遷移 → 戻る）
7. コンソールエラーなし。`npm run build` が通り、`out/` に `stats` が出る

## 9. 一緒に直すドキュメント

- `docs/spec.md`: §2.1 の M-09 の状態、§3 に成績画面の節（数え方＝問題ベース・最新の回答で判定・含めないもの・入口）、§3 の P-03 の節に「成績を見る」の一文
- `docs/screens.md`: P-08 の行から「解答数の推移」を外し、MVP では作らないと追記
- `docs/design-guidelines.md`（新規。今後作る画面の見た目の指針）
- `docs/worklog/2026-12-12-stats.md`

## 10. 未決・要確認

- ストレージが使えない環境では、`withFallback` が `[]` を返すので「記録なし」と見分けがつかない。「この端末では記録できない場合があります」を出すかは未決。作らない
- 開発サーバーでは下書きの問題も分母・回答に入る（本番ビルドは公開済みの問題だけ）
- 問題数が少ない間（現在10問）は、ジャンル別の `total` が 0〜数問になる。`total` が 0 のジャンルの行を出すか隠すかは、spec に定義がない。**出す**（「0問中0問に回答」「未回答」）として進めるが、要確認
- 成績の定義の変更（全回答の回数 → 問題ベース）は、2026-12-11 の worklog の決定を取り下げたもの
