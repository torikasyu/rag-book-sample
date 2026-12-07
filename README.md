# RAGのしくみ - Naive RAGを実装して理解する

RAG(検索拡張生成)を、小さな部品から順に組み立てて理解するためのサンプルです。
PDF を取り込み、質問に近い部分を検索し、LLM に渡して出典つきで答えるところまでを、ローカルの PC だけで動かせます。

- **発表スライド**: https://torikasyu.github.io/rag-book-sample/slides/
- **解説資料**: [docs/](docs/) にステップごとの Markdown があります。

## 特徴

- ベクトルDBの製品を使わず、SQLite の普通のテーブルと数行の計算で検索を実装しています。
- ステップ0から6まで、1つずつ動かして確かめられます。
- 題材は、国土交通省「公共建築工事標準仕様書(建築工事編)令和7年版」(330ページ)です。

## 必要なもの

| もの | 用途 |
|---|---|
| Node.js 24 以上 | スクリプトと Web 画面の実行 |
| Gemini の API キー | 回答の生成と、文章のベクトル変換 |

## 動かすまでの手順

### 1. パッケージを入れる

```bash
npm install
```

### 2. API キーを設定する

[Google AI Studio](https://aistudio.google.com/apikey) で API キーを発行し、プロジェクトの直下に `.env.local` を作って次の1行を書きます。

```
GOOGLE_GENERATIVE_AI_API_KEY=ここにキーを貼る
```

`.env.local` は Git の管理対象から外してあります。次のコマンドで、Gemini から返事が返れば設定は完了です。

```bash
npm run step0
```

### 3. 題材の PDF を置く

PDF はリポジトリに含めていません。国土交通省のサイトから取得して、`data/` に置きます。

```bash
mkdir -p data
```

```bash
curl -L -o data/kokyo-kenchiku-hyojun-shiyosho-r7.pdf https://www.mlit.go.jp/gobuild/content/001888816.pdf
```

掲載ページは https://www.mlit.go.jp/gobuild/kenchiku_hyoushi.html です。

### 4. PDF を取り込む

```bash
npm run step4
```

PDF をチャンクに分けてベクトルにし、`rag.db` に614件を保存します。有料の枠では約30秒、無料枠では1分あたりの上限があるため数分かかります。

### 5. Web 画面を開く

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開き、仕様書について質問します。回答には出典の番号が付き、検索で選ばれた5件とページ番号を確認できます。

## ステップごとのコマンド

| コマンド | 内容 | 解説資料 |
|---|---|---|
| `npm run step0` | Gemini を呼べることを確かめる | [00-準備](docs/00-準備.md) |
| `npm run step1` | 文章をベクトルにし、類似度を比べる | [01-埋め込み](docs/01-埋め込み.md) |
| `npm run step2` | 手書きの8文を SQLite に保存する | [02-保存](docs/02-保存.md) |
| `npm run step3 -- "質問"` | 質問に近いチャンクを検索する | [03-検索](docs/03-検索.md) |
| `npm run step4` | PDF を取り込む | [04-取り込み](docs/04-取り込み.md) |
| `npm run step5 -- "質問"` | 検索した資料を LLM に渡して答える | [05-回答生成](docs/05-回答生成.md) |
| `npm run dev` | Web 画面を起動する | [06-Web画面](docs/06-Web画面.md) |

`npm run step2` と `npm run step4` は、実行するたびに `rag.db` の中身を消して入れ直します。`step2` を実行すると PDF の取り込み結果が消えるので、そのあとは `step4` をやり直してください。

## フォルダ構成

| フォルダ | 内容 |
|---|---|
| `docs/` | 解説資料(ステップごとに1ファイル) |
| `scripts/` | ステップ0〜5の学習用スクリプト |
| `lib/` | スクリプトと Web 画面で共有する部品(埋め込み、DB、検索、回答生成) |
| `app/` | Next.js のチャット画面と API |
| `slides/` | 発表スライドのソースと、再生用の HTML |
| `data/` | 題材の PDF を置く場所(Git 管理外) |

全体の計画と、使っている技術の一覧は [PLAN.md](PLAN.md) にあります。

## 使っている技術

| 役割 | 使うもの |
|---|---|
| 回答生成、埋め込み | Google Gemini(AI SDK の `@ai-sdk/google` 経由)。埋め込みは768次元 |
| PDF のテキスト抽出 | `unpdf` |
| チャンク分割 | `@langchain/textsplitters`(最大800文字、重なり最大100文字) |
| 保存 | SQLite(Node.js 標準の `node:sqlite`) |
| 類似度の計算 | 自前の JavaScript(全件との内積) |
| Web 画面 | Next.js、AI SDK |

## 注意

- これは仕組みを学ぶためのサンプルです。表の数値を読み違える例があり、回答はそのまま使わず、出典のページで確かめてください。
- 題材の PDF を利用するときは、[国土交通省ホームページの利用ルール](https://www.mlit.go.jp/link.html)を確認してください。
