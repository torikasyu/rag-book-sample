// サーバー(app/api/chat/route.ts)と画面(app/page.tsx)でやり取りするメッセージの型。

import type { UIMessage } from "ai";

/** 画面に表示する検索結果の1件。ベクトルそのものは送らない。 */
export type Hit = {
  /** 資料の番号。回答の [1] に対応する。 */
  no: number;
  path: string;
  location: string;
  score: number;
  text: string;
};

/** 回答の文章に加えて、検索結果(data-hits)を運べるメッセージ。 */
export type ChatMessage = UIMessage<never, { hits: { items: Hit[] } }>;
