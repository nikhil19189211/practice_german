import { ACHIEVEMENT_CATALOG } from "../../shared/curriculumManifest.ts";
import {
  buildProgressMap,
  computeStageCompletionXp,
  computeUnlockedBadgeIds,
  getUnlockBlockerMessage,
  isFirstConceptOfAnyLevel,
  isMasteryQueueModule,
  XP_PER_TRANSLATION,
  XP_PER_VOCAB,
} from "../../shared/progression.ts";
import {
  PASS_THRESHOLD,
  type AchievementBadge,
  type CefrLevel,
  type LearnedVocabRecord,
  type MissedItemInput,
  type ModuleStage,
  type ModuleType,
  type ProgressRecord,
  type SubmitOutcome,
  type UnitQueueState,
  type UserProgressSnapshot,
  type VocabMode,
  type WeakItemRecord,
} from "../../shared/types.ts";

const GUEST_STORAGE_KEY = "goethemeister_guest_snapshot_v2";

function createDefaultGuestSnapshot(): UserProgressSnapshot {
  return {
    user: {
      id: "guest",
      email: "guest@local",
      displayName: "Gast-Lerner (A1 Concept 1 Preview)",
      username: null,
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
    learnedVocab: [],
    queueStates: [],
    masteredTranslationIds: [],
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
    return {
      ...createDefaultGuestSnapshot(),
      ...parsed,
      learnedVocab: Array.isArray(parsed.learnedVocab) ? parsed.learnedVocab : [],
      queueStates: Array.isArray(parsed.queueStates) ? parsed.queueStates : [],
      masteredTranslationIds: Array.isArray(parsed.masteredTranslationIds)
        ? parsed.masteredTranslationIds
        : [],
    };
  } catch {
    return createDefaultGuestSnapshot();
  }
}

function applyGuestXp(user: UserProgressSnapshot["user"], xpEarned: number, today: string) {
  if (xpEarned <= 0) return user;
  const prevDate = user.lastActiveDate;
  const streakCount = prevDate === today ? Math.max(1, user.streakCount) : 1;
  const longestStreak = Math.max(user.longestStreak, streakCount);
  const dailyXpEarned =
    (prevDate === today ? user.dailyXpEarned : 0) + xpEarned;
  return {
    ...user,
    xp: user.xp + xpEarned,
    streakCount,
    longestStreak,
    dailyXpEarned,
    lastActiveDate: today,
  };
}

export function saveGuestSnapshot(snapshot: UserProgressSnapshot): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearGuestSnapshot(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(GUEST_STORAGE_KEY);
}

export function saveGuestVocabMastery(params: {
  vocabIds: string[];
  unitId: string;
  level: CefrLevel;
  mode: VocabMode;
}): UserProgressSnapshot {
  const snapshot = loadGuestSnapshot();
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const map = new Map<string, LearnedVocabRecord>(
    snapshot.learnedVocab.map((v) => [v.vocabId, v])
  );
  let newlyLearnedCount = 0;
  for (const vocabId of params.vocabIds) {
    const prev = map.get(vocabId);
    if (!prev?.passiveLearned && !prev?.activeLearned) {
      newlyLearnedCount += 1;
    }
    map.set(vocabId, {
      vocabId,
      unitId: params.unitId,
      level: params.level,
      passiveLearned: (prev?.passiveLearned ?? false) || params.mode === "passive",
      activeLearned: (prev?.activeLearned ?? false) || params.mode === "active",
      updatedAt: now,
    });
  }
  const xpAwarded = newlyLearnedCount * XP_PER_VOCAB;
  const next = {
    ...snapshot,
    user: applyGuestXp(snapshot.user, xpAwarded, today),
    learnedVocab: Array.from(map.values()),
  };
  saveGuestSnapshot(next);
  return next;
}

export function saveGuestQueueState(params: {
  unitId: string;
  moduleType: ModuleType;
  stage: ModuleStage;
  masteredIds: string[];
  totalCount: number;
  firstTryCorrectCount: number;
  attemptsCount: number;
}): UserProgressSnapshot {
  const snapshot = loadGuestSnapshot();
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const nextEntry: UnitQueueState = {
    ...params,
    updatedAt: now,
  };
  const nextQueues = snapshot.queueStates.filter(
    (q) =>
      !(
        q.unitId === params.unitId &&
        q.moduleType === params.moduleType &&
        q.stage === params.stage
      )
  );
  nextQueues.push(nextEntry);

  let nextUser = snapshot.user;
  let nextMasteredTranslations = snapshot.masteredTranslationIds ?? [];
  if (params.moduleType === "translation" && params.masteredIds.length > 0) {
    const existingSet = new Set(nextMasteredTranslations);
    const newlyMastered = params.masteredIds.filter((id) => !existingSet.has(id));
    if (newlyMastered.length > 0) {
      nextMasteredTranslations = [...nextMasteredTranslations, ...newlyMastered];
      nextUser = applyGuestXp(nextUser, newlyMastered.length * XP_PER_TRANSLATION, today);
    }
  }

  const next = {
    ...snapshot,
    user: nextUser,
    queueStates: nextQueues,
    masteredTranslationIds: nextMasteredTranslations,
  };
  saveGuestSnapshot(next);
  return next;
}

export function submitGuestModuleScore(params: {
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  tier: ModuleStage;
  score: number;
  missedItems: MissedItemInput[];
  masteredVocabIds?: string[];
}): { ok: true; data: SubmitOutcome } | { ok: false; error: string } {
  let snapshot = loadGuestSnapshot();
  if (!isFirstConceptOfAnyLevel(params.topicId)) {
    return {
      ok: false,
      error: "Create a free account to unlock and save progress beyond A1 Concept 1.",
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

  if (
    params.moduleType === "vocab" &&
    (params.tier === "passive" || params.tier === "active") &&
    Array.isArray(params.masteredVocabIds) &&
    params.masteredVocabIds.length > 0
  ) {
    snapshot = saveGuestVocabMastery({
      vocabIds: params.masteredVocabIds,
      unitId: params.topicId,
      level: params.level,
      mode: params.tier,
    });
  }

  const clamped = Math.max(0, Math.min(100, Math.round(params.score)));
  const passed = isMasteryQueueModule(params.moduleType) ? true : clamped >= PASS_THRESHOLD;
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
  const xpEarned = computeStageCompletionXp({
    moduleType: params.moduleType,
    tier: params.tier,
    score: clamped,
    passed,
    wasAlreadyPassed: wasPassed,
  });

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

  const nextUser = applyGuestXp(snapshot.user, xpEarned, today);

  const earnedIds = new Set(computeUnlockedBadgeIds(nextUser, nextProgress));
  const achievements: AchievementBadge[] = snapshot.achievements.map((b) => ({
    ...b,
    unlockedAt: b.unlockedAt ?? (earnedIds.has(b.id) ? now : undefined),
  }));
  const newlyEarnedBadges = achievements.filter(
    (b) => b.unlockedAt === now && !snapshot.achievements.find((old) => old.id === b.id)?.unlockedAt
  );

  const nextSnapshot: UserProgressSnapshot = {
    user: nextUser,
    progress: nextProgress,
    weakItems: Array.from(weakMap.values()),
    achievements,
    learnedVocab: snapshot.learnedVocab,
    queueStates: snapshot.queueStates,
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
