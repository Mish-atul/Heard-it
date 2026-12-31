// Plain code decides what changed between tellings. The model only points at the words.
const WORDS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const BIG = { hundred: 100, thousand: 1e3, lakh: 1e5, million: 1e6, crore: 1e7 };
export const squash = (s) => String(s ?? "").toLowerCase().normalize("NFKC").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
/** Every number a piece of text really contains, in digits or words. */
export function numbersIn(text) {
  const out = []; const t = squash(text);
  for (const m of t.matchAll(/\d[\d,]*(?:\.\d+)?/g)) out.push(Number(m[0].replaceAll(",", "")));
  let total = 0, cur = 0, open = false;
  const close = () => { if (open) out.push(total + cur); total = cur = 0; open = false; };
  for (const w of t.split(/[^a-z']+/)) {
    if (w in WORDS) { if (open && cur % 10 !== 0) close(); cur += WORDS[w]; open = true; }
    else if (w in BIG && open) { cur = (cur || 1) * BIG[w]; if (BIG[w] >= 1000) { total += cur; cur = 0; } }
    else if (w === "half") { close(); out.push(0.5); }
    else if (w !== "and") close();
  }
  close(); return out;
}
/** Keep only facts whose quote is really in the text, and whose number is really in the quote. */
export function keepReal(facts, text) {
  const t = squash(text); const seen = new Set();
  return (facts ?? []).filter((f) => {
    if (!f?.key || !f.quote || !t.includes(squash(f.quote)) || seen.has(f.key)) return false;
    if (typeof f.value === "number" && !numbersIn(f.quote).includes(f.value)) return false;
    seen.add(f.key); return true;
  }).map((f) => ({ key: f.key, label: f.label || f.key.replaceAll("_", " "), value: typeof f.value === "number" ? f.value : null, unit: squash(f.unit), quote: String(f.quote) }));
}
const UNIT = { kg: ["g", 1000], kilo: ["g", 1000], kilos: ["g", 1000], kilogram: ["g", 1000], kilograms: ["g", 1000], g: ["g", 1], gram: ["g", 1], grams: ["g", 1], minute: ["s", 60], minutes: ["s", 60], min: ["s", 60], mins: ["s", 60], hour: ["s", 3600], hours: ["s", 3600], hr: ["s", 3600], hrs: ["s", 3600], day: ["s", 86400], days: ["s", 86400], second: ["s", 1], seconds: ["s", 1], m: ["m", 1], metre: ["m", 1], metres: ["m", 1], meter: ["m", 1], meters: ["m", 1], km: ["m", 1000], cm: ["m", 0.01], foot: ["m", 0.3048], feet: ["m", 0.3048], ft: ["m", 0.3048], inch: ["m", 0.0254], inches: ["m", 0.0254] };
const same = (f) => { const u = UNIT[f.unit]; return u ? [u[0], f.value * u[1]] : [f.unit, f.value]; };
/** What changed since an earlier telling. `times` is how many times bigger the number is now. */
export function compare(before, now) {
  const out = [];
  for (const b of now) {
    const a = before.find((x) => x.key === b.key); if (!a) continue;
    if (a.value !== null && b.value !== null) {
      const [ua, va] = same(a), [ub, vb] = same(b);
      if (ua === ub && va !== vb && va > 0) out.push({ key: b.key, label: b.label, from: a.quote, to: b.quote, times: Math.round((vb / va) * 10) / 10 });
    } else if (a.value === null && b.value === null && squash(a.quote) !== squash(b.quote)) out.push({ key: b.key, label: b.label, from: a.quote, to: b.quote, times: null });
  }
  return out.sort((x, y) => (y.times ?? 0) - (x.times ?? 0));
}

const COMMON = new Set("the and but for was were with that this from had have has his her him she they them our out into you your just when who what not one all are ever did tell told about then there been over off its it's than too very some any got get went".split(" "));
/** Meaningful words two tellings share. Shows how little the wording had to do with the match. */
export function sharedWords(a, b) { const w = (t) => new Set(squash(t).split(/[^\p{L}\p{M}\p{N}']+/u).filter((x) => x.length > 2 && !COMMON.has(x))); const B = w(b); return [...w(a)].filter((x) => B.has(x)); }
/** How big one detail was in each telling, compared with the first time it was mentioned. */
export function sizes(tellings, key) { let first; return tellings.map((t) => { const f = t.facts.find((x) => x.key === key && x.value !== null); if (!f) return null; first ??= f; return f === first ? { quote: f.quote, times: 1 } : { quote: f.quote, times: compare([first], [f])[0]?.times ?? 1 }; }); }

/** The detail that grew the most across these tellings. A size beats a length of time: a bigger fish is funnier than a longer afternoon. */
export function grower(tellings) {
  const facts = tellings.flatMap((t) => t.facts).filter((f) => f.value > 0); let best = null;
  for (const key of new Set(facts.map((f) => f.key))) {
    const list = facts.filter((f) => f.key === key), times = compare([list[0]], [list.at(-1)])[0]?.times ?? 1;
    const rank = (same(list[0])[0] === "s" ? 0 : 1000) + times;
    if (times > 1 && (!best || rank > best.rank)) best = { key, rank };
  }
  return best?.key ?? null;
}
// Rough, well-known sizes, in grams, seconds and metres.
const THINGS = { g: [["a house cat", 5e3], ["a lion", 1.9e5], ["a grand piano", 4.5e5], ["a small car", 1e6], ["an elephant", 5e6], ["a blue whale", 1.3e8]], s: [["a film", 7200], ["a night's sleep", 28800], ["a whole day", 86400], ["a week", 604800], ["a month", 2592000]], m: [["a cricket pitch", 20], ["a football pitch", 105], ["the Eiffel Tower", 330], ["Everest", 8849]] };
const VERB = { g: "outweighs", s: "lasts longer than", m: "is longer than" };
const neat = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return n < 10 ? Math.round(n * 2) / 2 : Math.round(n / p) * p; };
/** Gill's forecast: the size of the next exaggeration, if it keeps growing at the rate it has so far. Plain arithmetic, no model. */
export function forecast(tellings, key) {
  const list = key ? tellings.flatMap((t) => t.facts.filter((f) => f.key === key && f.value > 0)) : []; if (list.length < 2) return null;
  const [unit, first] = same(list[0]), [unit2, last] = same(list.at(-1)); if (unit !== unit2 || last <= first) return null;
  const rate = Math.min(4, (last / first) ** (1 / (list.length - 1))), said = list.at(-1), value = neat(said.value * rate);
  const beyond = (THINGS[unit] ?? []).map(([what, size]) => ({ what, verb: VERB[unit], tellings: Math.ceil(Math.log(size / last) / Math.log(rate)) })).find((b) => b.tellings >= 2) ?? null;
  return { key, label: said.label, quote: `${value} ${said.unit}`.trim(), value, beyond };
}
