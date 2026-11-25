// ステップ5: 質問に対して、検索したチャンクを根拠に Gemini が答える(RAG の完成形)。
//
// 実行例:
//   npm run step5 -- "埋戻しは何mmごとに締め固めますか"
//   npm run step5 -- "質問" --k=8          LLM に渡すチャンクの数を変える
//   npm run step5 -- "質問" --show-prompt  LLM に渡した文章をすべて表示する
//   npm run step5 -- "質問" --no-rag       検索を使わず、LLM だけに答えさせる(比較用)

import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { CHAT_MODEL } from "../lib/config";
import { openDb } from "../lib/db";
import { buildPrompt, SYSTEM_PROMPT } from "../lib/rag";
import { searchChunks } from "../lib/search";

const args = process.argv.slice(2);
const kArg = args.find((a) => a.startsWith("--k="));
const k = kArg ? Number(kArg.slice(4)) : 5;
const showPrompt = args.includes("--show-prompt");
const noRag = args.includes("--no-rag");
const question =
  args.find((a) => !a.startsWith("--")) ?? "埋戻しは何mmごとに締め固めますか";

console.log(`質問: ${question}\n`);

// ---- 比較用: 検索を使わず、質問だけを LLM に渡す ----

if (noRag) {
  const result = await generateText({ model: google(CHAT_MODEL), prompt: question });
  console.log("■ 回答(検索なし。LLM が元から持っている知識だけ)");
  console.log(result.text);
  process.exit(0);
}

// ---- 1. 検索する(ステップ3と同じ) ----

const db = openDb();
const results = await searchChunks(db, question, k);

console.log(`■ 検索結果(上位${k}件を LLM に渡す)`);
results.forEach((r, i) => {
  const head = r.text.replace(/\s+/g, " ").slice(0, 50);
  console.log(`[${i + 1}] ${r.score.toFixed(3)}  ${r.location}  ${head}…`);
});

// ---- 2. プロンプトを組み立てる ----

const prompt = buildPrompt(question, results);

console.log(`\n■ プロンプト(指示 ${SYSTEM_PROMPT.length}文字 + 資料と質問 ${prompt.length}文字)`);
if (showPrompt) {
  console.log("----- 指示 -----");
  console.log(SYSTEM_PROMPT);
  console.log("----- 資料と質問 -----");
  console.log(prompt);
  console.log("----- ここまで -----");
} else {
  console.log("(--show-prompt を付けると、全文を表示する)");
}

// ---- 3. LLM に答えさせる(ステップ0と同じ generateText) ----

const result = await generateText({
  model: google(CHAT_MODEL),
  system: SYSTEM_PROMPT,
  prompt,
});

console.log("\n■ 回答");
console.log(result.text);

console.log("\n■ 出典");
results.forEach((r, i) => console.log(`[${i + 1}] ${r.path} ${r.location}`));
