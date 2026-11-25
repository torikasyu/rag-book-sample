// チャット画面から呼ばれる API。ステップ5(scripts/05-ask.ts)と同じ処理を、サーバーで行う。
//
//   1. 画面から届いた質問を取り出す
//   2. 検索する                     … lib/search.ts(ステップ3)
//   3. 検索結果を画面に送る
//   4. プロンプトを組み立てる        … lib/rag.ts(ステップ5)
//   5. LLM の回答を、できた分から画面に送る(ストリーミング)

import { google } from "@ai-sdk/google";
import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";
import type { ChatMessage, Hit } from "../../../lib/chat-types";
import { CHAT_MODEL } from "../../../lib/config";
import { openDb } from "../../../lib/db";
import { buildPrompt, SYSTEM_PROMPT } from "../../../lib/rag";
import { searchChunks } from "../../../lib/search";

/** LLM に渡すチャンクの数。 */
const TOP_K = 5;

export async function POST(req: Request) {
  const { messages }: { messages: ChatMessage[] } = await req.json();

  // 1. 最後のメッセージ(いま送られた質問)の文章を取り出す。
  //    それまでの会話は使わない。1問ごとに、検索からやり直す。
  const question = (messages.at(-1)?.parts ?? [])
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();

  const stream = createUIMessageStream<ChatMessage>({
    execute: async ({ writer }) => {
      writer.write({ type: "start" });

      // 2. 検索する。
      const db = openDb();
      const results = await searchChunks(db, question, TOP_K);
      db.close();

      // 3. 検索結果を、回答より先に画面へ送る。
      const items: Hit[] = results.map((r, i) => ({
        no: i + 1,
        path: r.path,
        location: r.location,
        score: r.score,
        text: r.text,
      }));
      writer.write({ type: "data-hits", data: { items } });

      // 4〜5. プロンプトを組み立て、LLM の回答を流す。
      const result = streamText({
        model: google(CHAT_MODEL),
        system: SYSTEM_PROMPT,
        prompt: buildPrompt(question, results),
      });
      writer.merge(toUIMessageStream({ stream: result.stream, sendStart: false }));
    },
    // 途中で失敗したとき、画面に表示する文言。
    onError: (error) => (error instanceof Error ? error.message : String(error)),
  });

  return createUIMessageStreamResponse({ stream });
}
