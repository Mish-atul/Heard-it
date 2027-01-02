// A local stand-in for the Sprites gateway with fake Pinecone and Gemini. Good for testing our code. It says nothing about how well the real models match stories.
import { createServer } from "node:http";
const STOP = new Set("a an the and or but so we i it was were is in on of to for at my our me with that this he she they his her had have as by into out up while you your just if ever did tell about be not".split(" "));
const words = (s) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(ing|ed|s)$/, ""));
function vec(text) { const v = new Array(1024).fill(0); for (const w of words(text)) { let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) >>> 0; v[h % 1024] += 1; } const n = Math.hypot(...v) || 1; return v.map((x) => x / n); }
const FAKE_RELATIVES = { "Uncle Bala": (t) => t.replace(/\b(a|one|two|three|my)\b/i, "forty") + " It weighed ninety kilos.", "Auntie Meena": (t) => t + " And there is an engagement, the wedding hall is booked.", "Grandma": (t) => t.replace(/\b(boat|cat|bus|scooter|cake)s?\b/i, "goat") + " A goat, I tell you.", "Cousin Dev": (t) => t + " Luckily Dev was there and Dev saved everyone.", "Mrs. Pinto next door": (t) => t + " Then the police van and an ambulance came.", "Raju": (t) => t + " And somebody dropped the biryani." };
function fakeModel(user, j) {
  const relative = /^You are ([^,]+), /.exec(j?.systemInstruction?.parts?.[0]?.text ?? "")?.[1];
  if (FAKE_RELATIVES[relative]) { const t = JSON.parse(user.match(/<data>(.*)<\/data>/s)[1]).heard; return { ok: true, retelling: FAKE_RELATIVES[relative](t) }; }
  if (!user.includes('kind="NEW"')) return { line: "Practice line from the fake model." }; // the night shift
  const [o, n] = [...user.matchAll(/<data kind="(?:OLD|NEW)">(.*?)<\/data>/gs)].map((m) => JSON.parse(m[1])); const now = words(n.text); let best = null, pairs = [];
  for (const s of o) { const w = [...new Set(now.filter((x) => words(s.first + " " + s.latest).includes(x)))]; if (w.length > pairs.length) { best = s; pairs = w; } }
  const raw = (t, w) => t.match(new RegExp(`\\b${w}\\w*`, "i"))?.[0] ?? ""; const facts = []; const add = (key, label, re) => { const m = n.text.match(re); if (m) facts.push({ key, label, value: Number(m[1]), unit: m[2], quote: m[0] }); };
  add("fish_weight", "the fish", /(\d+) (kg)/i); add("fight_time", "the fight", /(\d+) (minutes?|hours?)/i); add("scooters", "scooters", /(\d+) (scooters)/i);
  return { title: "A story", match: pairs.length >= 3 ? best.id : null, shared: pairs.slice(0, 4).map((w) => ({ old: raw(o.length ? best.first : "", w) || raw(best.latest, w), now: raw(n.text, w) })), facts, heckle: "Oh, this one again." };
}
export function startFake({ model = fakeModel, port = 0 } = {}) {
  const store = new Map(), habits = new Map(), calls = []; let hasIndex = false;
  const srv = createServer((q, s) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", async () => {
    const j = b ? JSON.parse(b) : {}; const p = q.url; calls.push({ path: p, headers: q.headers, body: j }); const out = (o, c = 200) => { s.writeHead(c, { "content-type": "application/json" }); s.end(JSON.stringify(o)); };
    if (p === "/pinecone/embed") return out({ data: j.inputs.map((i) => ({ values: vec(i.text) })) });
    if (p === "/pinecone/indexes" && q.method === "GET") return out({ indexes: hasIndex ? [{ name: "heard-it" }] : [] });
    if (p === "/pinecone/indexes") { hasIndex = true; return out({}, 201); }
    if (p.endsWith("/vectors/upsert")) { for (const v of j.vectors) (j.namespace === "habits" ? habits : store).set(v.id, v); return out({ upsertedCount: j.vectors.length }); }
    if (p.endsWith("/query") && j.namespace === "habits") return out({ matches: [...habits.values()].map((v) => ({ id: v.id, metadata: v.metadata, score: v.values.reduce((a, x, i) => a + x * j.vector[i], 0) })).sort((a, b) => b.score - a.score).slice(0, j.topK) });
    if (p.endsWith("/query")) return out({ matches: [...store.values()].filter((v) => j.filter.room.$in.includes(v.metadata.room) && (!j.filter.teller || v.metadata.teller === j.filter.teller.$eq)).map((v) => ({ id: v.id, metadata: v.metadata, score: v.values.reduce((a, x, i) => a + x * j.vector[i], 0) })).sort((a, b) => b.score - a.score).slice(0, j.topK) });
    if (p.includes(":generateContent")) { const r = await model(j.contents[0].parts[0].text, j); return r?.status ? out({ error: "fake" }, r.status) : out({ candidates: [{ content: { parts: [{ text: typeof r === "string" ? r : JSON.stringify(r) }] } }] }); }
    out({ error: "unknown path " + p }, 404); }); });
  return new Promise((ok) => srv.listen(port, "127.0.0.1", () => { const u = `http://127.0.0.1:${srv.address().port}`; ok({ url: u, store, calls, setModel: (m) => (model = m), fakeModel, close: () => srv.close() }); }));
}
