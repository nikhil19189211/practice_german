import { describe, expect, it, vi } from "vitest";
import {
  generateResetCode,
  hashPassword,
  hashResetCode,
  signSessionJwt,
  verifyPassword,
  verifyResetCodeHash,
  verifySessionJwt,
} from "../auth.ts";
import { sendPasswordResetEmailViaBrevo } from "../email.ts";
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

  it("hashes and verifies 6-digit reset codes and sends Brevo transactional email", async () => {
    const code = generateResetCode();
    expect(code).toMatch(/^\d{6}$/);

    const hash = await hashResetCode("user-99", code, "secret-123");
    expect(await verifyResetCodeHash("user-99", code, hash, "secret-123")).toBe(true);
    expect(await verifyResetCodeHash("user-99", "000001", hash, "secret-123")).toBe(false);
    expect(await verifyResetCodeHash("user-other", code, hash, "secret-123")).toBe(false);

    const missingCfg = await sendPasswordResetEmailViaBrevo(
      {},
      { toEmail: "a@b.de", displayName: "Anna", resetCode: code, ttlMinutes: 15 }
    );
    expect(missingCfg).toEqual({
      ok: false,
      status: 503,
      error: "Password reset email is not configured on the server.",
    });

    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ messageId: "1" }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    try {
      const sent = await sendPasswordResetEmailViaBrevo(
        { apiKey: "xkeysib-test", senderEmail: "noreply@sprachwerk.de", senderName: "Sprachwerk" },
        { toEmail: "learner@example.com", displayName: "Nikhil <script>", resetCode: code, ttlMinutes: 15 }
      );
      expect(sent).toEqual({ ok: true });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe("https://api.brevo.com/v3/smtp/email");
      expect((init.headers as Record<string, string>)["api-key"]).toBe("xkeysib-test");
      expect(String(init.body)).toContain("&lt;script&gt;");
      expect(String(init.body)).toContain(code);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("gates forgot-password on Brevo config and change-password on authentication", async () => {
    const mockDb = {
      prepare: () => ({
        bind: () => ({
          first: async () => ({ count: 1, reset_at: 9999999999 }),
          all: async () => ({ results: [] }),
          run: async () => ({}),
        }),
        first: async () => ({ ok: 1 }),
      }),
      batch: async () => [],
    };

    const unconfiguredEnv = { JWT_SECRET: "test-secret", DB: mockDb } as unknown as Env;
    const forgotNoBrevo = await worker.fetch(
      new Request("https://example.com/api/auth/forgot-password", {
        method: "POST",
        headers: { Origin: "https://example.com", "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@example.com" }),
      }),
      unconfiguredEnv
    );
    expect(forgotNoBrevo.status).toBe(503);

    const changeUnauth = await worker.fetch(
      new Request("https://example.com/api/auth/change-password", {
        method: "POST",
        headers: { Origin: "https://example.com", "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: "OldPass123!", newPassword: "NewPass123!" }),
      }),
      unconfiguredEnv
    );
    expect(changeUnauth.status).toBe(401);
  });
});
