import { createHash } from "node:crypto"; import { call } from "./gateway.mjs";
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
const PREFIX = process.env.GEMINI_PREFIX ?? "/v1beta"; // set to "" if the connector's own example has no version in its path
// The same question gets the same answer, without asking again. Kept in memory only.
const told = new Map();
/** Returns { answer, fresh }. fresh is false when the answer came from memory and cost nothing. */
export async function askJson(system, user, schema) {
  const id = createHash("sha256").update(system).update("\0").update(user).digest("hex");
  if (told.has(id)) return { answer: told.get(id), fresh: false };
  const answer = await ask(system, user, schema);
  told.set(id, answer); if (told.size > 500) told.delete(told.keys().next().value);
  return { answer, fresh: true };
}
async function ask(system, user, schema) {
  const r = await call("gemini", `${PREFIX}/models/${MODEL}:generateContent`, {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema: schema },
  });
  const text = (r.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  try { return JSON.parse(text); } catch { throw new Error("The model did not return usable JSON."); }
}
