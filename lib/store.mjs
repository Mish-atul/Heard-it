// The ledger lives on the Sprite's own disk, so it is still there after a sleep or a restart.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs"; import { join } from "node:path";
const dir = process.env.DATA_DIR ?? "data"; const file = join(dir, "tellings.jsonl");
let all;
export function load() {
  if (all) return all; mkdirSync(dir, { recursive: true }); all = new Map();
  if (existsSync(file)) for (const line of readFileSync(file, "utf8").split("\n")) { if (!line) continue; try { const t = JSON.parse(line); all.set(t.id, { ...all.get(t.id), ...t }); } catch { /* a line cut short by a crash */ } }
  return all;
}
export function save(t) { load(); all.set(t.id, { ...all.get(t.id), ...t }); appendFileSync(file, JSON.stringify(t) + "\n"); return all.get(t.id); }
export const inRooms = (rooms) => [...load().values()].filter((t) => rooms.includes(t.room)).sort((a, b) => a.at.localeCompare(b.at));

// Gill's diary, written by night.mjs.
const diary = join(dir, "diary.jsonl");
export const writeDiary = (e) => { mkdirSync(dir, { recursive: true }); appendFileSync(diary, JSON.stringify(e) + "\n"); return e; };
export const readDiary = (n = 3) => (existsSync(diary) ? readFileSync(diary, "utf8").trim().split("\n") : []).slice(-n).reverse().flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
