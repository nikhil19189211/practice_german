const PBKDF2_ITERATIONS = 65_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;
export const SESSION_COOKIE_NAME = "gm_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function hashPassword(
  password: string,
  existingSaltHex?: string
): Promise<{ hashHex: string; saltHex: string }> {
  const saltBytes = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : crypto.getRandomValues(new Uint8Array(SALT_BYTES));

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    HASH_BITS
  );

  return {
    hashHex: bytesToHex(new Uint8Array(derivedBits)),
    saltHex: existingSaltHex ?? bytesToHex(saltBytes),
  };
}

async function timingSafeEqualStrings(left: string, right: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(left)),
    crypto.subtle.digest("SHA-256", encoder.encode(right)),
  ]);
  const subtleWithTiming = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView) => boolean;
  };
  if (typeof subtleWithTiming.timingSafeEqual === "function") {
    return subtleWithTiming.timingSafeEqual(a, b);
  }
  const bytesA = new Uint8Array(a);
  const bytesB = new Uint8Array(b);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export async function verifyPassword(
  password: string,
  storedHashHex: string,
  saltHex: string
): Promise<boolean> {
  const { hashHex } = await hashPassword(password, saltHex);
  return timingSafeEqualStrings(hashHex, storedHashHex);
}

const DUMMY_SALT_HEX = "0123456789abcdef0123456789abcdef";
const DUMMY_HASH_HEX = "0000000000000000000000000000000000000000000000000000000000000000";

export async function burnDummyPasswordVerify(password: string): Promise<void> {
  await verifyPassword(password, DUMMY_HASH_HEX, DUMMY_SALT_HEX);
}

export function generateResetCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(buf[0] % 1_000_000).padStart(6, "0");
}

export async function hashResetCode(userId: string, code: string, secret: string): Promise<string> {
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`reset:${userId}:${code}`)
  );
  return bytesToHex(new Uint8Array(sig));
}

export async function verifyResetCodeHash(
  userId: string,
  code: string,
  storedHashHex: string,
  secret: string
): Promise<boolean> {
  const candidateHex = await hashResetCode(userId, code, secret);
  return timingSafeEqualStrings(candidateHex, storedHashHex);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export interface SessionClaims {
  sub: string;
  email: string;
  exp: number;
  tv?: number;
}

export async function signSessionJwt(
  claims: Omit<SessionClaims, "exp">,
  secret: string
): Promise<string> {
  const header = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payloadObj: SessionClaims = {
    ...claims,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const data = `${header}.${payload}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return `${data}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifySessionJwt(
  token: string,
  secret: string
): Promise<SessionClaims | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;

  try {
    const key = await importHmacKey(secret);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      new TextEncoder().encode(`${header}.${payload}`)
    );
    if (!valid) return null;

    const headerObj = JSON.parse(new TextDecoder().decode(fromBase64Url(header))) as {
      alg?: string;
      typ?: string;
    };
    if (headerObj.alg !== "HS256" || headerObj.typ !== "JWT") {
      return null;
    }

    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as SessionClaims;
    if (
      typeof claims.sub !== "string" ||
      claims.sub.length === 0 ||
      typeof claims.exp !== "number" ||
      !Number.isFinite(claims.exp) ||
      claims.exp < Math.floor(Date.now() / 1000) ||
      (claims.tv !== undefined && (typeof claims.tv !== "number" || !Number.isInteger(claims.tv) || claims.tv < 0))
    ) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export function buildSessionCookieHeader(token: string, requestUrl: string, maxAge = SESSION_TTL_SECONDS): string {
  const isHttps = new URL(requestUrl).protocol === "https:";
  const securePart = isHttps ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${securePart}`;
}

export function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const rawPair of cookieHeader.split(";")) {
    const [k, ...rest] = rawPair.trim().split("=");
    if (k === name) {
      return rest.join("=") || null;
    }
  }
  return null;
}
