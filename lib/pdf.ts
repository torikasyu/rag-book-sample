// PDF からページごとにテキストを取り出す。

import { readFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";

export type Page = {
  page: number; // PDF のページ番号(1始まり。PDFビューアで開くときの番号)
  raw: string; // 取り出したままのテキスト
  text: string; // フッターを取り除いたテキスト
};

// 標準仕様書の全ページの末尾に入っているフッター(文書名+発行者+紙面のページ番号)。
// 本文ではないので、チャンクに混ざらないように取り除く。
// 別のPDFを取り込むときは、そのPDFのフッターに合わせて書き換える。
const FOOTER = /公共建築工事標準仕様書（建築工事編）令和７年版国土交通省大臣官房官庁営繕部\s*\d*\s*$/;

/** PDF の全ページのテキストを取り出す。 */
export async function extractPages(pdfPath: string): Promise<Page[]> {
  const data = new Uint8Array(await readFile(pdfPath));
  const pdf = await getDocumentProxy(data);
  // mergePages: false にすると、ページごとの配列で返る。
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map((raw, i) => ({
    page: i + 1,
    raw,
    text: raw.replace(FOOTER, "").trim(),
  }));
}
