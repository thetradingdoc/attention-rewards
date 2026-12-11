import test from "node:test";
import assert from "node:assert/strict";
import {
  expectedSignature,
  md5Hex,
  parsePostbackBody,
  verifyPostbackSignature,
} from "./postback.js";
import { handlePostback } from "./postback-handler.js";

// Test-only values. The route never reads these: it reads the server secret,
// so a passing test can never acknowledge a live notification.
const TEST_SECRET = "offerwall-test-secret-not-live";
const ENDPOINT = "https://app.test/api/public-routes/offerwall-postback";

const values = (overrides = {}) => ({
  subId: "user-42",
  transId: "tx-1001",
  reward: "0.35",
  status: "1",
  ...overrides,
});

const encode = (fields) => new URLSearchParams(fields).toString();

const signedBody = (overrides = {}) => {
  const fields = values(overrides);
  return encode({ ...fields, signature: expectedSignature(fields, TEST_SECRET) });
};

const post = (body, init = {}) =>
  new Request(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    ...init,
  });

const call = (request, secret = TEST_SECRET) => handlePostback({ request, secret });

test("hashes with MD5", () => {
  assert.equal(md5Hex(""), "d41d8cd98f00b204e9800998ecf8427e");
  assert.equal(md5Hex("abc"), "900150983cd24fb0d6963f7d28e17f72");
  assert.equal(
    md5Hex("The quick brown fox jumps over the lazy dog"),
    "9e107d9d372bb6826bd81d3542a419d6",
  );
  assert.equal(md5Hex("a".repeat(200)).length, 32);
});

test("parses the documented raw form body", () => {
  const parsed = parsePostbackBody(signedBody());
  assert.equal(parsed.ok, true);
  assert.equal(parsed.fields.subId, "user-42");
  assert.equal(parsed.fields.transId, "tx-1001");
  assert.equal(parsed.fields.reward, "0.35");
  assert.equal(parsed.fields.status, "1");
  assert.match(parsed.fields.signature, /^[0-9a-f]{32}$/);

  // Field order is irrelevant and unknown fields are ignored, not echoed.
  const reordered = parsePostbackBody(`signature=${parsed.fields.signature}&status=1&reward=0.35&transId=tx-1001&subId=user-42&extra=x`);
  assert.equal(reordered.ok, true);
});

test("rejects malformed raw input", () => {
  const cases = [
    "",
    "subId=user-42&transId=tx-1001&reward=0.35&status=1", // missing signature
    "subId=user-42&transId=tx-1001&reward=0.35", // missing fields
    "subId", // no separator
    "=user-42", // empty key
    "subId=user-42&subId=user-42", // duplicate signed field
    "subId=%ZZ&transId=tx-1001&reward=0.35&status=1&signature=0123456789abcdef0123456789abcdef",
    "subId=user-42&transId=tx-1001&reward=1e5&status=1&signature=0123456789abcdef0123456789abcdef",
    "subId=user-42&transId=tx-1001&reward=-1&status=1&signature=0123456789abcdef0123456789abcdef",
    "subId=user 42&transId=tx-1001&reward=0.35&status=1&signature=0123456789abcdef0123456789abcdef",
    "subId=user-42&transId=tx-1001&reward=0.35&status=1&signature=0123456789abcdef0123456789abcde",
    `pad=${"a".repeat(5000)}`,
  ];

  for (const raw of cases) {
    assert.equal(parsePostbackBody(raw).ok, false, raw.slice(0, 40));
  }
});

test("verifies only the three signed fields", () => {
  const fields = { ...values(), signature: expectedSignature(values(), TEST_SECRET) };
  assert.equal(verifyPostbackSignature(fields, TEST_SECRET), true);
  assert.equal(verifyPostbackSignature({ ...fields, signature: fields.signature.toUpperCase() }, TEST_SECRET), true);

  for (const tampered of [{ subId: "user-43" }, { transId: "tx-1002" }, { reward: "9.99" }]) {
    assert.equal(verifyPostbackSignature({ ...fields, ...tampered }, TEST_SECRET), false);
  }

  // status is outside the signature: it can never make a signature valid.
  assert.equal(expectedSignature({ ...values(), status: "2" }, TEST_SECRET), expectedSignature(values(), TEST_SECRET));
  assert.equal(expectedSignature(values({ reward: "0.36" }), TEST_SECRET) === expectedSignature(values(), TEST_SECRET), false);

  assert.equal(verifyPostbackSignature(fields, ""), false);
  assert.equal(verifyPostbackSignature(fields, undefined), false);
});

test("fails by method", async () => {
  for (const method of ["GET", "PUT", "PATCH", "DELETE"]) {
    const response = await call(new Request(ENDPOINT, { method }));
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "POST");
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});

test("fails closed when the secret is not configured", async () => {
  for (const secret of [undefined, null, "", "   "]) {
    const response = await call(post(signedBody()), secret);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { error: "unavailable" });
  }
});

test("rejects a body that is not a raw form", async () => {
  const json = await call(
    new Request(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(values()),
    }),
  );
  assert.equal(json.status, 400);
  assert.deepEqual(await json.json(), { error: "bad_request" });

  const noType = await call(new Request(ENDPOINT, { method: "POST", body: signedBody() }));
  assert.equal(noType.status, 400);
});

test("rejects malformed bodies and oversized bodies", async () => {
  for (const body of ["", "subId=user-42", "subId=user-42&subId=user-42", "subId=%ZZ"]) {
    assert.equal((await call(post(body))).status, 400);
  }

  const oversized = await call(post(`pad=${"a".repeat(5000)}`));
  assert.equal(oversized.status, 400);
  assert.equal(oversized.headers.get("cache-control"), "no-store");
});

test("rejects a bogus or missing signature", async () => {
  const bogus = await call(
    post(
      encode({ ...values(), signature: "0123456789abcdef0123456789abcdef" }),
    ),
  );
  assert.equal(bogus.status, 401);
  assert.equal(bogus.headers.get("cache-control"), "no-store");
  assert.deepEqual(await bogus.json(), { error: "unauthorized" });

  const missing = await call(post(encode(values())));
  assert.equal(missing.status, 400);

  const unsignedSecret = await call(post(signedBody()), "different-secret");
  assert.equal(unsignedSecret.status, 401);
});

test("never acknowledges a valid notification while no durable store is wired", async () => {
  const response = await call(post(signedBody()));
  assert.equal(response.status, 503);
  assert.notEqual(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");

  const text = await response.text();
  assert.deepEqual(JSON.parse(text), { error: "unavailable" });
  assert.equal(text.includes("user-42"), false);
  assert.equal(text.includes("tx-1001"), false);
  assert.equal(text.includes("0.35"), false);
  assert.equal(text.includes(TEST_SECRET), false);
  assert.equal(/"ok"/.test(text), false);
});