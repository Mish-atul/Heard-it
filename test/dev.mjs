// npm run dev: the whole app on your laptop with fake Pinecone and Gemini. For working on the page only.
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { startFake } from "./fake-gateway.mjs";
process.env.INTERRUPT_FLOOR ??= "0.3"; // the fake Pinecone scores lower than the real one
const f = await startFake(); process.env.PINECONE_URL = `${f.url}/pinecone`; process.env.GEMINI_URL = `${f.url}/gemini`; process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "gill-"));
console.log(await (await import("../setup.mjs")).setup()); await (await import("../night.mjs")).night(); const { server } = await import("../server.mjs"); const port = Number(process.env.PORT ?? 8080); server.listen(port, () => console.log(`FAKE models, page work only: http://localhost:${port}`));
