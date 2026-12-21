import { describe, expect, it } from "vitest";
import { hashPassword, signSessionJwt, verifyPassword, verifySessionJwt } from "../auth.ts";
import worker from "../index.ts";

describe("Worker Auth Crypto (PBKDF2 + HS256 JWT)", () => {
  it("hashes and verifies passwords with random salt", async () => {
    const { hashHex, saltHex } = await hashPassword("GoethePass123!");
    expect(hashHex).toHaveLength(64);
    expect(saltHex).toHaveLength(32);

    expect(await verifyPassword("GoethePass123!", hashHex, saltHex)).toBe(true);
    expect(await verifyPassword("WrongPass123!", hashHex, saltHex)).toBe(false);
  });

  it("signs and verifies HS256 JWT tokens", async () => {
    const secret = "test-secret-key-for-vitest";
    const token = await signSessionJwt({ sub: "user-42", email: "test@goethe.de", tv: 2 }, secret);
    const claims = await verifySessionJwt(token, secret);
    expect(claims).not.toBeNull();
    expect(claims?.sub).toBe("user-42");
    expect(claims?.email).toBe("test@goethe.de");
    expect(claims?.tv).toBe(2);

    const invalid = await verifySessionJwt(token, "wrong-secret");
    expect(invalid).toBeNull();

    // Reject alg mismatch even if somehow re-signed with wrong header
    const [, payload, sig] = token.split(".");
    const badHeader = btoa(JSON.stringify({ alg: "none", typ: "JWT" })).replace(/=+$/, "");
    expect(await verifySessionJwt(`${badHeader}.${payload}.${sig}`, secret)).toBeNull();
  });

  it("enforces security headers, Origin check, Content-Type, and JSON error handling", async () => {
    const mockEnv = {
      JWT_SECRET: "test-secret",
      DB: {
        prepare: () => ({
          bind: () => ({ first: async () => null, all: async () => ({ results: [] }), run: async () => ({}) }),
          first: async () => ({ ok: 1 }),
        }),
      },
    } as unknown as Env;

    const healthRes = await worker.fetch(new Request("https://example.com/api/health"), mockEnv);
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toEqual({ status: "ok" });
    expect(healthRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(healthRes.headers.get("X-Frame-Options")).toBe("DENY");
    expect(healthRes.headers.get("Strict-Transport-Security")).toContain("max-age=31536000");

    const csrfRes = await worker.fetch(
      new Request("https://example.com/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      }),
      mockEnv
    );
    expect(csrfRes.status).toBe(403);

    const ctRes = await worker.fetch(
      new Request("https://example.com/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://example.com", "Content-Type": "text/plain" },
      }),
      mockEnv
    );
    expect(ctRes.status).toBe(415);
  });
});
