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

  it("blocks new signups when disabled and limits /api/admin/registration to ADMIN_EMAIL", async () => {
    let allowRegistrations = "false";
    const mockDb = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => ({
          first: async () => {
            if (sql.includes("FROM users WHERE id")) {
              const id = String(args[0] ?? "");
              if (id === "admin-1") {
                return { id: "admin-1", email: "owner@example.com", token_version: 0 };
              }
              return { id: "user-1", email: "learner@example.com", token_version: 0 };
            }
            if (sql.includes("SELECT token_version FROM users")) {
              return { token_version: 0 };
            }
            if (sql.includes("FROM rate_limits")) {
              return { count: 1, reset_at: 9999999999 };
            }
            return null;
          },
          all: async () => ({ results: [] }),
          run: async () => {
            if (sql.includes("INSERT INTO app_settings")) {
              allowRegistrations = String(args[0] ?? "true");
            }
            return {};
          },
        }),
        first: async () => {
          if (sql.includes("FROM app_settings")) {
            return { value: allowRegistrations };
          }
          return { ok: 1 };
        },
      }),
      batch: async () => [],
    };

    const env = {
      JWT_SECRET: "test-secret",
      ADMIN_EMAIL: "owner@example.com",
      DB: mockDb,
    } as unknown as Env;

    const regBlocked = await worker.fetch(
      new Request("https://example.com/api/auth/register", {
        method: "POST",
        headers: { Origin: "https://example.com", "Content-Type": "application/json" },
        body: JSON.stringify({ email: "new@example.com", password: "Password123!", displayName: "New" }),
      }),
      env
    );
    expect(regBlocked.status).toBe(403);

    const adminUnauth = await worker.fetch(
      new Request("https://example.com/api/admin/registration", {
        method: "POST",
        headers: { Origin: "https://example.com", "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: true }),
      }),
      env
    );
    expect(adminUnauth.status).toBe(401);

    const userJwt = await signSessionJwt({ sub: "user-1", email: "learner@example.com", tv: 0 }, "test-secret");
    const nonAdminRes = await worker.fetch(
      new Request("https://example.com/api/admin/registration", {
        method: "POST",
        headers: {
          Origin: "https://example.com",
          "Content-Type": "application/json",
          Cookie: `gm_session=${userJwt}`,
        },
        body: JSON.stringify({ enabled: true }),
      }),
      env
    );
    expect(nonAdminRes.status).toBe(403);

    const adminJwt = await signSessionJwt({ sub: "admin-1", email: "owner@example.com", tv: 0 }, "test-secret");
    const adminRes = await worker.fetch(
      new Request("https://example.com/api/admin/registration", {
        method: "POST",
        headers: {
          Origin: "https://example.com",
          "Content-Type": "application/json",
          Cookie: `gm_session=${adminJwt}`,
        },
        body: JSON.stringify({ enabled: true }),
      }),
      env
    );
    expect(adminRes.status).toBe(200);
    expect(await adminRes.json()).toEqual({ ok: true, registrationEnabled: true });
    expect(allowRegistrations).toBe("true");
  });

  it("blocks direct /curriculum/* fetches, gates /api/curriculum by auth, and rejects spoofed score submissions", async () => {
    const sampleUnit = {
      id: "a1-c1",
      level: "A1",
      kind: "concept",
      order: 1,
      titleDe: "Konzept 1",
      titleEn: "Concept 1",
      description: "Test",
      goetheFocus: "Test",
      vocab: [
        {
          id: "v1",
          article: "der",
          word: "Mann",
          plural: "Männer",
          partOfSpeech: "Nomen",
          english: "man",
          exampleDe: "Der Mann.",
          exampleEn: "The man.",
        },
      ],
      translations: [],
    };

    const mockEnv = {
      JWT_SECRET: "test-secret",
      ASSETS: {
        fetch: async () => new Response(JSON.stringify(sampleUnit), { status: 200 }),
      },
      DB: {
        prepare: () => ({
          bind: () => ({
            first: async () => ({ token_version: 0 }),
            all: async () => ({ results: [] }),
            run: async () => ({}),
          }),
          first: async () => ({ ok: 1 }),
        }),
        batch: async () => [],
      },
    } as unknown as Env;

    const directCurriculumRes = await worker.fetch(
      new Request("https://example.com/curriculum/a1/a1-c1.json"),
      mockEnv
    );
    expect(directCurriculumRes.status).toBe(403);

    const guestAllowedRes = await worker.fetch(
      new Request("https://example.com/api/curriculum/A1/a1-c1"),
      mockEnv
    );
    expect(guestAllowedRes.status).toBe(200);

    const guestBlockedRes = await worker.fetch(
      new Request("https://example.com/api/curriculum/A1/a1-c2"),
      mockEnv
    );
    expect(guestBlockedRes.status).toBe(403);

    const userJwt = await signSessionJwt({ sub: "user-1", email: "learner@example.com", tv: 0 }, "test-secret");
    const spoofScoreRes = await worker.fetch(
      new Request("https://example.com/api/progress/submit", {
        method: "POST",
        headers: {
          Origin: "https://example.com",
          "Content-Type": "application/json",
          Cookie: `gm_session=${userJwt}`,
        },
        body: JSON.stringify({
          level: "A1",
          topicId: "a1-c1",
          moduleType: "vocab",
          tier: "passive",
          score: 100,
        }),
      }),
      mockEnv
    );
    expect(spoofScoreRes.status).toBe(400);
  });
});
