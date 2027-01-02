import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { randomBytes } from "node:crypto";
import { tell, fresh, split } from "./lib/brain.mjs"; import { IDS } from "./lib/family.mjs"; import { takeCase } from "./lib/detective.mjs"; import { inRooms, readDiary } from "./lib/store.mjs"; import { EXAMPLE, LANGUAGES, THIEF, upTo } from "./seed-data.mjs";
const FILES = { "/": ["index.html", "text/html"], "/gill": ["gill.html", "text/html"], "/party.js": ["party.js", "text/javascript"], "/scene.js": ["scene.js", "text/javascript"], "/party.css": ["party.css", "text/css"], "/shows.json": ["shows.json", "application/json"], ...Object.fromEntries(IDS.map((id) => [`/knit-${id}.png`, [`knit-${id}.png`, "image/png"]])), "/app.js": ["app.js", "text/javascript"], "/style.css": ["style.css", "text/css"], "/knit.png": ["knit.png", "image/png"], "/chango.woff2": ["fonts/chango.woff2", "font/woff2"], "/baloo.woff2": ["fonts/baloo.woff2", "font/woff2"], "/baloo-bold.woff2": ["fonts/baloo-bold.woff2", "font/woff2"] };
// Daily limits, so a free key lasts. Only answers that really asked the model are counted.
const MAX = { room: Number(process.env.MAX_ROOM ?? 40), all: Number(process.env.MAX_ALL ?? 400) }; let today = "", count = new Map();
function used(room) { const d = new Date().toISOString().slice(0, 10); if (d !== today) { today = d; count = new Map(); } return { mine: count.get(room) ?? 0, total: [...count.values()].reduce((a, b) => a + b, 0) }; }
const allow = (room) => { const u = used(room); return u.mine < MAX.room && u.total < MAX.all; }; const spend = (room) => count.set(room, used(room).mine + 1);
const example = (words, lang) => tell({ ...EXAMPLE, room: "demo", demo: true, partial: Boolean(words), text: Object.hasOwn(LANGUAGES, lang ?? "") ? LANGUAGES[lang].text : words ? upTo(EXAMPLE.text, words) : EXAMPLE.text });
const body = (req) => new Promise((ok, no) => { let b = ""; req.on("data", (d) => { b += d; if (b.length > 8000) { no(new Error("That is too long.")); req.destroy(); } }); req.on("end", () => { try { ok(JSON.parse(b || "{}")); } catch { no(new Error("Bad request.")); } }); });
const clean = (s, max, what) => { const t = String(s ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim(); if (!t) throw new Error(`${what} is missing.`); if (t.length > max) throw new Error(`${what} is too long. Keep it under ${max} characters.`); return t; };
export const server = createServer(async (req, res) => {
  const send = (code, data) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(data)); };
  const path = new URL(req.url, "http://x").pathname; let room = /(?:^|; )room=([a-f0-9]{24})/.exec(req.headers.cookie ?? "")?.[1];
  if (!room) { room = randomBytes(12).toString("hex"); res.setHeader("set-cookie", `room=${room}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`); }
  res.setHeader("content-security-policy", `default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ${process.env.FAMILY_URL ?? ""}`); res.setHeader("x-content-type-options", "nosniff");
  try {
    if (req.method === "GET" && FILES[path]) { const [f, type] = FILES[path]; res.writeHead(200, { "content-type": `${type}; charset=utf-8` }); return res.end(await readFile(new URL(`web/${f}`, import.meta.url))); }
    if (path === "/api/config") return send(200, { family: process.env.FAMILY_URL ?? "" });
    if (path === "/health") return send(200, { ok: true });
    if (req.method === "GET" && path === "/api/state") { const ts = inRooms(["demo", room]); return send(200, { tellers: [...new Set(ts.map((t) => t.teller))], people: [...new Set(ts.map((t) => t.audience))], tellings: ts.length, example: EXAMPLE, thief: THIEF, languages: LANGUAGES, diary: readDiary() }); }
    if (req.method === "GET" && path === "/api/example") { const q = new URL(req.url, "http://x").searchParams, w = Number(q.get("words")), lang = q.get("lang"); return send(200, await example(!lang && EXAMPLE.peeks.includes(w) ? w : 0, lang)); } // answered from memory after the first time
    if (req.method !== "POST") return send(404, { error: "Nothing here but tinsel." });
    if (path === "/api/case") { const { id } = await body(req); if (!/^[a-f0-9]{24}$/.test(String(id))) return send(400, { error: "Which evening?" }); return send(200, await takeCase(id)); } // no model is asked, so it is not counted
    const b = await body(req); const who = { teller: clean(b.teller, 40, "Who is talking"), audience: clean(b.audience, 40, "Who is listening") };
    if (path === "/api/split") { const t = split({ room, id: clean(b.id, 60, "The story") }); return t ? send(200, { ok: true }) : send(404, { error: "You can only fix stories you told here." }); }
    if (!["/api/tell", "/api/fresh"].includes(path)) return send(404, { error: "Nothing here but tinsel." });
    const text = path === "/api/tell" ? clean(b.text, 1200, "The story") : null; if (text && text.length < 25) throw new Error("Give Gill at least a sentence.");
    if (!allow(room)) return send(429, { error: "Gill has heard enough for today. Come back tomorrow." });
    if (path === "/api/fresh") { spend(room); return send(200, await fresh({ room, ...who, topic: b.topic ? clean(b.topic, 120, "The topic") : null })); }
    const r = await tell({ room, ...who, text, partial: b.partial === true }); if (r.paid) spend(room); return send(200, r);
  } catch (e) { if (e.status === 429) { console.error(new Date().toISOString(), "model limit reached"); return send(429, { error: "Too many stories at once. Gill needs a minute, then tell him again." }); }
    if (e.status === 404) return send(404, { error: e.message });
    const outside = /pinecone|gemini|connector|model|computer/i.test(e.message); if (outside) console.error(new Date().toISOString(), e.message); send(outside ? 502 : 400, { error: outside ? "Gill lost his train of thought. Try again in a moment." : e.message }); }
});
if (process.argv[1]?.endsWith("server.mjs")) server.listen(Number(process.env.PORT ?? 8080), async () => {
  console.log("Gill is on the wall."); // then have the front-page demo ready, so the first visitor does not wait
  try { for (const w of [...EXAMPLE.peeks, 0]) await example(w); for (const l of Object.keys(LANGUAGES)) await example(0, l); } catch (e) { console.error("Warm-up failed:", e.message); } });
