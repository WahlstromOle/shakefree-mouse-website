// The site's only server code: POST /api/activate, used by the activate page. Every other address is a plain static page.
// After paying, Freemius sends the buyer to /activate with purchase details and a signature, but without the key.
// The page posts that query string here; if the signature is right, this fetches the key from Freemius and returns it.
// Needs two Cloudflare secrets: FREEMIUS_SECRET_KEY (checks the signature) and FREEMIUS_API_TOKEN (fetches the key).
// Never log anything here: the replies contain licence keys.
const PAGE = "https://shakefreemouse.com/activate"; // exactly the redirect address set in Freemius: it is part of what Freemius signs
const LICENCES = "https://api.freemius.com/v1/products/47600/licenses/";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/api/activate") return env.ASSETS.fetch(request);
    if (request.method !== "POST") return reply(405, { error: "method" });
    try {
      const signed = await signedPart(await request.text(), env.FREEMIUS_SECRET_KEY);
      // Read the licence number only from the signed part: anything after the signature could have been added by someone else
      const id = signed && new URLSearchParams(signed).get("license_id");
      if (!id || !/^\d{1,20}$/.test(id)) return reply(403, { error: "signature" });

      const answer = await fetch(LICENCES + id + ".json", {
        headers: { Authorization: "Bearer " + env.FREEMIUS_API_TOKEN, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      const key = answer.ok && (await answer.json()).secret_key;
      return typeof key === "string" && key ? reply(200, { key }) : reply(502, { error: "freemius" });
    } catch {
      return reply(502, { error: "freemius" });
    }
  },
};

// The query string ("?a=b&…&signature=…") up to the signature, or null if the signature doesn't match.
// Freemius signs the whole address with HMAC-SHA256 and the product's secret key, as hex.
async function signedPart(query, secret) {
  if (!secret) throw new Error("FREEMIUS_SECRET_KEY is not set");
  const at = query.indexOf("&signature=");
  const signature = new URLSearchParams(query).get("signature");
  if (query.length > 4000 || query[0] !== "?" || at < 0 || !/^[0-9a-f]{64}$/i.test(signature)) return null;

  const part = query.slice(0, at);
  const key = await crypto.subtle.importKey("raw", utf8(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const bytes = Uint8Array.from(signature.match(/../g), (hex) => parseInt(hex, 16));
  // Spaces (in dates) are signed as "+", but can arrive as "%20"; Freemius's own code allows for this too
  for (const form of [part, part.replaceAll("%20", "+")])
    if (await crypto.subtle.verify("HMAC", key, bytes, utf8(PAGE + form))) return part; // verify compares in constant time
  return null;
}

const utf8 = (text) => new TextEncoder().encode(text);

const reply = (status, body) => Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
