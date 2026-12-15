import { createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";

/** Lossless server-side numerical receipts. Never round a model state or lock. */
export type NbaFloat64Block = {
  encoding: "gzip-float64-le-v1";
  shape: number[];
  sha256: string;
  data: string;
};

function elements(shape: readonly number[]): number {
  if (shape.length < 1 || shape.length > 2 || shape.some(n => !Number.isSafeInteger(n) || n <= 0)) {
    throw new Error("Invalid NBA native numerical dimensions");
  }
  const count = shape.reduce((a, b) => a * b, 1);
  if (count > 100000) throw new Error("NBA native numerical block exceeds its bound");
  return count;
}

export function encodeNbaFloat64(values: ArrayLike<number>, shape: number[]): NbaFloat64Block {
  const count = elements(shape);
  if (values.length !== count) throw new Error("NBA native numerical length differs");
  const raw = Buffer.alloc(count * 8);
  for (let i = 0; i < count; i++) {
    if (!Number.isFinite(values[i])) throw new Error("NBA native numerical value is not finite");
    raw.writeDoubleLE(values[i], i * 8);
  }
  return { encoding: "gzip-float64-le-v1", shape: [...shape],
    sha256: createHash("sha256").update(raw).digest("hex"),
    data: gzipSync(raw, { level: 9 }).toString("base64") };
}

export function decodeNbaFloat64(block: NbaFloat64Block, expectedShape: readonly number[]): Float64Array {
  const count = elements(expectedShape);
  if (!block || block.encoding !== "gzip-float64-le-v1" ||
      JSON.stringify(block.shape) !== JSON.stringify(expectedShape) ||
      typeof block.data !== "string" || block.data.length > 1100000 ||
      !/^[a-f0-9]{64}$/.test(block.sha256)) throw new Error("Invalid NBA native numerical encoding");
  const packed = Buffer.from(block.data, "base64");
  if (packed.toString("base64") !== block.data) throw new Error("NBA native base64 receipt differs");
  const raw = gunzipSync(packed, { maxOutputLength: count * 8 + 1 });
  if (raw.length !== count * 8 || createHash("sha256").update(raw).digest("hex") !== block.sha256) {
    throw new Error("NBA native numerical checksum differs");
  }
  const result = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    result[i] = raw.readDoubleLE(i * 8);
    if (!Number.isFinite(result[i])) throw new Error("NBA native decoded value is not finite");
  }
  return result;
}

export function decodeNbaNativeFrozen<T>(artifact: { encoding: string; sha256: string; body: string }): T {
  if (artifact.encoding !== "canonical-json-sha256-v1" ||
      createHash("sha256").update(artifact.body).digest("hex") !== artifact.sha256) {
    throw new Error("NBA native frozen artifact checksum differs");
  }
  return JSON.parse(artifact.body) as T;
}

export function nbaNativeLogSum(values: ArrayLike<number>): number {
  let max = -Infinity;
  for (let i = 0; i < values.length; i++) max = Math.max(max, values[i]);
  if (!Number.isFinite(max)) throw new Error("NBA native posterior has no finite mass");
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += Math.exp(values[i] - max);
  return max + Math.log(sum);
}
