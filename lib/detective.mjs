// Gill takes a case. Everything he knows comes from the private evidence service: the original and a shuffled pile.
import { embed, soundsLike } from "./pinecone.mjs"; import { FAMILY, IDS } from "./family.mjs"; import { cosine, costs, fingerprint, mistakes, verdict } from "./trace.mjs"; import { numbersIn } from "./drift.mjs";
const HOME = () => (process.env.EVIDENCE_URL ?? "http://evidence--the-family.sprite.internal").replace(/\/$/, "");
async function family(path, body) {
  for (let i = 1; ; i++) try { const r = await fetch(HOME() + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(i === 1 ? 8000 : 20000) }); return { status: r.status, ...(await r.json()) }; } catch (e) { if (i >= 3) throw new Error(`The family's computer did not answer: ${e.message}`); await new Promise((r) => setTimeout(r, 1000)); }
}
const round = (x) => Math.round(x * 1000) / 1000;
export async function solve({ original, versions }) {
  const texts = [original, ...versions.map((v) => v.text)], n = texts.length, all = await embed(texts), near = all.map((a) => all.map((b) => round(cosine(a, b))));
  // For every possible phone call p -> c: what did c add, and who in the family does that sound like? Pinecone answers.
  const prints = texts.map((heard, p) => texts.map((said, c) => (c === 0 || p === c ? null : fingerprint(heard, said) || said))), unique = [...new Set(prints.flat().filter(Boolean))];
  const vectors = await embed(unique, "query"), sounds = new Map(await Promise.all(unique.map(async (t, i) => [t, await soundsLike(vectors[i])])));
  // One extra clue is plain arithmetic: did a number grow?
  const grew = (p, c) => Math.max(0, ...numbersIn(texts[c])) > Math.max(1, ...numbersIn(texts[p]));
  const habit = prints.map((row, p) => row.map((t, c) => t && IDS.map((who) => round((sounds.get(t)[who] ?? 0) + (who === "bala" && grew(p, c) ? 0.15 : 0)))));
  const v = verdict(costs(original, texts.slice(1), (p, c) => near[p][c]), habit), m = mistakes(original, texts.slice(1)), tag = (i) => (i ? versions[i - 1].tag : null);
  return { versions: versions.map((x, i) => { const p = v.parent[i + 1]; return { ...x, from: tag(p), who: IDS[v.pick[i]], sure: v.sure[i], print: prints[p][i + 1], kept: p ? [...m[i]].filter((w) => w[0] === "+" && m[p - 1].has(w)).map((w) => w.slice(1)) : [] }; }), near, habit };
}
export async function takeCase(id) {
  const e = await family(`/evidence/${id}`); if (!e.versions) throw Object.assign(new Error("Gill can't find that evening."), { status: 404 });
  const s = await solve(e), answer = Object.fromEntries(s.versions.map((v) => [v.tag, { who: v.who, from: v.from }]));
  const r = await family(`/evidence/${id}/answer`, { answer }), locked = r.status === 409 ? r.answered : answer; // he only gets one go
  const versions = s.versions.map((v) => ({ ...v, ...locked[v.tag], truth: r.truth[v.tag], name: FAMILY[locked[v.tag].who].name }));
  return { original: e.original, versions, links: versions.filter((v) => v.from === v.truth.from).length, names: versions.filter((v) => v.who === v.truth.who).length, of: versions.length, near: s.near, habit: s.habit };
}
