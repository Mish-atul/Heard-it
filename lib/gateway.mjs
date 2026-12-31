// Every outside call goes through the Sprites gateway. No key ever reaches this machine.
// PINECONE_URL and GEMINI_URL override discovery, for tests and for odd setups.
const LIST = "http://sprite.internal/v1/gateway/list";
const found = {};
export async function baseUrl(provider) {
  const fixed = process.env[`${provider.toUpperCase()}_URL`];
  if (fixed) return fixed.replace(/\/$/, "");
  if (found[provider]) return found[provider];
  const list = await (await fetch(LIST, { signal: AbortSignal.timeout(8000) })).json();
  const hit = (list.connections ?? []).find((c) => JSON.stringify(c).toLowerCase().includes(`/gateway/${provider}/`));
  const url = hit && (hit.gateway_base_url ?? JSON.stringify(hit).match(new RegExp(`https?://[^"]+/gateway/${provider}/[^/"]+`))?.[0]);
  if (!url) throw new Error(`No ${provider} connector this Sprite can use. Add it in the Fly dashboard and allow this Sprite.`);
  return (found[provider] = url.replace(/\/$/, ""));
}
export async function call(provider, path, body, { method = "POST", headers = {}, tries = 3 } = {}) {
  const url = (await baseUrl(provider)) + path;
  for (let i = 1; ; i++) {
    let res, text;
    try {
      res = await fetch(url, { method, headers: { "content-type": "application/json", ...headers }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(provider === "gemini" ? 15000 : 40000) });
      text = await res.text();
    } catch (e) { if (i >= tries) throw new Error(`${provider} did not answer: ${e.message}`); }
    if (res?.ok) return text ? JSON.parse(text) : {};
    if (res && (i >= tries || (res.status !== 429 && res.status < 500))) {
      const err = new Error(`${provider} ${path} said ${res.status}: ${text.slice(0, 300)}`); err.status = res.status; throw err;
    }
    await new Promise((r) => setTimeout(r, 400 * 2 ** i));
  }
}
