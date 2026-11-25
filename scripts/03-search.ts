// ステップ3: 質問に意味が近いチャンクを、類似度の高い順に表示する。
// 実行: npm run step3 -- "質問文"
// 上位の件数を変える: npm run step3 -- "質問文" --k=5

import { openDb } from "../lib/db";
import { embedText } from "../lib/embed";
import { rankChunksByVector } from "../lib/search";

const args = process.argv.slice(2);
const kArg = args.find((a) => a.startsWith("--k="));
const k = kArg ? Number(kArg.slice(4)) : 3;
const query =
  args.find((a) => !a.startsWith("--")) ?? "雨漏りを防ぐにはどうすればよいか";

const db = openDb();

// 時間を2つに分けて測る: 質問をベクトルにする時間と、全件と比べる時間。
const t0 = performance.now();
const queryVector = await embedText(query, "RETRIEVAL_QUERY");
const t1 = performance.now();
const ranked = rankChunksByVector(db, queryVector);
const t2 = performance.now();

if (ranked.length === 0) {
  console.error("チャンクが1件もありません。先に npm run step2 を実行してください。");
  process.exit(1);
}

console.log(`質問: ${query}`);
console.log(`対象: ${ranked.length}件`);
console.log(
  `時間: 質問のベクトル化 ${(t1 - t0).toFixed(0)}ミリ秒、全件との比較 ${(t2 - t1).toFixed(1)}ミリ秒\n`,
);

const shown = ranked.slice(0, Math.max(k, 10));
shown.forEach((r, i) => {
  // 上位 k 件に印を付ける。RAG で LLM に渡すのは、この印の付いたチャンクだけ。
  const mark = i < k ? "★" : "  ";
  // 一覧で見やすいように、改行を空白にして先頭だけ表示する。
  const oneLine = r.text.replace(/\s+/g, " ");
  const text = oneLine.length > 90 ? oneLine.slice(0, 90) + "…" : oneLine;
  console.log(
    `${mark} ${String(i + 1).padStart(2)}位  ${r.score.toFixed(3)}  [${r.path} ${r.location}]`,
  );
  console.log(`         ${text}`);
});

console.log(`\n★ が上位${k}件。次のステップ以降、この${k}件を LLM に渡す。`);
