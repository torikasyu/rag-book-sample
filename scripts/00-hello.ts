// ステップ0: Gemini に一言送って、返事が返ることを確かめる。
// 実行: npm run step0

import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { CHAT_MODEL } from "../lib/config";

if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  console.error(
    "APIキーが見つかりません。.env.local に GOOGLE_GENERATIVE_AI_API_KEY を設定してください。",
  );
  process.exit(1);
}

const prompt = "RAGとは何かを、建築の現場監督に向けて2文で説明してください。";

console.log("モデル:", CHAT_MODEL);
console.log("質問  :", prompt);

try {
  const result = await generateText({
    model: google(CHAT_MODEL),
    prompt,
  });
  console.log("回答  :", result.text);
} catch (error) {
  // AI SDK のエラーは非常に長いので、原因が分かる1行だけ表示する。
  const message = error instanceof Error ? error.message : String(error);
  console.error("エラー:", message);
  console.error("対処は docs/00-準備.md の「うまくいかないとき」を参照してください。");
  process.exit(1);
}
