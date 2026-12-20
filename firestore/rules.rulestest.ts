// セキュリティルール（firestore/firestore.rules）のテスト。
// 範囲は spec §3「問題制作管理」の A1（閲覧だけ）。書き込みはすべて拒否されることも確かめる。
// 実行は `npm run test:rules`（エミュレータが要る。`npm test` には含めない）。
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, test } from "vitest";

// 実在のユーザー ID・メールアドレスではない、テスト用の ID。
const CREATOR_1 = "creator1";
const CREATOR_2 = "creator2";
const ADMIN = "admin1";
const NO_ROLE = "norole1"; // Authentication にはいるが、ロール文書がない（自己登録・停止後と同じ）
const WEIRD_ROLE = "weird1"; // 想定外の role の値

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "demo-keiba-quiz",
    firestore: { rules: readFileSync("firestore/firestore.rules", "utf8") },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

// ルールを迂回して、テストごとに同じデータを入れ直す。
beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", CREATOR_1), { role: "creator" });
    await setDoc(doc(db, "users", CREATOR_2), { role: "creator" });
    await setDoc(doc(db, "users", ADMIN), { role: "admin" });
    await setDoc(doc(db, "users", WEIRD_ROLE), { role: "viewer" });
    await setDoc(doc(db, "questions", "g1-0001"), { createdBy: CREATOR_1, status: "draft" });
    await setDoc(doc(db, "questions", "g1-0002"), { createdBy: CREATOR_1, status: "published" });
    await setDoc(doc(db, "questions", "g2-0001"), { createdBy: CREATOR_2, status: "draft" });
    await setDoc(doc(db, "questions", "g2-0002"), { createdBy: CREATOR_2, status: "published" });
  });
});

const as = (uid: string) => testEnv.authenticatedContext(uid).firestore();
const anonymous = () => testEnv.unauthenticatedContext().firestore();

describe("users（ロール文書）", () => {
  test("本人は、自分のロール文書を読める", async () => {
    await assertSucceeds(getDoc(doc(as(CREATOR_1), "users", CREATOR_1)));
    await assertSucceeds(getDoc(doc(as(ADMIN), "users", ADMIN)));
  });

  test("ロール文書がない本人も、自分の文書を読もうとして拒否されない（「文書なし」と分かる）", async () => {
    const snap = await assertSucceeds(getDoc(doc(as(NO_ROLE), "users", NO_ROLE)));
    if (snap.exists()) throw new Error("存在しないはずの文書が存在した");
  });

  test("他人のロール文書は、制作者も管理者も読めない", async () => {
    await assertFails(getDoc(doc(as(CREATOR_1), "users", CREATOR_2)));
    await assertFails(getDoc(doc(as(ADMIN), "users", CREATOR_1)));
  });

  test("未ログインは読めない", async () => {
    await assertFails(getDoc(doc(anonymous(), "users", CREATOR_1)));
  });

  test("一覧（コレクション全体）は誰も読めない", async () => {
    await assertFails(getDocs(collection(as(ADMIN), "users")));
    await assertFails(getDocs(collection(as(CREATOR_1), "users")));
  });

  test("誰も書けない（自分を管理者にする・自分でロールを作る・消す、も拒否）", async () => {
    await assertFails(setDoc(doc(as(CREATOR_1), "users", CREATOR_1), { role: "admin" }));
    await assertFails(updateDoc(doc(as(CREATOR_1), "users", CREATOR_1), { role: "admin" }));
    await assertFails(setDoc(doc(as(NO_ROLE), "users", NO_ROLE), { role: "admin" }));
    await assertFails(deleteDoc(doc(as(CREATOR_1), "users", CREATOR_1)));
    await assertFails(setDoc(doc(as(ADMIN), "users", CREATOR_1), { role: "admin" }));
    await assertFails(deleteDoc(doc(as(ADMIN), "users", CREATOR_1)));
    await assertFails(setDoc(doc(anonymous(), "users", "anyone"), { role: "admin" }));
  });
});

describe("questions の閲覧", () => {
  test("未ログインは読めない", async () => {
    await assertFails(getDoc(doc(anonymous(), "questions", "g1-0002")));
    await assertFails(getDocs(collection(anonymous(), "questions")));
  });

  test("ロール文書がないユーザーは、自分が作った問題でも読めない", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "questions", "g3-0001"), { createdBy: NO_ROLE, status: "draft" });
    });
    await assertFails(getDoc(doc(as(NO_ROLE), "questions", "g3-0001")));
    await assertFails(
      getDocs(query(collection(as(NO_ROLE), "questions"), where("createdBy", "==", NO_ROLE))),
    );
  });

  test("role が想定外の値のユーザーは、自分が作った問題でも読めない", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "questions", "g3-0002"), { createdBy: WEIRD_ROLE, status: "draft" });
    });
    await assertFails(getDoc(doc(as(WEIRD_ROLE), "questions", "g3-0002")));
  });

  test("制作者は、自分の問題（draft・published とも）を1件ずつ読める", async () => {
    await assertSucceeds(getDoc(doc(as(CREATOR_1), "questions", "g1-0001")));
    await assertSucceeds(getDoc(doc(as(CREATOR_1), "questions", "g1-0002")));
  });

  test("制作者は、他人の問題を読めない（draft・published とも。URL を直接開いても同じ）", async () => {
    await assertFails(getDoc(doc(as(CREATOR_1), "questions", "g2-0001")));
    await assertFails(getDoc(doc(as(CREATOR_1), "questions", "g2-0002")));
  });

  test("制作者の一覧は、createdBy が自分という条件があるときだけ読める", async () => {
    const db = as(CREATOR_1);
    const mine = await assertSucceeds(
      getDocs(query(collection(db, "questions"), where("createdBy", "==", CREATOR_1))),
    );
    if (mine.size !== 2) throw new Error(`自分の問題は2件のはずが ${mine.size} 件`);

    await assertFails(getDocs(collection(db, "questions")));
    await assertFails(getDocs(query(collection(db, "questions"), where("createdBy", "==", CREATOR_2))));
    await assertFails(getDocs(query(collection(db, "questions"), where("status", "==", "published"))));
  });

  test("集計（件数）にも同じ条件がかかる", async () => {
    const db = as(CREATOR_1);
    await assertSucceeds(
      getCountFromServer(query(collection(db, "questions"), where("createdBy", "==", CREATOR_1))),
    );
    await assertFails(getCountFromServer(collection(db, "questions")));
  });

  test("管理者は、全問題を1件ずつも、一覧でも読める", async () => {
    const db = as(ADMIN);
    await assertSucceeds(getDoc(doc(db, "questions", "g1-0001")));
    await assertSucceeds(getDoc(doc(db, "questions", "g2-0001")));
    const all = await assertSucceeds(getDocs(collection(db, "questions")));
    if (all.size !== 4) throw new Error(`全問題は4件のはずが ${all.size} 件`);
  });

  test("停止（ロール文書を消す）と、その直後から何も読めなくなる", async () => {
    await assertSucceeds(getDoc(doc(as(CREATOR_1), "questions", "g1-0001")));
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await deleteDoc(doc(ctx.firestore(), "users", CREATOR_1));
    });
    await assertFails(getDoc(doc(as(CREATOR_1), "questions", "g1-0001")));
    await assertFails(
      getDocs(query(collection(as(CREATOR_1), "questions"), where("createdBy", "==", CREATOR_1))),
    );
  });

  test("停止した管理者も、直後から何も読めなくなる", async () => {
    await assertSucceeds(getDocs(collection(as(ADMIN), "questions")));
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await deleteDoc(doc(ctx.firestore(), "users", ADMIN));
    });
    await assertFails(getDocs(collection(as(ADMIN), "questions")));
  });
});

describe("questions の書き込み（A1 ではすべて拒否）", () => {
  const newQuestion = (createdBy: string) => ({ createdBy, status: "draft" });

  test("制作者は、作成・更新・削除のどれもできない", async () => {
    const db = as(CREATOR_1);
    await assertFails(setDoc(doc(db, "questions", "g1-0003"), newQuestion(CREATOR_1)));
    await assertFails(updateDoc(doc(db, "questions", "g1-0001"), { status: "published" }));
    await assertFails(deleteDoc(doc(db, "questions", "g1-0001")));
  });

  test("管理者も、作成・更新・削除のどれもできない", async () => {
    const db = as(ADMIN);
    await assertFails(setDoc(doc(db, "questions", "g1-0003"), newQuestion(ADMIN)));
    await assertFails(updateDoc(doc(db, "questions", "g1-0002"), { status: "draft" }));
    await assertFails(deleteDoc(doc(db, "questions", "g1-0001")));
  });

  test("ロールがないユーザー・未ログインも書けない", async () => {
    await assertFails(setDoc(doc(as(NO_ROLE), "questions", "g1-0003"), newQuestion(NO_ROLE)));
    await assertFails(setDoc(doc(anonymous(), "questions", "g1-0003"), newQuestion("x")));
  });
});

describe("そのほかのコレクション", () => {
  test("書かれていないコレクションは、管理者でも読み書きできない", async () => {
    const db = as(ADMIN);
    await assertFails(getDocs(collection(db, "operation_logs")));
    await assertFails(setDoc(doc(db, "operation_logs", "x"), { action: "create" }));
    await assertFails(getDocs(collection(db, "genres")));
  });
});
