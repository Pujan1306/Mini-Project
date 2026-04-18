import { userTable } from "@/db/schema";
import { JWTPayload } from "@/types/types";

const base64Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

const utf8ToBytes = (str: string) => {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let codePoint = str.charCodeAt(i);

    // handle surrogate pairs
    if (codePoint >= 0xd800 && codePoint <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        codePoint = 0x10000 + ((codePoint - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }

    if (codePoint <= 0x7f) {
      bytes.push(codePoint);
    } else if (codePoint <= 0x7ff) {
      bytes.push(0xc0 | (codePoint >> 6));
      bytes.push(0x80 | (codePoint & 0x3f));
    } else if (codePoint <= 0xffff) {
      bytes.push(0xe0 | (codePoint >> 12));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3f));
      bytes.push(0x80 | (codePoint & 0x3f));
    } else {
      bytes.push(0xf0 | (codePoint >> 18));
      bytes.push(0x80 | ((codePoint >> 12) & 0x3f));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3f));
      bytes.push(0x80 | (codePoint & 0x3f));
    }
  }
  return bytes;
};

const bytesToUtf8 = (bytes: number[]) => {
  let out = "";
  for (let i = 0; i < bytes.length; ) {
    const b0 = bytes[i++]!;
    if ((b0 & 0x80) === 0) {
      out += String.fromCharCode(b0);
      continue;
    }
    if ((b0 & 0xe0) === 0xc0) {
      const b1 = bytes[i++]!;
      const codePoint = ((b0 & 0x1f) << 6) | (b1 & 0x3f);
      out += String.fromCharCode(codePoint);
      continue;
    }
    if ((b0 & 0xf0) === 0xe0) {
      const b1 = bytes[i++]!;
      const b2 = bytes[i++]!;
      const codePoint = ((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f);
      out += String.fromCharCode(codePoint);
      continue;
    }
    // 4-byte
    const b1 = bytes[i++]!;
    const b2 = bytes[i++]!;
    const b3 = bytes[i++]!;
    const codePoint =
      ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
    const cp = codePoint - 0x10000;
    out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
  }
  return out;
};

const base64EncodeBytes = (bytes: number[]) => {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] ?? 0;
    const b1 = bytes[i + 1] ?? 0;
    const b2 = bytes[i + 2] ?? 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;

    out += base64Alphabet[(triplet >> 18) & 0x3f];
    out += base64Alphabet[(triplet >> 12) & 0x3f];
    out += i + 1 < bytes.length ? base64Alphabet[(triplet >> 6) & 0x3f] : "=";
    out += i + 2 < bytes.length ? base64Alphabet[triplet & 0x3f] : "=";
  }
  return out;
};

const base64DecodeToBytes = (b64: string) => {
  const clean = b64.replace(/\s/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = clean[i];
    const c1 = clean[i + 1];
    const c2 = clean[i + 2];
    const c3 = clean[i + 3];
    if (!c0 || !c1) break;

    const v0 = base64Alphabet.indexOf(c0);
    const v1 = base64Alphabet.indexOf(c1);
    const v2 = c2 === "=" || !c2 ? 0 : base64Alphabet.indexOf(c2);
    const v3 = c3 === "=" || !c3 ? 0 : base64Alphabet.indexOf(c3);

    const triplet = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    bytes.push((triplet >> 16) & 0xff);
    if (c2 !== "=") bytes.push((triplet >> 8) & 0xff);
    if (c3 !== "=") bytes.push(triplet & 0xff);
  }
  return bytes;
};

const base64UrlEncode = (input: string) => {
  return base64EncodeBytes(utf8ToBytes(input))
    .replace(/=+$/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
};

const base64UrlDecode = (input: string) => {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (base64.length % 4)) % 4;
  const padded = base64 + "=".repeat(padLength);
  return bytesToUtf8(base64DecodeToBytes(padded));
};

// Lightweight, synchronous signature to avoid Node 'crypto' in Expo.
// This is NOT meant for server-grade security; it's a local integrity check/marker.
const sign = (data: string, secret: string) => {
  let hash = 5381;
  const str = `${data}.${secret}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  // Convert to an unsigned 32-bit hex string
  return (hash >>> 0).toString(16);
};

export const setToken = (user: typeof userTable.$inferInsert) => {
    const secret = (process.env.JWT_SECRET as string) || "";
    const header = { alg: "HS0", typ: "JWT" };
    const payload: JWTPayload = {
      id: String(user.id),
      email: String(user.email),
      name: String(user.name || ""),
    };

    const headerB64 = base64UrlEncode(JSON.stringify(header));
    const payloadB64 = base64UrlEncode(JSON.stringify(payload));
    const signingInput = `${headerB64}.${payloadB64}`;
    const signature = sign(signingInput, secret);
    return `${signingInput}.${signature}`;
} 

export const verifyToken = (token: string): JWTPayload => {
    const secret = (process.env.JWT_SECRET as string) || "";
    const parts = token.split(".");
    if (parts.length !== 3) {
      throw new Error("Invalid token");
    }

    const [headerB64, payloadB64, signature] = parts;
    const signingInput = `${headerB64}.${payloadB64}`;
    const expected = sign(signingInput, secret);
    if (signature !== expected) {
      throw new Error("Invalid token");
    }

    const payloadJson = base64UrlDecode(payloadB64);
    const payload = JSON.parse(payloadJson) as JWTPayload;
    return payload;
}