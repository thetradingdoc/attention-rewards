// Offerwall.me postback contract: https://offerwall.me/documentation/postback
//
// Pure helpers only — no secrets, no I/O, no storage, no logging. The route
// supplies the private secret and owns the HTTP status codes.
//
// The provider signs `subId + transId + reward` with the shared secret.
// `status` and the payout are NOT covered by that signature, so a valid
// signature never implies a balance change, a credit or a reversal.

export const POSTBACK_FIELDS = ["subId", "transId", "reward", "status", "signature"];

// Every value is bounded before it is parsed, hashed or compared.
export const MAX_BODY_BYTES = 4096;

const PATTERNS = {
  subId: /^[A-Za-z0-9._:@-]{1,128}$/,
  transId: /^[A-Za-z0-9._:@-]{1,128}$/,
  // Decimal amount exactly as sent: no sign, exponent, spaces or separators.
  reward: /^\d{1,9}(?:\.\d{1,6})?$/,
  status: /^[A-Za-z0-9_-]{1,32}$/,
  signature: /^[0-9a-fA-F]{32}$/,
};

const decodeComponent = (value) => {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    return null;
  }
};

// Strict application/x-www-form-urlencoded parse: duplicate signed fields are
// ambiguous, unknown fields are ignored, and any decode failure is malformed.
export function parsePostbackBody(raw) {
  if (typeof raw !== "string" || raw.length === 0) return { ok: false, reason: "empty_body" };
  if (raw.length > MAX_BODY_BYTES) return { ok: false, reason: "body_too_large" };

  const fields = Object.create(null);
  for (const pair of raw.split("&")) {
    if (pair === "") continue;
    const separator = pair.indexOf("=");
    if (separator <= 0) return { ok: false, reason: "malformed_pair" };

    const key = decodeComponent(pair.slice(0, separator));
    const value = decodeComponent(pair.slice(separator + 1));
    if (key === null || value === null) return { ok: false, reason: "malformed_encoding" };
    if (!POSTBACK_FIELDS.includes(key)) continue;
    if (key in fields) return { ok: false, reason: "duplicate_field" };
    fields[key] = value;
  }

  for (const field of POSTBACK_FIELDS) {
    if (!(field in fields)) return { ok: false, reason: "missing_field" };
    if (!PATTERNS[field].test(fields[field])) return { ok: false, reason: "invalid_field" };
  }

  return {
    ok: true,
    fields: {
      subId: fields.subId,
      transId: fields.transId,
      reward: fields.reward,
      status: fields.status,
      signature: fields.signature,
    },
  };
}

// Reads at most `maxBytes`; a longer body is refused instead of buffered.
export async function readBoundedText(request, maxBytes = MAX_BODY_BYTES) {
  const body = request?.body;
  if (!body) return { ok: true, text: "" };

  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let received = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, reason: "body_too_large" };
      }
      text += decoder.decode(value, { stream: true });
    }
    return { ok: true, text: text + decoder.decode() };
  } catch {
    return { ok: false, reason: "malformed_encoding" };
  }
}

const MD5_S = new Uint8Array([
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14,
  20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6,
  10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]);

const MD5_K = new Uint32Array([
  0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
  0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
  0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
  0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
  0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
  0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
  0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
  0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
]);

const rotateLeft = (value, bits) => ((value << bits) | (value >>> (32 - bits))) >>> 0;

// MD5 as hex, implemented here because the Web Crypto API has no MD5 and the
// route must not depend on a Node-only hash being available at the edge.
export function md5Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const padded = new Uint8Array((((bytes.length + 8) >> 6) + 1) << 6);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const bitLength = bytes.length * 8;
  view.setUint32(padded.length - 8, bitLength >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(bitLength / 4294967296), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const block = new Uint32Array(16);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      block[index] = view.getUint32(offset + index * 4, true);
    }

    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let index = 0; index < 64; index += 1) {
      let mixed;
      let slot;
      if (index < 16) {
        mixed = (b & c) | (~b & d);
        slot = index;
      } else if (index < 32) {
        mixed = (d & b) | (~d & c);
        slot = (5 * index + 1) % 16;
      } else if (index < 48) {
        mixed = b ^ c ^ d;
        slot = (3 * index + 5) % 16;
      } else {
        mixed = c ^ (b | ~d);
        slot = (7 * index) % 16;
      }

      const sum = (a + mixed + MD5_K[index] + block[slot]) >>> 0;
      const rotated = (b + rotateLeft(sum, MD5_S[index])) >>> 0;
      a = d;
      d = c;
      c = b;
      b = rotated;
    }

    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }

  return [a0, b0, c0, d0]
    .map((word) => {
      let hex = "";
      for (let index = 0; index < 4; index += 1) {
        hex += ((word >>> (index * 8)) & 0xff).toString(16).padStart(2, "0");
      }
      return hex;
    })
    .join("");
}

// Compares without leaking where the first difference is.
export function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const length = Math.max(left.length, right.length);
  let difference = left.length ^ right.length;
  for (let index = 0; index < length; index += 1) {
    difference |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return difference === 0;
}

// Only these three signed values are ever hashed: status and payout stay
// unsigned, so they are never used to decide a balance.
export function expectedSignature(fields, secret) {
  return md5Hex(`${fields.subId}${fields.transId}${fields.reward}${secret}`);
}

export function verifyPostbackSignature(fields, secret) {
  if (!fields || typeof secret !== "string" || secret === "") return false;
  return constantTimeEqual(fields.signature.toLowerCase(), expectedSignature(fields, secret));
}