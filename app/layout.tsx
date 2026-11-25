import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "研修用RAG",
  description: "公共建築工事標準仕様書に質問できる、研修用のRAGチャット",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
