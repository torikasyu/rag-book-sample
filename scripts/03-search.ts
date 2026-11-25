// ステップ3: 質問に意味が近いチャンクを、類似度の高い順に表示する。
// 実行: npm run step3 -- "質問文"
// 上位の件数を変える: npm run step3 -- "質問文" --k=5

import { openDb } from "../lib/db";
import { rankChunks } from "../lib/search";

const args = process.argv.slice(2);
const kArg = args.find((a) => a.startsWith("--k="));
const k = kArg ? Number(kArg.slice(4)) : 3;
const query =
  args.find((a) => !a.startsWith("--")) ?? "雨漏りを防ぐにはどうすればよいか";

const db = openDb();

const started = Date.now();
const ranked = await rankChunks(db, query);
const elapsed = Date.now() - started;

if (ranked.length === 0) {
  console.error("チャンクが1件もありません。先に npm run step2 を実行してください。");
  process.exit(1);
}

console.log(`質問: ${query}`);
console.log(`対象: ${ranked.length}件(検索にかかった時間 ${elapsed}ミリ秒)\n`);

const shown = ranked.slice(0, Math.max(k, 10));
shown.forEach((r, i) => {
  // 上位 k 件に印を付ける。RAG で LLM に渡すのは、この印の付いたチャンクだけ。
  const mark = i < k ? "★" : "  ";
  const text = r.text.length > 60 ? r.text.slice(0, 60) + "…" : r.text;
  console.log(
    `${mark} ${String(i + 1).padStart(2)}位  ${r.score.toFixed(3)}  [${r.path} ${r.location}]`,
  );
  console.log(`         ${text}`);
});

console.log(`\n★ が上位${k}件。次のステップ以降、この${k}件を LLM に渡す。`);
