// Gill's night shift. A Sprites automation wakes the Sprite and runs this once a day, with nobody at the page.
// He picks who is coming to dinner tomorrow, looks up what they have already sat through, and leaves a note.
// He only ever writes about the made-up family, never about a visitor's stories.
import { inRooms, writeDiary } from "./lib/store.mjs"; import { forecast, grower, squash } from "./lib/drift.mjs"; import { askJson } from "./lib/gemini.mjs";
const S = { type: "OBJECT", required: ["line"], properties: { line: { type: "STRING" } } };
const RULES = `You are Gill, a plastic trout in an ugly sweater, hung over a fireplace. Everyone is asleep. Write one dry, warm diary sentence, under 25 words, about tomorrow's dinner. Use only what is in <data>. No digits, no number words, nothing cruel.`;
const number = /\d|\b(two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand|double|twice)\b/i;
export async function night(at = new Date()) {
  const ledger = inRooms(["demo"]); if (!ledger.length) throw new Error("No stories yet. Run setup.mjs first.");
  const guests = [...new Set(ledger.map((t) => t.audience))].sort(), guest = guests[Math.floor(at / 864e5) % guests.length];
  const stories = [...new Set(ledger.map((t) => t.story))].map((id) => ledger.filter((t) => t.story === id));
  const heard = (ts) => ts.some((t) => squash(t.audience) === squash(guest));
  const avoid = stories.filter(heard).sort((a, b) => b.length - a.length)[0], tell = stories.filter((ts) => !heard(ts)).sort((a, b) => a.length - b.length)[0];
  const next = avoid && forecast(avoid, grower(avoid));
  const facts = { teller: ledger[0].teller, guest, keep_him_away_from: avoid?.[0].title, steer_him_towards: tell?.[0].title };
  let line = null; try { line = (await askJson(RULES, `<data>${JSON.stringify(facts)}</data>`, S)).answer.line; } catch (e) { console.error("No line tonight:", e.message); }
  if (!line || number.test(line) || line.length > 220) line = "Lights off. Somebody has to keep track, and I am already on the wall.";
  return writeDiary({ at: at.toISOString(), teller: facts.teller, guest, avoid: avoid && { title: avoid[0].title, told: avoid.length }, tell: tell && { title: tell[0].title }, next: next && { label: next.label, quote: next.quote }, line });
}
if (process.argv[1]?.endsWith("night.mjs")) console.log(await night());
