// Run once on the Sprite: node setup.mjs. Makes the index and loads the demo uncle. Safe to run again.
import { ensureIndex, embed, upsert, INDEX } from "./lib/pinecone.mjs"; import { save, load } from "./lib/store.mjs"; import { SEED } from "./seed-data.mjs"; import { squash } from "./lib/drift.mjs";
export async function setup() {
  const made = await ensureIndex(); const vecs = await embed(SEED.map((s) => s.text));
  const rows = SEED.map((s, i) => ({ id: s.id, values: vecs[i], metadata: { room: s.room, teller: squash(s.teller), story: s.story } }));
  for (let i = 1; ; i++) try { await upsert(rows); break; } catch (e) { if (i >= 12) throw e; await new Promise((r) => setTimeout(r, made === "created" ? 5000 : 1000)); } // a new index takes a moment
  const have = load(); for (const s of SEED) if (!have.has(s.id)) save(s);
  return `Index "${INDEX}" ${made}. ${SEED.length} demo tellings loaded.`;
}
if (process.argv[1]?.endsWith("setup.mjs")) console.log(await setup());
