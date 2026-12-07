// npm test: checks the activate helper with a made-up secret and pretend Freemius replies (nothing is sent anywhere)
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "./activate.js";

const SECRET = "sk_made-up-secret", KEY = "sk_a~b@c;d*e.f&g<h>i\"j+k%20l1234";
const env = { FREEMIUS_SECRET_KEY: SECRET, FREEMIUS_API_TOKEN: "made-up-token", ASSETS: { fetch: () => new Response("static") } };
const BUY = "?user_id=1&plan_id=83815&email=jane%40example.com&license_id=123&expiration=2027-12-07+10%3A00%3A00&action=purchase";
const sign = (query, secret = SECRET) =>
  query + "&signature=" + createHmac("sha256", secret).update("https://shakefreemouse.com/activate" + query).digest("hex");

let calls;
async function post(body, freemius = () => Response.json({ id: "123", secret_key: KEY }), settings = env) {
  calls = [];
  globalThis.fetch = async (url, options) => { calls.push({ url, options }); return freemius(); };
  const r = await worker.fetch(new Request("https://shakefreemouse.com/api/activate", { method: "POST", body }), settings);
  assert.equal(r.headers.get("Cache-Control"), "no-store");
  return { status: r.status, body: await r.json() };
}
async function refused(body) {
  assert.deepEqual(await post(body), { status: 403, body: { error: "signature" } });
  assert.equal(calls.length, 0, "Freemius must not be asked");
}

test("valid signature returns the key", async () => {
  assert.deepEqual(await post(sign(BUY)), { status: 200, body: { key: KEY } });
  assert.equal(calls[0].url, "https://api.freemius.com/v1/products/47600/licenses/123.json");
  assert.equal(calls[0].options.headers.Authorization, "Bearer made-up-token");
});
test("spaces that arrive as %20 still match", async () => {
  assert.equal((await post(sign(BUY).replace("07+10", "07%2010"))).status, 200);
});
test("changed purchase details are refused", () => refused(sign(BUY).replace("license_id=123", "license_id=124")));
test("a changed signature is refused", () => refused(sign(BUY).replace(/.$/, (c) => (c === "0" ? "1" : "0"))));
test("a signature made with another secret is refused", () => refused(sign(BUY, "other")));
test("a plain SHA-256-length value is refused", () => refused(BUY + "&signature=" + "0".repeat(64)));
test("a missing or odd signature is refused", async () => {
  for (const q of [BUY, BUY + "&signature=", BUY + "&signature=abc", "", "?signature=" + "a".repeat(64), "x".repeat(5000)]) await refused(q);
});
test("a licence number added after the signature is ignored", async () => {
  await post(sign(BUY) + "&license_id=999");
  assert.match(calls[0].url, /\/123\.json$/);
});
test("a licence number that isn't digits is refused", () => refused(sign("?license_id=1%2F..%2F2&action=purchase")));
test("Freemius down, refusing or replying oddly gives an error, never a key", async () => {
  for (const f of [() => { throw new Error("down"); }, () => new Response("no", { status: 500 }), () => new Response("no", { status: 401 }),
    () => new Response("<html>"), () => Response.json({}), () => Response.json(null)])
    assert.deepEqual(await post(sign(BUY), f), { status: 502, body: { error: "freemius" } });
});
test("without the secrets nothing is accepted", async () => {
  assert.equal((await post(sign(BUY, ""), undefined, { ...env, FREEMIUS_SECRET_KEY: "" })).status, 502);
  assert.equal(calls.length, 0);
});
test("only POST is answered; other addresses stay static", async () => {
  assert.equal((await worker.fetch(new Request("https://shakefreemouse.com/api/activate" + sign(BUY)), env)).status, 405);
  assert.equal(await (await worker.fetch(new Request("https://shakefreemouse.com/nope"), env)).text(), "static");
});
