// Makes web/shows.json: real evenings, for the "Watch it happen" button. Run it on your own laptop, not on a Sprite.
//   node record.mjs https://the-family-xxxx.sprites.app https://heard-it-xxxx.sprites.app
// It keeps every evening it plays, good or bad, unless the family refused or a line went dead. Nothing is edited.
import { writeFileSync } from "node:fs"; const [family, gill] = process.argv.slice(2).map((u) => u.replace(/\/$/, ""));
const STORIES = ["I missed my bus and walked to college in the rain.", "I bought a small red scooter yesterday.", "Our cat got stuck on the neighbour's roof."];
export async function evening(story) {
  for (let i = 1; ; i++) { const events = (await (await fetch(`${family}/gossip`, { method: "POST", body: JSON.stringify({ story }) })).text()).trim().split("\n").map((l) => JSON.parse(l)); const end = events.at(-1);
    if (end.type === "end") { const sealed = (await fetch(`${family}/truth/${end.id}`)).status; const r = await fetch(`${gill}/api/case`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: end.id }) }); if (!r.ok) throw new Error(await r.text()); return { story, sealed, events: events.filter((e) => e.type !== "listening"), case: await r.json() }; }
    console.log("  again:", end.error); if (i >= 4) throw new Error(end.error); await new Promise((r) => setTimeout(r, 65000)); }
}
if (process.argv[1]?.endsWith("record.mjs")) { const shows = []; for (const s of STORIES) { const e = await evening(s); console.log(`${s}\n  truth before he answered: ${e.sealed} (403 means sealed)\n  culprits ${e.case.names}/6, phone calls ${e.case.links}/6`); shows.push(e); await new Promise((r) => setTimeout(r, 15000)); }
  writeFileSync(new URL("web/shows.json", import.meta.url), JSON.stringify({ on: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), shows })); console.log("Wrote web/shows.json"); }
