// 長いテキストを、検索しやすい大きさのかたまり(チャンク)に分ける。

import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export type ChunkOptions = {
  size: number; // 1チャンクの最大文字数
  overlap: number; // 隣のチャンクと重ねる文字数
};

export const DEFAULT_CHUNK_OPTIONS: ChunkOptions = { size: 800, overlap: 100 };

/**
 * テキストをチャンクに分ける。
 *
 * separators は「どこで切るか」の優先順位。上から順に試し、
 * size に収まる切り方が見つかるまで、より細かい区切りに下りていく。
 * 既定値は英語向け(空白で単語を区切る)なので、日本語の句読点を指定している。
 */
export async function splitIntoChunks(
  text: string,
  options: ChunkOptions = DEFAULT_CHUNK_OPTIONS,
): Promise<string[]> {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: options.size,
    chunkOverlap: options.overlap,
    separators: [
      "\n\n", // 段落の切れ目
      "。\n", // 文末で改行しているところ
      "\n", // 行の切れ目
      "。", // 文の切れ目
      "、", // 読点
      "", // どうしても収まらなければ、文字単位で切る
    ],
  });
  const chunks = await splitter.splitText(text);
  return chunks
    // 区切りに使った「。」がチャンクの先頭に残るので、取り除く。
    .map((c) => c.replace(/^[。、\s]+/, "").trim())
    .filter((c) => c.length > 0);
}
