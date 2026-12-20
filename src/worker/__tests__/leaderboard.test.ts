import { describe, expect, it } from "vitest";
import { generateCandidateUsername, getPeriodStartIso } from "../db.ts";

describe("Leaderboard & Username Helpers", () => {
  it("generates name#randomNumber usernames from display names", () => {
    const u1 = generateCandidateUsername("Nikhil Kumar");
    expect(u1).toMatch(/^NikhilKumar#\d{4}$/);

    const u2 = generateCandidateUsername("  Anna#  ", 5);
    expect(u2).toMatch(/^Anna#\d{5}$/);

    const fallback = generateCandidateUsername("   ###  ");
    expect(fallback).toMatch(/^Learner#\d{4}$/);
  });

  it("computes UTC daily, weekly (Monday start), and monthly period boundaries", () => {
    // Sunday, 2026-12-20T14:30:00Z -> Monday of same ISO week is 2026-12-14
    const sunday = new Date("2026-12-20T14:30:00.000Z");
    expect(getPeriodStartIso("daily", sunday)).toBe("2026-12-20T00:00:00.000Z");
    expect(getPeriodStartIso("weekly", sunday)).toBe("2026-12-14T00:00:00.000Z");
    expect(getPeriodStartIso("monthly", sunday)).toBe("2026-12-01T00:00:00.000Z");

    // Monday, 2026-12-14T08:00:00Z -> Monday is 2026-12-14
    const monday = new Date("2026-12-14T08:00:00.000Z");
    expect(getPeriodStartIso("weekly", monday)).toBe("2026-12-14T00:00:00.000Z");
  });
});
