const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const svg = (tag, props = {}, ...kids) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; };
const bold = (textContent) => make("b", { textContent });
const li = (parent, ...bits) => { const e = make("li", {}, ...bits); e.style.animationDelay = `${parent.children.length * 0.18}s`; parent.append(e); return e; };
const STAMP = { new: "NEW ONE!", heard: "HEARD IT!", safe: "GO ON THEN", stolen: "STOLEN!" };
let last = null, lastWho = null, loud = true, example = null, thief = null, languages = {};

async function ask(path, data) {
  const r = await fetch(path, data && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong. Try again.");
  return j;
}

// ---------- noise ----------
// A wrong-answer honk, or a small fanfare. Made here, no sound files.
let ctx;
const NOTES = { heard: [[196, 0, 0.18], [185, 0.2, 0.18], [175, 0.4, 0.18], [165, 0.6, 0.7]], stolen: [[110, 0, 0.15], [110, 0.18, 0.15], [82, 0.36, 0.9]], new: [[523, 0, 0.12], [659, 0.13, 0.12], [784, 0.26, 0.12], [1047, 0.39, 0.5]], safe: [[392, 0, 0.15], [523, 0.18, 0.4]] };
function tune(kind) {
  if (!loud) return;
  try {
    ctx ??= new AudioContext();
    for (const [f, at, len] of NOTES[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = kind === "new" || kind === "safe" ? "square" : "sawtooth"; o.frequency.value = f;
      g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
    }
  } catch { /* no sound here */ }
}
function speak(text) {
  const g = $("gill").classList, stop = () => g.remove("talk"); g.add("talk");
  if (!loud || !window.speechSynthesis) return void setTimeout(stop, 2200);
  setTimeout(stop, 9000);
  setTimeout(() => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.pitch = 0.3; u.onend = u.onerror = stop; speechSynthesis.speak(u); }, 650);
}
function flap() { const g = $("gill"); g.classList.remove("flap"); void g.getBoundingClientRect(); g.classList.add("flap"); }
function shower(what) {
  if (calm) return;
  for (let i = 0; i < 30; i++) { const b = make("b", { textContent: what[i % what.length] }); b.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * 0.7}s;--x:${Math.random() * 200 - 100}px;--r:${Math.random() * 900 - 450}deg`; $("sky").append(b); setTimeout(() => b.remove(), 3800); }
}
function stamp(kind, text = STAMP[kind]) { const old = $("stamp"), s = old.cloneNode(); old.replaceWith(s); s.hidden = false; s.className = kind; s.textContent = text; }

// ---------- the result ----------
function fishRow(g) {
  $("growth").hidden = !g; $("forecast").hidden = !g?.next; $("sizes").replaceChildren(); if (!g) return;
  $("caption").textContent = `${g.label[0].toUpperCase()}${g.label.slice(1)}, telling by telling. The pale one hasn't happened yet. Not to scale. Nothing here is.`;
  const sizes = g.sizes.filter(Boolean), now = sizes.at(-1).times;
  const all = g.next ? [...sizes, { quote: `${g.next.quote}?`, times: now * 1.6, next: true }] : sizes;
  const room = Math.min(270, $("sizes").clientWidth * 0.3 || 200), top = Math.max(...all.map((s) => s.times));
  for (const s of all) {
    const w = Math.max(30, room * Math.sqrt(s.times / top)), pic = svg("svg", { width: w, height: w / 2, "aria-hidden": "true" }, svg("use", { href: "#tiny" }));
    pic.style.animationDelay = `${$("sizes").children.length * 0.35}s`;
    $("sizes").append(make("div", { className: s.next ? "next" : "" }, pic, s.next ? s.quote : `"${s.quote}"`));
  }
  if (!g.next) return;
  const said = sizes.at(-1).quote, b = g.next.beyond;
  $("forecast").replaceChildren("🔮 ", ...(g.guess ? ["Before the ending, Gill guessed ", bold(g.guess), `. The answer was "${said}". `] : []), "Next time, expect ", bold(g.next.quote), ".", ...(b ? [` At this rate it ${b.verb} ${b.what} in ${b.tellings} more tellings.`] : []));
}
function finder(r) {
  const dish = $("sonar"); dish.replaceChildren(); $("near").replaceChildren(); const list = r.sonar.slice(0, 7); $("finder").hidden = !list.length;
  for (const q of [0.25, 0.5, 0.75, 1]) dish.append(svg("circle", { r: 140 * q, fill: "none", stroke: "#6dffb3", "stroke-opacity": 0.35 }));
  dish.append(svg("path", { d: "M-140 0H140M0-140V140", stroke: "#6dffb3", "stroke-opacity": 0.25 }), svg("circle", { r: 5, fill: "#fff" }));
  list.forEach((s, i) => { // the distance is Pinecone's score. The angle only keeps the fish apart.
    const far = 140 * Math.min(0.93, Math.max(0.12, 1 - s.score)), a = i * 2.4 - 1.1, x = Math.cos(a) * far, y = Math.sin(a) * far;
    dish.append(svg("g", { class: s.hit ? "hit" : "", transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, svg("circle", { r: s.hit ? 17 : 11, fill: s.hit ? "#ffc425" : "#6dffb3" }), Object.assign(svg("text", { y: 5 }), { textContent: i + 1 })));
    const row = li($("near"), make("i", { textContent: i + 1 }), make("span", { textContent: s.title }), make("span", { textContent: s.score.toFixed(2) })); if (s.hit) row.className = "hit";
  });
  $("meaning").hidden = !r.meaning; if (!r.meaning) return;
  const { words: n, of } = r.meaning;
  $("meaning").replaceChildren("🌲 Matched by meaning, not wording. Of the ", bold(String(of)), " words that matter here, ", bold(n === 0 ? "not one" : `only ${n}`), n < 2 ? " was" : " were", ` in the closest telling, from ${r.meaning.on}.`);
}
const WHY = {
  new: () => "Gill has never heard this one. Now tell it again in different words, and see how far you get.",
  heard: (r, w) => `${w.audience} heard this on ${r.heardOn.join(" and ")}. This is telling number ${r.telling}.`,
  safe: (r, w) => `Telling number ${r.telling}, but ${w.audience} hasn't heard it. You're safe.`,
  stolen: (r, w) => `Nice story, ${w.teller}. ${r.first.teller} told it first, to ${r.first.to}, on ${r.first.on}.`,
};
function show(r, who, { quiet = false } = {}) {
  last = r; lastWho = who; $("result").hidden = false; $("title").textContent = r.title; $("why").textContent = WHY[r.verdict](r, who);
  $("fish").style.transform = `scale(${Math.min(1.22, 0.86 + Math.log2(Math.max(1, r.grown)) * 0.075)})`;
  if (!quiet) { stamp(r.verdict); $("heckle").textContent = `"${r.heckle}"`; flap(); tune(r.verdict); speak(`${STAMP[r.verdict]} ${r.heckle}`); shower({ heard: ["🐟", "🧦", "🐟", "🎄"], new: ["⭐", "🎉", "🎁"], safe: ["🧶", "🍪"], stolen: ["🚨", "🐟", "🕵️"] }[r.verdict]); }
  fishRow(r.growth); finder(r);
  $("drift").replaceChildren(); for (const d of r.drift) li($("drift"), bold(d.label), `: "${d.from}" the first time, now "${d.to}". `, d.times ? bold(d.times > 1 ? `That is ${d.times} times as much!` : "It shrank. Suspicious.") : "");
  $("rows").replaceChildren(); for (const t of r.timeline) li($("rows"), bold(`${t.on}, ${t.by} to ${t.to}`), " ", make("span", { textContent: t.facts.map((f) => f.quote).join(" · ") || "no details worth stitching" }));
  $("proof").replaceChildren(); for (const p of r.proof) li($("proof"), `then: "${p.old}"  /  now: "${p.now}"`); if (!r.proof.length) li($("proof"), "Nothing to prove. It's new.");
  $("split").hidden = r.verdict === "new" || !r.id; $("steal").hidden = $("tongues").hidden = Boolean(r.id); $("share").textContent = "Copy to embarrass someone"; $("butt").hidden = true;
}
const caught = (r) => `after ${r.words} words.${r.guess ? ` Let me guess: ${r.guess.quote} this time?` : ""}`;

async function busy(btn, fn) {
  btn.disabled = true; $("gill").classList.add("think"); $("msg").textContent = "Gill is thinking. You can tell by the bubbles.";
  try { await fn(); $("msg").textContent = ""; } catch (e) { $("msg").textContent = $("heckle").textContent = e.message; } finally { btn.disabled = false; $("gill").classList.remove("think"); }
}
const toGill = () => document.querySelector(".wall").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });

// ---------- Uncle Bala's turn ----------
// He talks at his own speed. At two points the page really asks Gill whether he knows the story yet.
async function perform(text, { peeks = [], url, lang = "en" }) {
  const btn = $("example"), words = text.split(/\s+/); btn.hidden = true; $("result").hidden = true; $("stamp").hidden = true;
  $("fish").style.transform = "scale(.86)"; $("uncle").hidden = false; $("bubble").textContent = ""; $("bubble").lang = lang; $("uncle").classList.add("chat"); $("heckle").textContent = "Uncle Bala has the floor…"; toGill();
  let hit = null; const whole = ask(url); whole.catch(() => {});
  try {
    for (let i = 0; i < words.length; i++) {
      $("bubble").append(`${i ? " " : ""}${words[i]}`); await wait(calm ? 0 : 130);
      if (hit || !peeks.includes(i + 1)) continue;
      const r = await ask(`/api/example?words=${i + 1}`); if (r.verdict === "listening") continue;
      hit = r; $("uncle").classList.remove("chat"); const cut = $("bubble").appendChild(make("span", { textContent: " –" })); stamp(r.verdict); flap(); tune(r.verdict); shower(["🐟", "🧦", "🐟", "🎄"]);
      const line = `Heard it, ${caught(r)}`; $("heckle").textContent = `"${line}"`; speak(line); await wait(calm ? 0 : 4200); cut.remove(); $("heckle").textContent = "\"Fine. Finish.\""; $("uncle").classList.add("chat");
    }
    const r = await whole; show(r, example, { quiet: Boolean(hit) });
    if (hit) { $("heckle").textContent = `"${r.heckle}"`; flap(); speak(r.heckle); }
    btn.textContent = "↻ Make him tell it again"; await wait(calm ? 0 : hit ? 1500 : 2600); $("result").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  } finally { $("uncle").classList.remove("chat"); btn.hidden = false; }
}
$("example").onclick = () => busy($("example"), () => perform(example.text, { peeks: example.peeks, url: "/api/example" }));

// ---------- your turn: Gill interrupts as soon as he is sure ----------
let peeked = 0, rude = null, typing;
const who = () => ({ teller: $("teller").value.trim(), audience: $("audience").value.trim() });
async function peek() {
  const text = $("text").value.trim(), n = text ? text.split(/\s+/).length : 0;
  if (n < peeked) peeked = 0;
  if (rude || n < 9 || n < peeked + 9 || peeked > 60 || !who().teller || !who().audience) return;
  peeked = n;
  try {
    const r = await ask("/api/tell", { ...who(), text, partial: true }); if (r.verdict === "listening" || rude || !$("text").value.trim()) return;
    rude = r; $("butt").hidden = false; $("butt").className = r.verdict; const line = r.verdict === "stolen" ? `${r.from} told this one first.` : caught(r);
    $("butt").replaceChildren(bold(STAMP[r.verdict]), line); flap(); tune(r.verdict); speak(`${STAMP[r.verdict]} ${line}`);
  } catch { /* he will get it at the end */ }
}
const reset = () => { peeked = 0; rude = null; $("butt").hidden = true; };
$("text").oninput = () => { if (!$("text").value.trim()) reset(); clearTimeout(typing); typing = setTimeout(peek, 600); };
$("form").onsubmit = (e) => { e.preventDefault(); clearTimeout(typing); const w = who(); busy($("go"), async () => { const r = await ask("/api/tell", { ...w, text: $("text").value }); $("uncle").hidden = true; show(r, w); $("text").value = ""; reset(); toGill(); state(); }); };
$("steal").onclick = async () => { // fills in the form for you. Everything after that is real.
  reset(); $("teller").value = thief.teller; $("audience").value = thief.audience; $("text").value = ""; $("you").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  for (const w of thief.text.split(" ")) { $("text").value += `${$("text").value ? " " : ""}${w}`; await wait(calm ? 0 : 90); peek(); }
  $("go").focus();
};
$("split").onclick = () => busy($("split"), async () => { await ask("/api/split", { ...lastWho, id: last.id }); $("split").hidden = true; stamp("new", "FAIR ENOUGH"); $("heckle").textContent = "\"My mistake. I'm a fish.\""; $("why").textContent = "Gill has filed it as its own story."; $("drift").replaceChildren(); $("growth").hidden = $("forecast").hidden = $("finder").hidden = true; });
$("share").onclick = async () => {
  const g = last.growth, s = g?.sizes.filter(Boolean), text = `${lastWho.teller} told "${last.title}" again. ${g ? `First time: ${s[0].quote}. Now: ${s.at(-1).quote}. Next time: probably ${g.next?.quote ?? "more"}.` : `Telling number ${last.telling}.`} Gill remembers. ${location.origin}`;
  try { await navigator.clipboard.writeText(text); $("share").textContent = "Copied. Use it kindly."; } catch { $("share").textContent = text; }
};
$("ask").onsubmit = (e) => { e.preventDefault(); busy(e.submitter, async () => {
  const r = await ask("/api/fresh", { teller: $("teller2").value, audience: $("audience2").value, topic: $("topic").value }); $("fresh").replaceChildren();
  for (const s of r.stories) li($("fresh"), bold(s.title), `, told ${s.told === 1 ? "once" : `${s.told} times`}, last on ${s.last}. The honest version: "${s.honest}"`);
  if (!r.stories.length) li($("fresh"), `Nothing left that ${r.audience} hasn't heard. Go and live a little.`);
}); };
$("sound").onclick = () => { loud = !loud; $("sound").textContent = loud ? "🔊 Gill is loud" : "🔇 Gill is hushed"; $("sound").setAttribute("aria-pressed", loud); if (!loud) window.speechSynthesis?.cancel(); };

// Dinner table: leave the phone in the middle. Gill listens and honks when he knows the story.
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Rec) {
  $("mic").hidden = $("micnote").hidden = false; let rec = null; const label = $("mic").textContent;
  $("mic").onclick = () => {
    if (rec) return rec.stop(); if (!who().teller || !who().audience) { $("msg").textContent = "First tell Gill who's talking and who's listening."; return; }
    rec = new Rec(); rec.lang = "en-IN"; rec.continuous = rec.interimResults = true; reset(); $("text").value = ""; $("mic").textContent = "⏹ Gill is listening. Tap to stop"; $("msg").textContent = "";
    rec.onresult = (e) => { $("text").value = [...e.results].map((x) => x[0].transcript).join(" ").slice(0, 1200); peek(); };
    rec.onerror = (e) => { if (e.error !== "no-speech") $("msg").textContent = "Gill couldn't hear that. Type it instead."; };
    rec.onend = () => { rec = null; $("mic").textContent = label; };
    rec.start();
  };
}

// ---------- setting the scene ----------
async function state() {
  const s = await ask("/api/state"); example = s.example; thief = s.thief; languages = s.languages;
  for (const [id, list] of [["tellers", s.tellers], ["people", s.people]]) $(id).replaceChildren(...list.map((value) => make("option", { value })));
  $("langs").replaceChildren(...Object.entries(languages).map(([lang, l]) => { const b = make("button", { type: "button", className: "plain", textContent: l.name, lang }); b.onclick = () => busy(b, () => perform(l.text, { url: `/api/example?lang=${lang}`, lang })); return b; }));
  $("night").hidden = !s.diary.length; $("diary").replaceChildren();
  for (const d of s.diary) li($("diary"), bold(new Date(d.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })), make("q", { textContent: d.line }),
    `${d.guest} is next. ${d.avoid ? `Keep ${d.teller} off "${d.avoid.title}"${d.next ? `, or it will be ${d.next.quote} by dessert` : ""}. ` : ""}${d.tell ? `Try "${d.tell.title}".` : ""}`);
}
addEventListener("pointermove", (e) => { const b = $("pupil").getBoundingClientRect(), a = Math.atan2(e.clientY - b.y, e.clientX - b.x); $("pupil").style.transform = `translate(${Math.cos(a) * 10}px,${Math.sin(a) * 10}px)`; });
{ // the string of lights
  const colours = ["#ffe04a", "#ff5fa8", "#5fd0ff", "#7dff8a", "#ff9a3c"], L = $("lights"); let d = "M0 4";
  for (let x = 0; x < 1200; x += 200) d += `Q${x + 100} 44 ${x + 200} 4`;
  L.append(svg("path", { d, fill: "none", stroke: "#123", "stroke-width": 4 }));
  for (let i = 0; i < 30; i++) { const x = i * 40 + 20, t = (x % 200) / 200, y = 4 + 80 * t * (1 - t); L.append(svg("g", {}, svg("rect", { x: x - 4, y: y - 1, width: 8, height: 8, fill: "#123" }), svg("ellipse", { cx: x, cy: y + 17, rx: 8, ry: 12, fill: colours[i % 5], stroke: "#fff8" }))); }
}
if (!calm) for (let i = 0; i < 26; i++) { const f = make("i", { textContent: "❄" }); f.style.cssText = `left:${Math.random() * 100}%;font-size:${10 + Math.random() * 18}px;opacity:${0.35 + Math.random() * 0.5};color:#fff;animation-duration:${9 + Math.random() * 12}s;animation-delay:-${Math.random() * 20}s;--x:${Math.random() * 120 - 60}px`; $("sky").append(f); }
$("fish").style.transform = "scale(.86)"; state().catch(() => {});
