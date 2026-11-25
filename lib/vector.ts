// ベクトル(数値の配列)を扱う最小限の計算。
// ライブラリを使わずに書いてあるのは、類似度の計算が単純な掛け算と足し算だと分かるようにするため。

/** 内積: 同じ位置の数値どうしを掛けて、全部足す。 */
export function dot(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/** ベクトルの長さ。 */
export function norm(a: number[]): number {
  return Math.sqrt(dot(a, a));
}

/** 正規化: 向きはそのままで、長さを1にそろえる。 */
export function normalize(a: number[]): number[] {
  const length = norm(a);
  return a.map((x) => x / length);
}

/**
 * コサイン類似度: 2つのベクトルの向きがどれだけ近いか。
 * 1 に近いほど似ていて、0 に近いほど無関係。
 * 両方を正規化してあれば、内積がそのままコサイン類似度になる。
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  return dot(a, b) / (norm(a) * norm(b));
}
