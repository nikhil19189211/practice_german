import { describe, expect, it } from "vitest";
import { hashPassword, signSessionJwt, verifyPassword, verifySessionJwt } from "../auth.ts";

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
    const token = await signSessionJwt({ sub: "user-42", email: "test@goethe.de" }, secret);
    const claims = await verifySessionJwt(token, secret);
    expect(claims).not.toBeNull();
    expect(claims?.sub).toBe("user-42");
    expect(claims?.email).toBe("test@goethe.de");

    const invalid = await verifySessionJwt(token, "wrong-secret");
    expect(invalid).toBeNull();
  });
});
