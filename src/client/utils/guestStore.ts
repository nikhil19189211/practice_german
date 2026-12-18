import { ACHIEVEMENT_CATALOG } from "../../shared/curriculumManifest.ts";
import { buildProgressMap, computeUnlockedBadgeIds, getUnlockBlockerMessage } from "../../shared/progression.ts";
import {
  PASS_THRESHOLD,
  type AchievementBadge,
  type CefrLevel,
  type DifficultyTier,
  type MissedItemInput,
  type ModuleType,
  type ProgressRecord,
  type SubmitOutcome,
  type UserProgressSnapshot,
  type WeakItemRecord,
} from "../../shared/types.ts";

const GUEST_STORAGE_KEY = "goethemeister_guest_snapshot_v1";

function createDefaultGuestSnapshot(): UserProgressSnapshot {
  return {
    user: {
      id: "guest",
      email: "guest@local",
      displayName: "Gast-Lerner (A1 Topic 1 Preview)",
      xp: 0,
      streakCount: 0,
      longestStreak: 0,
      dailyGoalXp: 150,
      dailyXpEarned: 0,
      lastActiveDate: null,
      isGuest: true,
    },
    progress: [],
    weakItems: [],
    achievements: ACHIEVEMENT_CATALOG.map((b) => ({ ...b })),
  };
}

export function loadGuestSnapshot(): UserProgressSnapshot {
  if (typeof window === "undefined") return createDefaultGuestSnapshot();
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return createDefaultGuestSnapshot();
    const parsed = JSON.parse(raw) as UserProgressSnapshot;
    if (!parsed || !parsed.user || !Array.isArray(parsed.progress)) {
      return createDefaultGuestSnapshot();
    }
    return parsed;
  } catch {
    return createDefaultGuestSnapshot();
  }
}

export function saveGuestSnapshot(snapshot: UserProgressSnapshot): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearGuestSnapshot(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(GUEST_STORAGE_KEY);
}

export function submitGuestModuleScore(params: {
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  tier: DifficultyTier;
  score: number;
  missedItems: MissedItemInput[];
}): { ok: true; data: SubmitOutcome } | { ok: false; error: string } {
  const snapshot = loadGuestSnapshot();
  if (params.level !== "A1" || params.topicId !== "a1-01") {
    return {
      ok: false,
      error: "Create a free account to unlock and save progress beyond A1 Topic 1.",
    };
  }

  const map = buildProgressMap(snapshot.progress);
  const blocker = getUnlockBlockerMessage(
    map,
    params.level,
    params.topicId,
    params.moduleType,
    params.tier
  );
  if (blocker) {
    return { ok: false, error: blocker };
  }

  const clamped = Math.max(0, Math.min(100, Math.round(params.score)));
  const passed = clamped >= PASS_THRESHOLD;
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const existingIdx = snapshot.progress.findIndex(
    (p) =>
      p.level === params.level &&
      p.topicId === params.topicId &&
      p.moduleType === params.moduleType &&
      p.tier === params.tier
  );

  const wasPassed = existingIdx >= 0 && snapshot.progress[existingIdx].passed;
  let xpEarned = passed ? (wasPassed ? 15 : 50) : 10;
  if (passed && clamped === 100 && !wasPassed) xpEarned += 20;

  const updatedRec: ProgressRecord =
    existingIdx >= 0
      ? {
          ...snapshot.progress[existingIdx],
          bestScore: Math.max(snapshot.progress[existingIdx].bestScore, clamped),
          passed: snapshot.progress[existingIdx].passed || passed,
          attempts: snapshot.progress[existingIdx].attempts + 1,
          updatedAt: now,
        }
      : {
          level: params.level,
          topicId: params.topicId,
          moduleType: params.moduleType,
          tier: params.tier,
          bestScore: clamped,
          passed,
          attempts: 1,
          updatedAt: now,
        };

  const nextProgress = [...snapshot.progress];
  if (existingIdx >= 0) nextProgress[existingIdx] = updatedRec;
  else nextProgress.push(updatedRec);

  const weakMap = new Map<string, WeakItemRecord>(
    snapshot.weakItems.map((w) => [w.itemKey, w])
  );
  for (const missed of params.missedItems) {
    const prev = weakMap.get(missed.itemKey);
    weakMap.set(missed.itemKey, {
      itemKey: missed.itemKey,
      level: params.level,
      topicId: params.topicId,
      moduleType: params.moduleType,
      promptText: missed.promptText,
      expectedAnswer: missed.expectedAnswer,
      missCount: prev ? prev.missCount + 1 : 1,
      resolved: false,
      lastMissedAt: now,
    });
  }

  const prevDate = snapshot.user.lastActiveDate;
  const streakCount = prevDate === today ? Math.max(1, snapshot.user.streakCount) : 1;
  const longestStreak = Math.max(snapshot.user.longestStreak, streakCount);
  const dailyXpEarned =
    (prevDate === today ? snapshot.user.dailyXpEarned : 0) + xpEarned;

  const nextUser = {
    ...snapshot.user,
    xp: snapshot.user.xp + xpEarned,
    streakCount,
    longestStreak,
    dailyXpEarned,
    lastActiveDate: today,
  };

  const alreadyBadges = new Set(
    snapshot.achievements.filter((a) => a.unlockedAt).map((a) => a.id)
  );
  const unlockedIds = computeUnlockedBadgeIds(nextUser, nextProgress);
  const newlyEarnedBadges: AchievementBadge[] = [];
  const nextAchievements = ACHIEVEMENT_CATALOG.map((badge) => {
    const existing = snapshot.achievements.find((a) => a.id === badge.id);
    if (existing?.unlockedAt) return existing;
    if (unlockedIds.includes(badge.id)) {
      const earned = { ...badge, unlockedAt: now };
      if (!alreadyBadges.has(badge.id)) newlyEarnedBadges.push(earned);
      return earned;
    }
    return { ...badge };
  });

  const nextSnapshot: UserProgressSnapshot = {
    user: nextUser,
    progress: nextProgress,
    weakItems: Array.from(weakMap.values()).filter((w) => !w.resolved),
    achievements: nextAchievements,
  };

  saveGuestSnapshot(nextSnapshot);
  return {
    ok: true,
    data: {
      snapshot: nextSnapshot,
      passed,
      xpEarned,
      newlyEarnedBadges,
    },
  };
}
