// npm run dev: the whole app on your laptop with fake Pinecone and Gemini. For working on the page only.
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { startFake } from "./fake-gateway.mjs";
process.env.INTERRUPT_FLOOR ??= "0.3"; // the fake Pinecone scores lower than the real one
const f = await startFake(); process.env.PINECONE_URL = `${f.url}/pinecone`; process.env.GEMINI_URL = `${f.url}/gemini`; process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "gill-"));
console.log(await (await import("../setup.mjs")).setup()); await (await import("../night.mjs")).night(); const { front, back } = await import("../family/server.mjs"); front.listen(8181); back.listen(8182); process.env.FAMILY_URL = "http://localhost:8181"; process.env.EVIDENCE_URL = "http://localhost:8182";
import { existsSync, writeFileSync } from "node:fs"; const show = new URL("../web/shows.json", import.meta.url); if (!existsSync(show)) writeFileSync(show, JSON.stringify(await (await import("./sample-show.mjs")).sample()));
const { server } = await import("../server.mjs"); const port = Number(process.env.PORT ?? 8080); server.listen(port, () => console.log(`FAKE models, page work only: http://localhost:${port}`));
