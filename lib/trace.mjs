// Gill's detective work. He is given what was originally said and a pile of retellings, shuffled, with no names,
// no times and no order. He works out who heard it from whom.
//
// This is how scholars trace old manuscripts back to each other by their copying mistakes: a mistake that turns up
// in two copies means one came from the other, or both came from a third. No model is asked. It is counting,
// Pinecone's measure of how close two versions are in meaning, and a search over every possible family tree.
import { squash } from "./drift.mjs";
const DULL = new Set("a an the and or but so then than that this these those it its is was were are be been being am i me my we our us you your he him his she her they them their of in on at to for with from by as into onto over under up down out off about after before while when where who whom which what there here just very really even also still some any all not no yes did do does done had has have having would could should can will got get gets went go goes going said says say told tell well oh hey".split(" "));
const stem = (w) => w.replace(/'s$/, "").replace(/(ing|edly|ed|ies|es|s)$/, (m, _, at) => (at >= 3 ? "" : m));
export const features = (text) => new Set(squash(text).split(/[^\p{L}\p{M}\p{N}']+/u).filter((w) => w.length > 1 && !DULL.has(w)).map(stem));
const minus = (a, b) => [...a].filter((x) => !b.has(x));

/** How each version differs from what was really said: "+word" was added, "-word" was lost. */
export function mistakes(original, versions) {
  const o = features(original);
  return versions.map((v) => { const f = features(v); return new Set([...minus(f, o).map((x) => "+" + x), ...minus(o, f).map((x) => "-" + x)]); });
}
export const WEIGHTS = { lost: 0.3, fresh: 1, far: 2 };
/**
 * cost[p][c]: how unlikely it is that version c was made from version p. p = 0 is the original.
 * A version pays for every mistake its parent cannot explain, and a little for each of the parent's mistakes it lost.
 */
export function costs(original, versions, near = () => 0, w = WEIGHTS) {
  const m = [new Set(), ...mistakes(original, versions)], n = m.length, cost = [];
  for (let p = 0; p < n; p++) { cost.push([]); for (let c = 0; c < n; c++) cost[p][c] = p === c || c === 0 ? Infinity : w.lost * minus(m[p], m[c]).length + w.fresh * minus(m[c], m[p]).length + w.far * (1 - near(p, c)); }
  return cost;
}
/** Tries the ways the retellings could be connected and returns the cheapest few, best first. Six retellings can be connected in 46,656 ways. Hopeless branches are dropped early. */
export function bestTrees(cost, keep = 40) {
  const n = cost.length, parent = new Array(n).fill(0), top = [];
  const loops = () => { for (let i = 1; i < n; i++) { let x = i, steps = 0; while (x) { x = parent[x]; if (++steps > n) return true; } } return false; };
  const worst = () => (top.length < keep ? Infinity : top.at(-1).total);
  (function walk(c, total) {
    if (c === n) { if (loops()) return; top.push({ total, parent: [...parent] }); top.sort((x, y) => x.total - y.total); if (top.length > keep) top.pop(); return; }
    for (let p = 0; p < n; p++) if (p !== c && total + cost[p][c] < worst()) { parent[c] = p; walk(c + 1, total + cost[p][c]); }
  })(1, 0);
  return top;
}
/** The words this person added to what they heard, in the order they said them. That is their fingerprint. */
export function fingerprint(heard, said) { const h = features(heard); return squash(said).split(/[^\p{L}\p{M}\p{N}']+/u).filter((w) => w.length > 1 && !DULL.has(w) && !h.has(stem(w))).join(" "); }
/** One culprit per version. score[v][k] is how much version v sounds like relative k. Tries every pairing. */
export function assign(score) {
  const n = score.length, k = score[0].length; let best = { total: -Infinity }; const used = new Array(k).fill(false), pick = [];
  (function walk(v, total) { if (v === n) { if (total > best.total) best = { total, pick: [...pick] }; return; } for (let i = 0; i < k; i++) if (!used[i]) { used[i] = true; pick[v] = i; walk(v + 1, total + score[v][i]); used[i] = false; } })(0, 0);
  return { pick: best.pick, total: best.total };
}
/**
 * Two clues, weighed together: which tree explains the copied mistakes, and does each change sound like somebody in this family?
 * habit[p][c][k]: how much "what c added to p" sounds like relative k. A change that sounds like nobody is a sign of a wrong turn.
 */
export const HABIT = 30;
export function verdict(cost, habit, weight = HABIT) {
  let best = { total: Infinity };
  for (const t of bestTrees(cost)) { const rows = t.parent.slice(1).map((p, i) => habit[p][i + 1]), a = assign(rows), total = t.total - weight * a.total; if (total < best.total) best = { total, parent: t.parent, pick: a.pick, sure: rows.map((r, i) => r[a.pick[i]]) }; }
  return best;
}
export const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] ** 2; y += b[i] ** 2; } return d / (Math.sqrt(x * y) || 1); };
