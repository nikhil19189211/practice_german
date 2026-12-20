import { ACHIEVEMENT_CATALOG } from "../shared/curriculumManifest.ts";
import {
  buildProgressMap,
  computeUnlockedBadgeIds,
  getUnlockBlockerMessage,
  isFirstConceptOfAnyLevel,
  isMasteryQueueModule,
} from "../shared/progression.ts";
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
  type UserProfile,
  type UserProgressSnapshot,
  type VocabMode,
  type WeakItemRecord,
} from "../shared/types.ts";

interface UserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  salt: string;
  xp: number;
  streak_count: number;
  longest_streak: number;
  daily_goal_xp: number;
  daily_xp_earned: number;
  last_active_date: string | null;
}

interface ProgressRow {
  level: CefrLevel;
  topic_id: string;
  module_type: ModuleType;
  tier: ModuleStage;
  best_score: number;
  passed: number;
  attempts: number;
  updated_at: string;
}

interface WeakItemRow {
  item_key: string;
  level: CefrLevel;
  topic_id: string;
  module_type: ModuleType;
  prompt_text: string;
  expected_answer: string;
  miss_count: number;
  resolved: number;
  last_missed_at: string;
}

interface AchievementRow {
  badge_id: string;
  unlocked_at: string;
}

interface LearnedVocabRow {
  vocab_id: string;
  unit_id: string;
  level: CefrLevel;
  passive_learned: number;
  active_learned: number;
  updated_at: string;
}

interface QueueStateRow {
  unit_id: string;
  module_type: ModuleType;
  stage: ModuleStage;
  mastered_ids_json: string;
  total_count: number;
  first_try_correct_count: number;
  attempts_count: number;
  updated_at: string;
}

function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function getPreviousUtcDateString(date = new Date()): string {
  const prev = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  return prev.toISOString().slice(0, 10);
}

function mapUserRow(row: UserRow): UserProfile {
  const today = getUtcDateString();
  const dailyXpEarned = row.last_active_date === today ? row.daily_xp_earned : 0;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    xp: row.xp,
    streakCount: row.streak_count,
    longestStreak: row.longest_streak,
    dailyGoalXp: row.daily_goal_xp,
    dailyXpEarned,
    lastActiveDate: row.last_active_date,
  };
}

export async function findUserByEmail(
  db: D1Database,
  email: string
): Promise<UserRow | null> {
  return db
    .prepare(
      `SELECT id, email, display_name, password_hash, salt, xp, streak_count, longest_streak, daily_goal_xp, daily_xp_earned, last_active_date
       FROM users WHERE email = ?`
    )
    .bind(email.toLowerCase().trim())
    .first<UserRow>();
}

export async function createUser(
  db: D1Database,
  params: { id: string; email: string; displayName: string; passwordHash: string; salt: string }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO users (id, email, display_name, password_hash, salt)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(
      params.id,
      params.email.toLowerCase().trim(),
      params.displayName.trim(),
      params.passwordHash,
      params.salt
    )
    .run();
}

export async function getUserSnapshot(
  db: D1Database,
  userId: string
): Promise<UserProgressSnapshot | null> {
  const userRow = await db
    .prepare(
      `SELECT id, email, display_name, password_hash, salt, xp, streak_count, longest_streak, daily_goal_xp, daily_xp_earned, last_active_date
       FROM users WHERE id = ?`
    )
    .bind(userId)
    .first<UserRow>();

  if (!userRow) return null;

  const [progressRes, weakRes, badgeRes, learnedRes, queueRes] = await Promise.all([
    db
      .prepare(
        `SELECT level, topic_id, module_type, tier, best_score, passed, attempts, updated_at
         FROM module_progress WHERE user_id = ?`
      )
      .bind(userId)
      .all<ProgressRow>(),
    db
      .prepare(
        `SELECT item_key, level, topic_id, module_type, prompt_text, expected_answer, miss_count, resolved, last_missed_at
         FROM weak_items WHERE user_id = ? AND resolved = 0
         ORDER BY last_missed_at DESC LIMIT 80`
      )
      .bind(userId)
      .all<WeakItemRow>(),
    db
      .prepare(`SELECT badge_id, unlocked_at FROM achievements WHERE user_id = ?`)
      .bind(userId)
      .all<AchievementRow>(),
    db
      .prepare(
        `SELECT vocab_id, unit_id, level, passive_learned, active_learned, updated_at
         FROM learned_vocab WHERE user_id = ?`
      )
      .bind(userId)
      .all<LearnedVocabRow>(),
    db
      .prepare(
        `SELECT unit_id, module_type, stage, mastered_ids_json, total_count, first_try_correct_count, attempts_count, updated_at
         FROM unit_queue_state WHERE user_id = ?`
      )
      .bind(userId)
      .all<QueueStateRow>(),
  ]);

  const progress: ProgressRecord[] = progressRes.results.map((r) => ({
    level: r.level,
    topicId: r.topic_id,
    moduleType: r.module_type,
    tier: r.tier,
    bestScore: r.best_score,
    passed: r.passed === 1,
    attempts: r.attempts,
    updatedAt: r.updated_at,
  }));

  const weakItems: WeakItemRecord[] = weakRes.results.map((r) => ({
    itemKey: r.item_key,
    level: r.level,
    topicId: r.topic_id,
    moduleType: r.module_type,
    promptText: r.prompt_text,
    expectedAnswer: r.expected_answer,
    missCount: r.miss_count,
    resolved: r.resolved === 1,
    lastMissedAt: r.last_missed_at,
  }));

  const learnedVocab: LearnedVocabRecord[] = learnedRes.results.map((r) => ({
    vocabId: r.vocab_id,
    unitId: r.unit_id,
    level: r.level,
    passiveLearned: r.passive_learned === 1,
    activeLearned: r.active_learned === 1,
    updatedAt: r.updated_at,
  }));

  const queueStates: UnitQueueState[] = queueRes.results.map((r) => {
    let masteredIds: string[] = [];
    try {
      const parsed = JSON.parse(r.mastered_ids_json);
      if (Array.isArray(parsed)) masteredIds = parsed.filter((x) => typeof x === "string");
    } catch {
      masteredIds = [];
    }
    return {
      unitId: r.unit_id,
      moduleType: r.module_type,
      stage: r.stage,
      masteredIds,
      totalCount: r.total_count,
      firstTryCorrectCount: r.first_try_correct_count,
      attemptsCount: r.attempts_count,
      updatedAt: r.updated_at,
    };
  });

  const earnedMap = new Map(badgeRes.results.map((b) => [b.badge_id, b.unlocked_at]));
  const achievements: AchievementBadge[] = ACHIEVEMENT_CATALOG.map((badge) => ({
    ...badge,
    unlockedAt: earnedMap.get(badge.id),
  }));

  return {
    user: mapUserRow(userRow),
    progress,
    weakItems,
    achievements,
    learnedVocab,
    queueStates,
  };
}

export async function recordVocabWordMastery(
  db: D1Database,
  params: {
    userId: string;
    vocabIds: string[];
    unitId: string;
    level: CefrLevel;
    mode: VocabMode;
  }
): Promise<void> {
  if (params.vocabIds.length === 0) return;
  const isPassive = params.mode === "passive" ? 1 : 0;
  const isActive = params.mode === "active" ? 1 : 0;

  const stmts = params.vocabIds.slice(0, 200).map((vocabId) =>
    db
      .prepare(
        `INSERT INTO learned_vocab (user_id, vocab_id, unit_id, level, passive_learned, active_learned, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
         ON CONFLICT (user_id, vocab_id) DO UPDATE SET
           passive_learned = MAX(learned_vocab.passive_learned, excluded.passive_learned),
           active_learned = MAX(learned_vocab.active_learned, excluded.active_learned),
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
      )
      .bind(params.userId, vocabId, params.unitId, params.level, isPassive, isActive)
  );

  await db.batch(stmts);
}

export async function saveUnitQueueState(
  db: D1Database,
  params: {
    userId: string;
    unitId: string;
    moduleType: ModuleType;
    stage: ModuleStage;
    masteredIds: string[];
    totalCount: number;
    firstTryCorrectCount: number;
    attemptsCount: number;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO unit_queue_state (user_id, unit_id, module_type, stage, mastered_ids_json, total_count, first_try_correct_count, attempts_count, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT (user_id, unit_id, module_type, stage) DO UPDATE SET
         mastered_ids_json = excluded.mastered_ids_json,
         total_count = excluded.total_count,
         first_try_correct_count = excluded.first_try_correct_count,
         attempts_count = excluded.attempts_count,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
    )
    .bind(
      params.userId,
      params.unitId,
      params.moduleType,
      params.stage,
      JSON.stringify(params.masteredIds),
      params.totalCount,
      params.firstTryCorrectCount,
      params.attemptsCount
    )
    .run();
}

export async function recordModuleSubmission(
  db: D1Database,
  params: {
    userId: string;
    level: CefrLevel;
    topicId: string;
    moduleType: ModuleType;
    tier: ModuleStage;
    score: number;
    missedItems: MissedItemInput[];
    masteredVocabIds?: string[];
  }
): Promise<{ ok: true; data: SubmitOutcome } | { ok: false; status: number; error: string }> {
  const existing = await getUserSnapshot(db, params.userId);
  if (!existing) {
    return { ok: false, status: 404, error: "User account not found." };
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(params.score)));
  const progressMap = buildProgressMap(existing.progress);

  const blocker = getUnlockBlockerMessage(
    progressMap,
    params.level,
    params.topicId,
    params.moduleType,
    params.tier
  );
  if (blocker) {
    return { ok: false, status: 403, error: blocker };
  }

  // Mastery queues (vocab & sentence translation) pass when the entire queue is completed
  const passed = isMasteryQueueModule(params.moduleType)
    ? true
    : clampedScore >= PASS_THRESHOLD;
  const existingRec = progressMap.get(
    `${params.level}:${params.topicId}:${params.moduleType}:${params.tier}`
  );
  const wasAlreadyPassed = Boolean(existingRec?.passed);

  let xpEarned = passed ? (wasAlreadyPassed ? 15 : 50) : 10;
  if (passed && clampedScore === 100 && !wasAlreadyPassed) {
    xpEarned += 20;
  }

  const today = getUtcDateString();
  const yesterday = getPreviousUtcDateString();
  const prevDate = existing.user.lastActiveDate;

  let nextStreak = existing.user.streakCount;
  if (prevDate === today) {
    nextStreak = Math.max(1, nextStreak);
  } else if (prevDate === yesterday) {
    nextStreak = nextStreak + 1;
  } else {
    nextStreak = 1;
  }
  const nextLongest = Math.max(existing.user.longestStreak, nextStreak);
  const nextDailyXp = (prevDate === today ? existing.user.dailyXpEarned : 0) + xpEarned;

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO module_progress (user_id, level, topic_id, module_type, tier, best_score, passed, attempts, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
         ON CONFLICT (user_id, level, topic_id, module_type, tier) DO UPDATE SET
           best_score = MAX(module_progress.best_score, excluded.best_score),
           passed = MAX(module_progress.passed, excluded.passed),
           attempts = module_progress.attempts + 1,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
      )
      .bind(
        params.userId,
        params.level,
        params.topicId,
        params.moduleType,
        params.tier,
        clampedScore,
        passed ? 1 : 0
      ),
    db
      .prepare(
        `UPDATE users
         SET xp = xp + ?,
             streak_count = ?,
             longest_streak = ?,
             daily_xp_earned = ?,
             last_active_date = ?
         WHERE id = ?`
      )
      .bind(xpEarned, nextStreak, nextLongest, nextDailyXp, today, params.userId),
  ];

  for (const item of params.missedItems.slice(0, 40)) {
    statements.push(
      db
        .prepare(
          `INSERT INTO weak_items (user_id, item_key, level, topic_id, module_type, prompt_text, expected_answer, miss_count, resolved, last_missed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
           ON CONFLICT (user_id, item_key) DO UPDATE SET
             miss_count = weak_items.miss_count + 1,
             resolved = 0,
             prompt_text = excluded.prompt_text,
             expected_answer = excluded.expected_answer,
             last_missed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
        )
        .bind(
          params.userId,
          item.itemKey,
          params.level,
          params.topicId,
          params.moduleType,
          item.promptText.slice(0, 240),
          item.expectedAnswer.slice(0, 240)
        )
    );
  }

  await db.batch(statements);

  if (
    params.moduleType === "vocab" &&
    (params.tier === "passive" || params.tier === "active") &&
    Array.isArray(params.masteredVocabIds) &&
    params.masteredVocabIds.length > 0
  ) {
    await recordVocabWordMastery(db, {
      userId: params.userId,
      vocabIds: params.masteredVocabIds,
      unitId: params.topicId,
      level: params.level,
      mode: params.tier,
    });
  }

  const updated = await getUserSnapshot(db, params.userId);
  if (!updated) {
    return { ok: false, status: 500, error: "Failed to load updated progress." };
  }

  const alreadyEarned = new Set(
    updated.achievements.filter((a) => a.unlockedAt).map((a) => a.id)
  );
  const computedBadges = computeUnlockedBadgeIds(updated.user, updated.progress);
  const newBadgeIds = computedBadges.filter((id) => !alreadyEarned.has(id));

  if (newBadgeIds.length > 0) {
    await db.batch(
      newBadgeIds.map((badgeId) =>
        db
          .prepare(`INSERT OR IGNORE INTO achievements (user_id, badge_id) VALUES (?, ?)`)
          .bind(params.userId, badgeId)
      )
    );
  }

  const finalSnapshot =
    newBadgeIds.length > 0 ? (await getUserSnapshot(db, params.userId)) ?? updated : updated;

  const newlyEarnedBadges = finalSnapshot.achievements.filter((a) => newBadgeIds.includes(a.id));

  return {
    ok: true,
    data: {
      snapshot: finalSnapshot,
      passed,
      xpEarned,
      newlyEarnedBadges,
    },
  };
}

export async function resolveWeakItem(
  db: D1Database,
  userId: string,
  itemKey: string
): Promise<void> {
  await db
    .prepare(`UPDATE weak_items SET resolved = 1 WHERE user_id = ? AND item_key = ?`)
    .bind(userId, itemKey)
    .run();
}

export async function updateDailyGoal(
  db: D1Database,
  userId: string,
  dailyGoalXp: number
): Promise<void> {
  const clamped = Math.max(50, Math.min(500, Math.round(dailyGoalXp)));
  await db.prepare(`UPDATE users SET daily_goal_xp = ? WHERE id = ?`).bind(clamped, userId).run();
}

export async function importGuestTopicOneProgress(
  db: D1Database,
  userId: string,
  guestRecords: ProgressRecord[]
): Promise<void> {
  const validGuest = guestRecords.filter(
    (r) => isFirstConceptOfAnyLevel(r.topicId) && r.bestScore >= 0 && r.bestScore <= 100
  );
  if (validGuest.length === 0) return;

  for (const rec of validGuest) {
    await recordModuleSubmission(db, {
      userId,
      level: rec.level,
      topicId: rec.topicId,
      moduleType: rec.moduleType,
      tier: rec.tier,
      score: rec.bestScore,
      missedItems: [],
    });
  }
}
