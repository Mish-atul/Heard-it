import { call } from "./gateway.mjs";
export const INDEX = process.env.PINECONE_INDEX ?? "heard-it";
const MODEL = "llama-text-embed-v2", DIM = 1024;
const v = { headers: { "x-pinecone-api-version": "2025-10" } };
const seen = new Map(); // one text, already embedded: the front-page demo asks for the same few all day
export async function embed(texts, kind = "passage") {
  const id = kind + "\0" + texts[0]; if (texts.length === 1 && seen.has(id)) return [seen.get(id)];
  const r = await call("pinecone", "/embed", { model: MODEL, parameters: { input_type: kind, truncate: "END" }, inputs: texts.map((text) => ({ text })) }, v);
  const out = r.data.map((d) => d.values);
  if (texts.length === 1) { seen.set(id, out[0]); if (seen.size > 300) seen.delete(seen.keys().next().value); }
  return out;
}
export const upsert = (vectors) => call("pinecone", `/indexes/${INDEX}/vectors/upsert`, { vectors, namespace: "tellings" }, v);
export async function nearest(vector, { rooms, teller, topK = 8 }) {
  const filter = { room: { $in: rooms }, ...(teller ? { teller: { $eq: teller } } : {}) };
  const r = await call("pinecone", `/indexes/${INDEX}/query`, { vector, topK, namespace: "tellings", includeMetadata: true, filter }, v);
  return (r.matches ?? []).map((m) => ({ id: m.id, score: m.score, ...m.metadata }));
}
export async function ensureIndex() {
  const { indexes = [] } = await call("pinecone", "/indexes", undefined, { ...v, method: "GET" });
  if (indexes.some((i) => i.name === INDEX)) return "exists";
  await call("pinecone", "/indexes", { name: INDEX, vector_type: "dense", dimension: DIM, metric: "cosine", spec: { serverless: { cloud: "aws", region: "us-east-1" } }, deletion_protection: "disabled" }, v);
  return "created";
}
