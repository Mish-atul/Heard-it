import { ROOMS, RH, RW, draw, face, yarn } from "/scene.js";
const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 700) : ms));
const NAMES = { bala: "Uncle Bala", meena: "Auntie Meena", ammachi: "Grandma", dev: "Cousin Dev", pinto: "Mrs. Pinto next door", raju: "Raju" };
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const { family } = await (await fetch("/api/config")).json();
const gill = new DOMParser().parseFromString(await (await fetch("/gill")).text(), "text/html").querySelector("#gill").innerHTML;
draw($("scene"), gill); $("sleuth").innerHTML = gill.replaceAll('id="wool"', 'id="wool2"').replaceAll("url(#wool)", "url(#wool2)");

// ---------- camera ----------
const slim = () => innerWidth <= 860, wide = () => (slim() ? ((h) => [100, 1062 - h, 690, h])(690 * (innerHeight / innerWidth)) : [0, 0, 1440, 900]); let view = wide(), move = 0;
const aim = (v) => { view = v; $("scene").setAttribute("viewBox", v.join(" ")); };
function camera(to, ms = 900) {
  const from = [...view], id = ++move, t0 = performance.now(); if (calm) return aim(to);
  requestAnimationFrame(function step(t) { if (id !== move) return; const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; aim(from.map((a, i) => a + (to[i] - a) * e)); if (k < 1) requestAnimationFrame(step); });
}
function closeUp(id) { const [x, y] = ROOMS[id]; if (slim()) { const w = 360, h = w * (innerHeight / innerWidth); return [x + RW / 2 - w / 2, y + RH / 2 - h * 0.66, w, h]; } const w = 1010, h = w * 0.625; return [Math.max(20, x - 150), Math.min(900 - h, Math.max(-20, y + RH / 2 - h / 2)), w, h]; }
aim(wide()); addEventListener("resize", () => aim(wide()));

// ---------- sound, made here ----------
let ctx, loud = true; const note = (f, at, len, type = "triangle", vol = 0.06) => { if (!loud) return; try { ctx ??= new AudioContext(); const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); } catch { /* quiet, then */ } };
const VOICE = { bala: 120, meena: 260, ammachi: 200, dev: 150, pinto: 290, raju: 170 };
const ring = () => [0, 0.09, 0.18, 0.27].forEach((t) => { note(1318, t, 0.08, "sine"); note(1568, t + 0.045, 0.08, "sine"); }), babble = (id, n) => { for (let i = 0; i < n; i++) note(VOICE[id] * (0.85 + Math.random() * 0.4), i * 0.11, 0.09, "square", 0.022); };
$("sound").onclick = () => { loud = !loud; $("sound").textContent = loud ? "🔊 Sound on" : "🔇 Sound off"; $("sound").setAttribute("aria-pressed", loud); };

// ---------- words ----------
const key = (w) => w.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "").replace(/(ing|ed|es|s)$/, ""), DULL = new Set("a an the and or but so that this it its is was wa were i he she they them their hi her my me we our of in on at to for with from by a had ha have".split(" "));
/** Marks what is new since `before`. Words in `kept` are mistakes copied from the version above. */
function marked(text, before, kept = []) { const old = new Set(before.split(/\s+/).map(key)), k = new Set(kept.map(key)); return text.split(/(\s+)/).map((w) => { const x = key(w); return !x || DULL.has(x) ? w : k.has(x) ? make("u", { textContent: w }) : old.has(x) ? w : make("mark", { textContent: w }); }); }

// ---------- the evening ----------
let run = null, playing = false, again = () => {}; addEventListener("resize", () => again()); const el = (id) => $(`room-${id}`);
function reset() { run = null; again = () => {}; $("yarns").replaceChildren(); document.querySelectorAll(".room").forEach((r) => r.classList.remove("on", "heard", "ringing")); $("stage").classList.remove("party"); $("live").hidden = $("after").hidden = $("case").hidden = $("verdict").hidden = true; $("start").hidden = false; $("msg").textContent = ""; camera(wide(), 700); }
async function evening(story, events) { // events: an async iterator of what the family's computer sends
  $("start").hidden = true; $("live").hidden = false; $("stage").classList.add("party"); playing = true;
  $("count").textContent = "What you said"; $("speaker").textContent = "You"; $("line").textContent = story; $("was").textContent = "The phones are ringing…"; ring();
  const told = {}; let n = 0; run = { story, order: [] };
  for await (const e of events) {
    if (e.type === "error") throw new Error(e.error); if (e.type === "end") run.id = e.id; if (e.type === "start") run.id = e.id; if (e.type !== "told") continue;
    const heard = e.from ? told[e.from] : story; told[e.who] = e.text; run.order.push({ ...e, heard });
    ring(); el(e.who).classList.add("ringing"); yarn($("yarns"), e.from, e.who); camera(closeUp(e.who)); await wait(950);
    document.querySelectorAll(".room.on").forEach((r) => r.classList.replace("on", "heard")); el(e.who).classList.remove("ringing"); el(e.who).classList.add("on");
    $("count").textContent = `Version ${++n} of 6`; $("speaker").textContent = NAMES[e.who]; $("line").replaceChildren(...marked(e.text, heard)); $("was").textContent = e.from ? `Heard it from ${NAMES[e.from]}` : "Heard it from you";
    const words = e.text.split(/\s+/).length; babble(e.who, Math.min(26, words)); await wait(1500 + words * 135);
  }
  document.querySelectorAll(".room.on").forEach((r) => r.classList.replace("on", "heard")); camera(wide(), 1300); await wait(900);
  const last = run.order.reduce((a, b) => (marked(b.text, story).filter((x) => x.tagName).length > marked(a.text, story).filter((x) => x.tagName).length ? b : a));
  $("live").hidden = true; $("after").hidden = false; $("said").textContent = story; $("became").replaceChildren(...marked(last.text, story)); run.worst = last.text; playing = false; $("solve").focus({ preventScroll: true });
}
async function* stream(res) { const reader = res.body.getReader(), dec = new TextDecoder(); let buf = ""; for (;;) { const { done, value } = await reader.read(); buf += done ? "" : dec.decode(value, { stream: true }); const lines = buf.split("\n"); buf = lines.pop(); for (const l of lines) if (l.trim()) yield JSON.parse(l); if (done) return; } }
async function* replay(events) { for (const e of events) yield e; }
async function go(btn, fn) { if (playing) return; btn.disabled = true; try { await fn(); } catch (e) { playing = false; reset(); $("msg").textContent = e.message; } finally { btn.disabled = false; } }
let shows = null, turn = 0;
$("watch").onclick = () => go($("watch"), async () => { shows ??= await (await fetch("/shows.json")).json(); const s = shows.shows[turn++ % shows.shows.length]; reset(); const p = evening(s.story, replay(s.events)); await p; run.solved = s.case; run.recorded = shows.on; });
$("tell").onsubmit = (e) => { e.preventDefault(); go(e.submitter ?? $("watch"), async () => {
  const story = $("story").value.trim(); $("msg").textContent = "Waking the family…"; let res;
  try { res = await fetch(`${family}/gossip`, { method: "POST", body: JSON.stringify({ story }) }); } catch { throw new Error("The family isn't picking up. Try again in a moment."); }
  if (!res.ok) throw new Error((await res.json()).error); reset(); await evening(story, stream(res));
}); };

// ---------- the case ----------
const say = (t) => { $("patter").textContent = t; [0, 0.1, 0.2].forEach((x, i) => note(150 - i * 12, x, 0.12, "sawtooth", 0.035)); };
function strings(list, still = calm) {
  const box = $("board").getBoundingClientRect(), S = $("strings"); S.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`); S.replaceChildren(); const at = (t) => document.querySelector(`#notes [data-tag="${t}"]`).getBoundingClientRect();
  list.forEach((v, i) => { const a = at(v.from ?? "root"), b = at(v.tag), x1 = a.left - box.left + 16, y1 = a.bottom - box.top - 6, x2 = b.left - box.left + 5, y2 = b.top - box.top + b.height / 2; const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", `M${x1} ${y1}C${x1 - 6} ${(y1 + y2) / 2} ${x1 - 4} ${y2} ${x2} ${y2}`); p.setAttribute("fill", "none"); p.setAttribute("stroke", "#e0203a"); p.setAttribute("stroke-width", 5); p.setAttribute("stroke-linecap", "round"); S.append(p); if (still) return; const l = p.getTotalLength(); p.style.strokeDasharray = l; p.animate([{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { duration: 420, delay: i * 240, fill: "both" }); });
}
function flip(change) { const items = [...$("notes").children], was = new Map(items.map((x) => [x, x.getBoundingClientRect().top])); change(); if (calm) return; for (const x of $("notes").children) { const d = (was.get(x) ?? 0) - x.getBoundingClientRect().top; if (d) x.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 850, easing: "cubic-bezier(.6,0,.2,1)" }); } }
async function investigate() {
  $("after").hidden = true; camera(slim() ? [930, 470 - 200, 460, 460 * (innerHeight / innerWidth)] : [880, 480, 560, 350], 1200); note(98, 0.2, 0.9, "sine", 0.08); // over to the shed
  const opened = wait(1500);
  const c = run.solved ?? (await (async () => { const r = await fetch("/api/case", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: run.id }) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; })());
  await opened; $("case").hidden = false; $("verdict").hidden = true; $("strings").replaceChildren(); $("notes").replaceChildren();
  const pin = (tag, text) => make("li", {}, make("span", { className: "id", textContent: tag === "root" ? "★" : tag }), make("span", { className: "txt" }, text)); const items = {};
  for (const v of c.versions) { const n = pin(v.tag, v.text); n.dataset.tag = v.tag; items[v.tag] = n; $("notes").append(n); }
  const root = pin("root", c.original); root.dataset.tag = "root"; root.className = "root"; $("case").scrollIntoView({ block: "start" });
  say("I wasn't in the house. All I get is six notes. Shuffled. No names, no order. Just the way I like it."); await wait(4200);
  say("People make mistakes when they repeat things. And then other people copy the mistakes."); $("notes").prepend(root);
  const text = Object.fromEntries([["root", c.original], ...c.versions.map((v) => [v.tag, v.text])]); await wait(1200);
  for (const v of c.versions) { items[v.tag].querySelector(".txt").replaceChildren(...marked(v.text, text[v.from ?? "root"], v.kept)); await wait(420); } await wait(2300);
  say("Same mistake in two notes? One came from the other. So it went like this."); const kids = (t) => c.versions.filter((v) => (v.from ?? "root") === t), order = []; (function walk(t, d) { for (const v of kids(t)) { order.push([v, d]); walk(v.tag, d + 1); } })("root", 1);
  flip(() => { for (const [v, d] of order) { items[v.tag].style.setProperty("--d", d); $("notes").append(items[v.tag]); } }); await wait(1000); strings(order.map((o) => o[0])); await wait(3200);
  say("And I've been hearing this family for years. I know who talks like that.");
  for (const [v] of order) { items[v.tag].querySelector(".id").innerHTML = face(v.who); items[v.tag].querySelector(".txt").prepend(make("span", { className: "who", textContent: NAMES[v.who] })); noteUp(); await wait(560); } strings([]); strings(order.map((o) => o[0])); await wait(1300);
  say("That's my answer, and it's locked in. Now the family has to confess."); await wait(2600);
  for (const [v] of order) { const good = v.who === v.truth.who && v.from === v.truth.from, by = c.versions.find((x) => x.tag === v.truth.from)?.truth.who; items[v.tag].append(make("span", { className: good ? "tick" : "tick no", textContent: good ? "✓" : [v.who !== v.truth.who && `It was ${NAMES[v.truth.who]}`, v.from !== v.truth.from && `heard from ${by ? NAMES[by] : "you"}`].filter(Boolean).join(", ") })); good ? note2() : say2(); await wait(480); }
  const all = c.links + c.names, of = c.of * 2; $("score").textContent = `${c.names} of ${c.of} culprits. ${c.links} of ${c.of} phone calls.`; $("sum").textContent = all === of ? "Gill got every single one. He's unbearable now." : all >= of - 3 ? "Not perfect. He blames the family, and he's got a point." : "A bad night. He says the water was cold."; if (run.recorded) $("sum").append(` (A real evening, recorded on ${run.recorded}. Tell them something yourself to see it live.)`);
  $("verdict").hidden = false; say(all === of ? "I'm a fish. Imagine how you feel." : "I'm a plastic fish. What's your excuse?"); $("verdict").scrollIntoView({ block: "nearest" }); again = () => strings(order.map((o) => o[0]), true); again();
}
const noteUp = () => note(520, 0, 0.1, "square", 0.03), note2 = () => { note(660, 0, 0.1); note(880, 0.09, 0.2); }, say2 = () => note(140, 0, 0.3, "sawtooth", 0.05);
$("solve").onclick = () => go($("solve"), investigate); $("again").onclick = () => { scrollTo({ top: 0 }); reset(); $("story").focus({ preventScroll: true }); };
$("share").onclick = async () => { const t = `I told Gill's family: "${run.story}" By breakfast it was: "${run.worst}" A plastic fish worked out who changed it. ${location.origin}`; try { await navigator.clipboard.writeText(t); $("share").textContent = "Copied"; } catch { $("share").textContent = t; } };
if (!calm) for (let i = 0; i < 46; i++) { const s = make("i"); s.style.cssText = `left:${Math.random() * 100}%;scale:${0.4 + Math.random() * 0.9};animation-duration:${9 + Math.random() * 11}s;animation-delay:-${Math.random() * 20}s;--x:${Math.random() * 160 - 80}px`; $("snow").append(s); }
