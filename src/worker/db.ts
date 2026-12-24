import { ACHIEVEMENT_CATALOG, getTopicById } from "../shared/curriculumManifest.ts";
import {
  buildProgressMap,
  computeStageCompletionXp,
  computeUnlockedBadgeIds,
  getStagesForModule,
  getUnlockBlockerMessage,
  isGuestAllowedTopic,
  isMasteryQueueModule,
  XP_PER_TRANSLATION,
  XP_PER_VOCAB,
} from "../shared/progression.ts";
import {
  PASS_THRESHOLD,
  type AchievementBadge,
  type CefrLevel,
  type FriendRelationStatus,
  type FriendRequestItem,
  type FriendRequestsResponse,
  type FriendSearchResult,
  type LeaderboardEntry,
  type LeaderboardPeriod,
  type LeaderboardResponse,
  type LeaderboardScope,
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
  username: string | null;
  password_hash: string;
  salt: string;
  token_version: number;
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
    username: row.username ?? null,
    xp: row.xp,
    streakCount: row.streak_count,
    longestStreak: row.longest_streak,
    dailyGoalXp: row.daily_goal_xp,
    dailyXpEarned,
    lastActiveDate: row.last_active_date,
  };
}

function randomDigits(length: number): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const min = 10 ** (length - 1);
  const span = 9 * min;
  return String(min + (buf[0] % span));
}

export function generateCandidateUsername(displayName: string, digits = 4): string {
  const base = displayName
    .trim()
    .replace(/#/g, "")
    .replace(/\s+/g, "")
    .slice(0, 20);
  const cleanName = base.length > 0 ? base : "Learner";
  return `${cleanName}#${randomDigits(digits)}`;
}

async function ensureUserHasUsername(db: D1Database, user: UserRow): Promise<string> {
  if (user.username && user.username.trim().length > 0) {
    return user.username;
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const digits = attempt >= 4 ? 5 : 4;
    const candidate = generateCandidateUsername(user.display_name, digits);
    try {
      await db
        .prepare(`UPDATE users SET username = ? WHERE id = ? AND username IS NULL`)
        .bind(candidate, user.id)
        .run();
      const refreshed = await db
        .prepare(`SELECT username FROM users WHERE id = ?`)
        .bind(user.id)
        .first<{ username: string | null }>();
      if (refreshed?.username) {
        user.username = refreshed.username;
        return refreshed.username;
      }
    } catch {
      // Retry on UNIQUE username collision
    }
  }
  throw new Error("Could not assign unique username.");
}

export async function findUserByEmail(
  db: D1Database,
  email: string
): Promise<UserRow | null> {
  return db
    .prepare(
      `SELECT id, email, display_name, username, password_hash, salt, token_version, xp, streak_count, longest_streak, daily_goal_xp, daily_xp_earned, last_active_date
       FROM users WHERE email = ?`
    )
    .bind(email.toLowerCase().trim())
    .first<UserRow>();
}

export async function findUserById(
  db: D1Database,
  userId: string
): Promise<UserRow | null> {
  return db
    .prepare(
      `SELECT id, email, display_name, username, password_hash, salt, token_version, xp, streak_count, longest_streak, daily_goal_xp, daily_xp_earned, last_active_date
       FROM users WHERE id = ?`
    )
    .bind(userId)
    .first<UserRow>();
}

export async function updateUserPassword(
  db: D1Database,
  userId: string,
  passwordHash: string,
  salt: string
): Promise<number> {
  const row = await db
    .prepare(
      `UPDATE users
       SET password_hash = ?, salt = ?, token_version = token_version + 1
       WHERE id = ?
       RETURNING token_version`
    )
    .bind(passwordHash, salt, userId)
    .first<{ token_version: number }>();
  return row?.token_version ?? 0;
}

export async function createPasswordReset(
  db: D1Database,
  params: { id: string; userId: string; codeHash: string; expiresAt: number }
): Promise<void> {
  const nowSec = Math.floor(Date.now() / 1000);
  await db.batch([
    db
      .prepare(`UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL`)
      .bind(nowSec, params.userId),
    db
      .prepare(
        `INSERT INTO password_resets (id, user_id, code_hash, expires_at)
         VALUES (?, ?, ?, ?)`
      )
      .bind(params.id, params.userId, params.codeHash, params.expiresAt),
  ]);
}

export interface PasswordResetRow {
  id: string;
  user_id: string;
  code_hash: string;
  expires_at: number;
  attempts: number;
}

export async function getActivePasswordReset(
  db: D1Database,
  userId: string
): Promise<PasswordResetRow | null> {
  const nowSec = Math.floor(Date.now() / 1000);
  return db
    .prepare(
      `SELECT id, user_id, code_hash, expires_at, attempts
       FROM password_resets
       WHERE user_id = ? AND used_at IS NULL AND expires_at > ?
       ORDER BY created_at DESC
       LIMIT 1`
    )
    .bind(userId, nowSec)
    .first<PasswordResetRow>();
}

export async function recordPasswordResetFailure(
  db: D1Database,
  resetId: string,
  maxAttempts = 5
): Promise<void> {
  const nowSec = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      `UPDATE password_resets
       SET attempts = attempts + 1,
           used_at = CASE WHEN attempts + 1 >= ? THEN ? ELSE used_at END
       WHERE id = ?`
    )
    .bind(maxAttempts, nowSec, resetId)
    .run();
}

export async function consumePasswordResetAndUpdatePassword(
  db: D1Database,
  params: { resetId: string; userId: string; passwordHash: string; salt: string }
): Promise<void> {
  const nowSec = Math.floor(Date.now() / 1000);
  await db.batch([
    db
      .prepare(`UPDATE password_resets SET used_at = ? WHERE id = ?`)
      .bind(nowSec, params.resetId),
    db
      .prepare(
        `UPDATE users
         SET password_hash = ?, salt = ?, token_version = token_version + 1
         WHERE id = ?`
      )
      .bind(params.passwordHash, params.salt, params.userId),
  ]);
}

export async function getUserTokenVersion(
  db: D1Database,
  userId: string
): Promise<number | null> {
  const row = await db
    .prepare(`SELECT token_version FROM users WHERE id = ?`)
    .bind(userId)
    .first<{ token_version: number }>();
  return row ? row.token_version : null;
}

export async function incrementUserTokenVersion(
  db: D1Database,
  userId: string
): Promise<void> {
  await db
    .prepare(`UPDATE users SET token_version = token_version + 1 WHERE id = ?`)
    .bind(userId)
    .run();
}

export async function checkRateLimit(
  db: D1Database,
  bucketKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const nextReset = nowSec + windowSeconds;
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (bucket_key, count, reset_at)
       VALUES (?, 1, ?)
       ON CONFLICT (bucket_key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= ? THEN ? ELSE rate_limits.reset_at END
       RETURNING count, reset_at`
    )
    .bind(bucketKey, nextReset, nowSec, nowSec, nextReset)
    .first<{ count: number; reset_at: number }>();

  const count = row?.count ?? 1;
  const resetAt = row?.reset_at ?? nextReset;
  if (count > maxRequests) {
    return { allowed: false, retryAfterSeconds: Math.max(1, resetAt - nowSec) };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function createUser(
  db: D1Database,
  params: { id: string; email: string; displayName: string; passwordHash: string; salt: string }
): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const digits = attempt >= 4 ? 5 : 4;
    const username = generateCandidateUsername(params.displayName, digits);
    try {
      await db
        .prepare(
          `INSERT INTO users (id, email, display_name, username, password_hash, salt)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          params.id,
          params.email.toLowerCase().trim(),
          params.displayName.trim(),
          username,
          params.passwordHash,
          params.salt
        )
        .run();
      return username;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes("username") || msg.toLowerCase().includes("unique")) {
        continue;
      }
      throw err;
    }
  }
  throw new Error("Could not allocate a unique username.");
}

export async function getUserSnapshot(
  db: D1Database,
  userId: string
): Promise<UserProgressSnapshot | null> {
  const userRow = await db
    .prepare(
      `SELECT id, email, display_name, username, password_hash, salt, token_version, xp, streak_count, longest_streak, daily_goal_xp, daily_xp_earned, last_active_date
       FROM users WHERE id = ?`
    )
    .bind(userId)
    .first<UserRow>();

  if (!userRow) return null;
  if (!userRow.username) {
    await ensureUserHasUsername(db, userRow);
  }

  const [progressRes, weakRes, badgeRes, learnedRes, queueRes, pendingReqRes] = await Promise.all([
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
    db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM friendships WHERE friend_id = ? AND status = 'pending'`
      )
      .bind(userId)
      .first<{ cnt: number }>(),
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
    pendingFriendRequests: pendingReqRes?.cnt ?? 0,
  };
}

async function awardUserXp(
  db: D1Database,
  userId: string,
  xpEarned: number
): Promise<void> {
  if (xpEarned <= 0) return;

  const userRow = await db
    .prepare(
      `SELECT streak_count, longest_streak, daily_xp_earned, last_active_date
       FROM users WHERE id = ?`
    )
    .bind(userId)
    .first<{
      streak_count: number;
      longest_streak: number;
      daily_xp_earned: number;
      last_active_date: string | null;
    }>();
  if (!userRow) return;

  const today = getUtcDateString();
  const yesterday = getPreviousUtcDateString();
  const prevDate = userRow.last_active_date;

  let nextStreak = userRow.streak_count;
  if (prevDate === today) {
    nextStreak = Math.max(1, nextStreak);
  } else if (prevDate === yesterday) {
    nextStreak = nextStreak + 1;
  } else {
    nextStreak = 1;
  }
  const nextLongest = Math.max(userRow.longest_streak, nextStreak);
  const nextDailyXp = (prevDate === today ? userRow.daily_xp_earned : 0) + xpEarned;

  await db.batch([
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
      .bind(xpEarned, nextStreak, nextLongest, nextDailyXp, today, userId),
    db
      .prepare(`INSERT INTO xp_events (user_id, xp) VALUES (?, ?)`)
      .bind(userId, xpEarned),
  ]);
}

async function getExistingIdSet(
  db: D1Database,
  sqlPrefix: string,
  userId: string,
  ids: string[]
): Promise<Set<string>> {
  const existing = new Set<string>();
  const chunkSize = 80;
  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize);
    const placeholders = chunk.map(() => "?").join(", ");
    const res = await db
      .prepare(`${sqlPrefix} (${placeholders})`)
      .bind(userId, ...chunk)
      .all<{ id_val: string }>();
    for (const row of res.results) {
      existing.add(row.id_val);
    }
  }
  return existing;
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
): Promise<number> {
  const unit = getTopicById(params.unitId);
  if (!unit || unit.level !== params.level || !unit.modules.includes("vocab") || unit.vocabCount <= 0) {
    return 0;
  }
  const uniqueIds = Array.from(
    new Set(
      params.vocabIds.filter((id) => typeof id === "string" && id.trim().length > 0 && id.length <= 80)
    )
  ).slice(0, unit.vocabCount);
  if (uniqueIds.length === 0) return 0;

  const existingSet = await getExistingIdSet(
    db,
    `SELECT vocab_id AS id_val FROM learned_vocab WHERE user_id = ? AND vocab_id IN`,
    params.userId,
    uniqueIds
  );
  const newCount = uniqueIds.filter((id) => !existingSet.has(id)).length;

  const isPassive = params.mode === "passive" ? 1 : 0;
  const isActive = params.mode === "active" ? 1 : 0;

  const stmts = uniqueIds.map((vocabId) =>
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

  const xpAwarded = newCount * XP_PER_VOCAB;
  if (xpAwarded > 0) {
    await awardUserXp(db, params.userId, xpAwarded);
  }
  return xpAwarded;
}

export async function recordTranslationMastery(
  db: D1Database,
  params: {
    userId: string;
    sentenceIds: string[];
    unitId: string;
    tier: ModuleStage;
  }
): Promise<number> {
  const uniqueIds = Array.from(
    new Set(
      params.sentenceIds.filter((id) => typeof id === "string" && id.trim().length > 0 && id.length <= 80)
    )
  ).slice(0, 250);
  if (uniqueIds.length === 0) return 0;

  const existingSet = await getExistingIdSet(
    db,
    `SELECT sentence_id AS id_val FROM mastered_translations WHERE user_id = ? AND sentence_id IN`,
    params.userId,
    uniqueIds
  );
  const newIds = uniqueIds.filter((id) => !existingSet.has(id));
  if (newIds.length === 0) return 0;

  await db.batch(
    newIds.map((sentenceId) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO mastered_translations (user_id, sentence_id, unit_id, tier)
           VALUES (?, ?, ?, ?)`
        )
        .bind(params.userId, sentenceId, params.unitId, params.tier)
    )
  );

  const xpAwarded = newIds.length * XP_PER_TRANSLATION;
  await awardUserXp(db, params.userId, xpAwarded);
  return xpAwarded;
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
    verifiedTranslationIds?: string[];
  }
): Promise<void> {
  const safeMasteredIds = Array.from(
    new Set(
      params.masteredIds.filter((id) => typeof id === "string" && id.trim().length > 0 && id.length <= 80)
    )
  ).slice(0, 300);
  const safeTotal = Math.max(0, Math.min(500, Math.round(Number.isFinite(params.totalCount) ? params.totalCount : safeMasteredIds.length)));
  const safeFirstTry = Math.max(0, Math.min(safeTotal, Math.round(Number.isFinite(params.firstTryCorrectCount) ? params.firstTryCorrectCount : 0)));
  const safeAttempts = Math.max(0, Math.min(10000, Math.round(Number.isFinite(params.attemptsCount) ? params.attemptsCount : 0)));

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
      JSON.stringify(safeMasteredIds),
      safeTotal,
      safeFirstTry,
      safeAttempts
    )
    .run();

  if (
    params.moduleType === "translation" &&
    Array.isArray(params.verifiedTranslationIds) &&
    params.verifiedTranslationIds.length > 0
  ) {
    await recordTranslationMastery(db, {
      userId: params.userId,
      sentenceIds: params.verifiedTranslationIds,
      unitId: params.unitId,
      tier: params.stage,
    });
  }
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
    verifiedTranslationIds?: string[];
    existingSnapshot?: UserProgressSnapshot;
  }
): Promise<{ ok: true; data: SubmitOutcome } | { ok: false; status: number; error: string }> {
  const topic = getTopicById(params.topicId);
  if (!topic || topic.level !== params.level || !topic.modules.includes(params.moduleType)) {
    return { ok: false, status: 400, error: "Invalid curriculum module or unit." };
  }
  if (!Number.isFinite(params.score)) {
    return { ok: false, status: 400, error: "Invalid score." };
  }

  const existing = params.existingSnapshot ?? (await getUserSnapshot(db, params.userId));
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

  let xpEarned = computeStageCompletionXp({
    moduleType: params.moduleType,
    tier: params.tier,
    score: clampedScore,
    passed,
    wasAlreadyPassed,
  });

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

  // Inline vocab mastery + queue reset into the same batch
  if (
    params.moduleType === "vocab" &&
    (params.tier === "passive" || params.tier === "active") &&
    Array.isArray(params.masteredVocabIds) &&
    params.masteredVocabIds.length > 0
  ) {
    const uniqueVocab = Array.from(new Set(params.masteredVocabIds)).slice(0, topic.vocabCount);
    const existingLearnedMap = new Map(existing.learnedVocab.map((v) => [v.vocabId, v]));
    const isPassive = params.tier === "passive" ? 1 : 0;
    const isActive = params.tier === "active" ? 1 : 0;

    let newVocabCount = 0;
    for (const vocabId of uniqueVocab) {
      const prev = existingLearnedMap.get(vocabId);
      const alreadyEarnedWord = Boolean(prev?.passiveLearned || prev?.activeLearned);
      if (!alreadyEarnedWord) {
        newVocabCount += 1;
      }
      const needsModeUpdate =
        !prev ||
        (params.tier === "passive" && !prev.passiveLearned) ||
        (params.tier === "active" && !prev.activeLearned);
      if (needsModeUpdate) {
        statements.push(
          db
            .prepare(
              `INSERT INTO learned_vocab (user_id, vocab_id, unit_id, level, passive_learned, active_learned, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
               ON CONFLICT (user_id, vocab_id) DO UPDATE SET
                 passive_learned = MAX(learned_vocab.passive_learned, excluded.passive_learned),
                 active_learned = MAX(learned_vocab.active_learned, excluded.active_learned),
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
            )
            .bind(params.userId, vocabId, params.topicId, params.level, isPassive, isActive)
        );
      }
    }
    xpEarned += newVocabCount * XP_PER_VOCAB;
  }

  // Inline translation mastery into the same batch
  if (
    params.moduleType === "translation" &&
    Array.isArray(params.verifiedTranslationIds) &&
    params.verifiedTranslationIds.length > 0
  ) {
    const uniqueTr = Array.from(new Set(params.verifiedTranslationIds)).slice(0, 250);
    const existingTrSet = await getExistingIdSet(
      db,
      `SELECT sentence_id AS id_val FROM mastered_translations WHERE user_id = ? AND sentence_id IN`,
      params.userId,
      uniqueTr
    );
    const newTr = uniqueTr.filter((id) => !existingTrSet.has(id));
    for (const sentenceId of newTr) {
      statements.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO mastered_translations (user_id, sentence_id, unit_id, tier)
             VALUES (?, ?, ?, ?)`
          )
          .bind(params.userId, sentenceId, params.topicId, params.tier)
      );
    }
    xpEarned += newTr.length * XP_PER_TRANSLATION;
  }

  // Reset queue checkpoint on completion so the next practice run starts fresh
  if (isMasteryQueueModule(params.moduleType)) {
    statements.push(
      db
        .prepare(
          `DELETE FROM unit_queue_state
           WHERE user_id = ? AND unit_id = ? AND module_type = ? AND stage = ?`
        )
        .bind(params.userId, params.topicId, params.moduleType, params.tier)
    );
  }

  // Compute newly earned badges in-memory before final snapshot read
  const today = getUtcDateString();
  const yesterday = getPreviousUtcDateString();
  let projectedStreak = existing.user.streakCount;
  if (xpEarned > 0) {
    if (existing.user.lastActiveDate === today) {
      projectedStreak = Math.max(1, projectedStreak);
    } else if (existing.user.lastActiveDate === yesterday) {
      projectedStreak += 1;
    } else {
      projectedStreak = 1;
    }
  }
  const projectedUser: UserProfile = {
    ...existing.user,
    xp: existing.user.xp + xpEarned,
    streakCount: projectedStreak,
    longestStreak: Math.max(existing.user.longestStreak, projectedStreak),
    dailyXpEarned:
      (existing.user.lastActiveDate === today ? existing.user.dailyXpEarned : 0) + xpEarned,
  };
  const updatedRec: ProgressRecord = {
    level: params.level,
    topicId: params.topicId,
    moduleType: params.moduleType,
    tier: params.tier,
    bestScore: Math.max(existingRec?.bestScore ?? 0, clampedScore),
    passed: Boolean(existingRec?.passed || passed),
    attempts: (existingRec?.attempts ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  const projectedProgress = existingRec
    ? existing.progress.map((p) =>
        p.level === params.level &&
        p.topicId === params.topicId &&
        p.moduleType === params.moduleType &&
        p.tier === params.tier
          ? updatedRec
          : p
      )
    : [...existing.progress, updatedRec];

  const alreadyEarned = new Set(
    existing.achievements.filter((a) => a.unlockedAt).map((a) => a.id)
  );
  const newBadgeIds = computeUnlockedBadgeIds(projectedUser, projectedProgress).filter(
    (id) => !alreadyEarned.has(id)
  );
  for (const badgeId of newBadgeIds) {
    statements.push(
      db
        .prepare(`INSERT OR IGNORE INTO achievements (user_id, badge_id) VALUES (?, ?)`)
        .bind(params.userId, badgeId)
    );
  }

  await db.batch(statements);

  if (xpEarned > 0) {
    await awardUserXp(db, params.userId, xpEarned);
  }

  const finalSnapshot = await getUserSnapshot(db, params.userId);
  if (!finalSnapshot) {
    return { ok: false, status: 500, error: "Failed to load updated progress." };
  }

  const newlyEarnedBadges = finalSnapshot.achievements.filter((a) => newBadgeIds.includes(a.id));

  return {
    ok: true,
    data: {
      snapshot: finalSnapshot,
      score: clampedScore,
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
  const seen = new Set<string>();
  const validGuest: ProgressRecord[] = [];
  for (const r of guestRecords.slice(0, 20)) {
    if (
      !r ||
      !isGuestAllowedTopic(r.level, r.topicId) ||
      typeof r.bestScore !== "number" ||
      !Number.isFinite(r.bestScore) ||
      r.bestScore < 0 ||
      r.bestScore > 100
    ) {
      continue;
    }
    const unit = getTopicById(r.topicId);
    if (
      !unit ||
      unit.level !== r.level ||
      !unit.modules.includes(r.moduleType) ||
      !getStagesForModule(r.moduleType).includes(r.tier)
    ) {
      continue;
    }
    const key = `${r.level}:${r.topicId}:${r.moduleType}:${r.tier}`;
    if (seen.has(key)) continue;
    seen.add(key);
    validGuest.push(r);
  }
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

export function getPeriodStartIso(period: LeaderboardPeriod, now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const date = now.getUTCDate();

  if (period === "daily") {
    return new Date(Date.UTC(year, month, date, 0, 0, 0, 0)).toISOString();
  }
  if (period === "weekly") {
    // ISO week starts on Monday
    const dayOfWeek = (now.getUTCDay() + 6) % 7;
    return new Date(Date.UTC(year, month, date - dayOfWeek, 0, 0, 0, 0)).toISOString();
  }
  return new Date(Date.UTC(year, month, 1, 0, 0, 0, 0)).toISOString();
}

interface LeaderboardSqlRow {
  rank: number;
  user_id: string;
  display_name: string;
  username: string;
  period_xp: number;
  total_xp: number;
  streak_count: number;
  is_friend: number;
}

function mapLeaderboardRow(row: LeaderboardSqlRow, viewerUserId: string | null): LeaderboardEntry {
  const isCurrentUser = viewerUserId !== null && row.user_id === viewerUserId;
  return {
    rank: row.rank,
    userId: viewerUserId ? row.user_id : `anon-${row.rank}`,
    displayName: row.display_name,
    username: row.username,
    periodXp: row.period_xp,
    totalXp: row.total_xp,
    streakCount: row.streak_count,
    isCurrentUser,
    isFriend: row.is_friend === 1,
  };
}

export async function getLeaderboard(
  db: D1Database,
  params: {
    scope: LeaderboardScope;
    period: LeaderboardPeriod;
    viewerUserId: string | null;
    limit?: number;
  }
): Promise<LeaderboardResponse> {
  const periodStartIso = getPeriodStartIso(params.period);
  const limit = Math.max(1, Math.min(100, params.limit ?? 50));

  if (params.scope === "friends" && !params.viewerUserId) {
    return {
      scope: params.scope,
      period: params.period,
      periodStartIso,
      entries: [],
      myEntry: null,
    };
  }

  const viewerId = params.viewerUserId ?? "";

  if (params.scope === "friends") {
    const friendsRes = await db
      .prepare(
        `WITH scoped AS (
           SELECT
             u.id AS user_id,
             u.display_name,
             u.username,
             COALESCE(SUM(xe.xp), 0) AS period_xp,
             u.xp AS total_xp,
             u.streak_count,
             u.created_at,
             CASE WHEN u.id = ? THEN 0 ELSE 1 END AS is_friend
           FROM users u
           LEFT JOIN xp_events xe
             ON xe.user_id = u.id AND xe.created_at >= ?
           WHERE u.username IS NOT NULL
             AND (
               u.id = ?
               OR EXISTS (
                 SELECT 1 FROM friendships f
                 WHERE f.status = 'accepted'
                   AND (
                     (f.user_id = ? AND f.friend_id = u.id)
                     OR (f.friend_id = ? AND f.user_id = u.id)
                   )
               )
             )
           GROUP BY u.id
         )
         SELECT
           ROW_NUMBER() OVER (ORDER BY period_xp DESC, total_xp DESC, streak_count DESC, created_at ASC) AS rank,
           user_id,
           display_name,
           username,
           period_xp,
           total_xp,
           streak_count,
           is_friend
         FROM scoped
         ORDER BY rank ASC
         LIMIT ?`
      )
      .bind(viewerId, periodStartIso, viewerId, viewerId, viewerId, limit)
      .all<LeaderboardSqlRow>();

    const entries = friendsRes.results.map((r) => mapLeaderboardRow(r, params.viewerUserId));
    const myEntry = entries.find((e) => e.isCurrentUser) ?? null;
    return {
      scope: params.scope,
      period: params.period,
      periodStartIso,
      entries,
      myEntry,
    };
  }

  const globalRes = await db
    .prepare(
      `WITH ranked AS (
         SELECT
           ROW_NUMBER() OVER (
             ORDER BY COALESCE(SUM(xe.xp), 0) DESC, u.xp DESC, u.streak_count DESC, u.created_at ASC
           ) AS rank,
           u.id AS user_id,
           u.display_name,
           u.username,
           COALESCE(SUM(xe.xp), 0) AS period_xp,
           u.xp AS total_xp,
           u.streak_count,
           CASE
             WHEN EXISTS (
               SELECT 1 FROM friendships f
               WHERE f.status = 'accepted'
                 AND ((f.user_id = ? AND f.friend_id = u.id) OR (f.friend_id = ? AND f.user_id = u.id))
             ) THEN 1 ELSE 0
           END AS is_friend
         FROM users u
         LEFT JOIN xp_events xe
           ON xe.user_id = u.id AND xe.created_at >= ?
         WHERE u.username IS NOT NULL
         GROUP BY u.id
       )
       SELECT rank, user_id, display_name, username, period_xp, total_xp, streak_count, is_friend
       FROM ranked
       WHERE rank <= ? OR user_id = ?
       ORDER BY rank ASC`
    )
    .bind(viewerId, viewerId, periodStartIso, limit, viewerId)
    .all<LeaderboardSqlRow>();

  const mapped = globalRes.results.map((r) => mapLeaderboardRow(r, params.viewerUserId));
  const entries = mapped.filter((e) => e.rank <= limit);
  const myEntry = mapped.find((e) => e.isCurrentUser) ?? null;

  return {
    scope: params.scope,
    period: params.period,
    periodStartIso,
    entries,
    myEntry,
  };
}

export async function searchUsersByUsername(
  db: D1Database,
  viewerId: string,
  rawQuery: string
): Promise<FriendSearchResult[]> {
  const cleaned = rawQuery.trim();
  if (cleaned.length < 2) return [];

  const escaped = cleaned.replace(/[\\%_]/g, "\\$&");
  const pattern = `%${escaped}%`;

  const res = await db
    .prepare(
      `SELECT
         u.id AS user_id,
         u.display_name,
         u.username,
         u.streak_count,
         u.xp AS total_xp,
         (
           SELECT
             CASE
               WHEN f.status = 'accepted' THEN 'friends'
               WHEN f.user_id = ? AND f.status = 'pending' THEN 'pending_sent'
               WHEN f.friend_id = ? AND f.status = 'pending' THEN 'pending_received'
               ELSE 'none'
             END
           FROM friendships f
           WHERE (f.user_id = ? AND f.friend_id = u.id)
              OR (f.friend_id = ? AND f.user_id = u.id)
           LIMIT 1
         ) AS relation
       FROM users u
       WHERE u.id != ?
         AND u.username IS NOT NULL
         AND LOWER(u.username) LIKE LOWER(?) ESCAPE '\\'
       ORDER BY (LOWER(u.username) = LOWER(?)) DESC, u.xp DESC, u.created_at ASC
       LIMIT 8`
    )
    .bind(viewerId, viewerId, viewerId, viewerId, viewerId, pattern, cleaned)
    .all<{
      user_id: string;
      display_name: string;
      username: string;
      streak_count: number;
      total_xp: number;
      relation: FriendRelationStatus | null;
    }>();

  return res.results.map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    username: r.username,
    streakCount: r.streak_count,
    totalXp: r.total_xp,
    relation: r.relation ?? "none",
  }));
}

export async function getFriendRequests(
  db: D1Database,
  userId: string
): Promise<FriendRequestsResponse> {
  const [incomingRes, outgoingRes] = await Promise.all([
    db
      .prepare(
        `SELECT u.id AS user_id, u.display_name, u.username, u.streak_count, u.xp AS total_xp, f.created_at
         FROM friendships f
         JOIN users u ON u.id = f.user_id
         WHERE f.friend_id = ? AND f.status = 'pending'
         ORDER BY f.created_at DESC`
      )
      .bind(userId)
      .all<{
        user_id: string;
        display_name: string;
        username: string;
        streak_count: number;
        total_xp: number;
        created_at: string;
      }>(),
    db
      .prepare(
        `SELECT u.id AS user_id, u.display_name, u.username, u.streak_count, u.xp AS total_xp, f.created_at
         FROM friendships f
         JOIN users u ON u.id = f.friend_id
         WHERE f.user_id = ? AND f.status = 'pending'
         ORDER BY f.created_at DESC`
      )
      .bind(userId)
      .all<{
        user_id: string;
        display_name: string;
        username: string;
        streak_count: number;
        total_xp: number;
        created_at: string;
      }>(),
  ]);

  const mapItem = (r: {
    user_id: string;
    display_name: string;
    username: string;
    streak_count: number;
    total_xp: number;
    created_at: string;
  }): FriendRequestItem => ({
    userId: r.user_id,
    displayName: r.display_name,
    username: r.username,
    streakCount: r.streak_count,
    totalXp: r.total_xp,
    createdAt: r.created_at,
  });

  return {
    incoming: incomingRes.results.map(mapItem),
    outgoing: outgoingRes.results.map(mapItem),
  };
}

export async function sendFriendRequestByUsername(
  db: D1Database,
  senderId: string,
  rawUsername: string
): Promise<
  | {
      ok: true;
      status: "pending" | "accepted";
      friend: { userId: string; displayName: string; username: string };
    }
  | { ok: false; status: number; error: string }
> {
  const cleaned = rawUsername.trim();
  if (!cleaned || !cleaned.includes("#")) {
    return {
      ok: false,
      status: 400,
      error: "Enter a full username with tag (e.g. Anna#4829).",
    };
  }

  const target = await db
    .prepare(
      `SELECT id, display_name, username
       FROM users
       WHERE LOWER(username) = LOWER(?)`
    )
    .bind(cleaned)
    .first<{ id: string; display_name: string; username: string }>();

  if (!target) {
    return { ok: false, status: 404, error: `User "${cleaned}" not found.` };
  }
  if (target.id === senderId) {
    return { ok: false, status: 400, error: "You cannot send a friend request to yourself." };
  }

  const existing = await db
    .prepare(
      `SELECT user_id, friend_id, status
       FROM friendships
       WHERE (user_id = ? AND friend_id = ?)
          OR (user_id = ? AND friend_id = ?)
       LIMIT 1`
    )
    .bind(senderId, target.id, target.id, senderId)
    .first<{ user_id: string; friend_id: string; status: string }>();

  if (existing) {
    if (existing.status === "accepted") {
      return { ok: false, status: 409, error: `You are already friends with ${target.username}.` };
    }
    if (existing.user_id === senderId) {
      return { ok: false, status: 409, error: `Friend request already sent to ${target.username}.` };
    }
    // Reverse pending request exists (target -> sender): auto-accept mutually!
    await db
      .prepare(
        `UPDATE friendships SET status = 'accepted'
         WHERE user_id = ? AND friend_id = ? AND status = 'pending'`
      )
      .bind(target.id, senderId)
      .run();

    return {
      ok: true,
      status: "accepted",
      friend: {
        userId: target.id,
        displayName: target.display_name,
        username: target.username,
      },
    };
  }

  await db
    .prepare(`INSERT INTO friendships (user_id, friend_id, status) VALUES (?, ?, 'pending')`)
    .bind(senderId, target.id)
    .run();

  return {
    ok: true,
    status: "pending",
    friend: {
      userId: target.id,
      displayName: target.display_name,
      username: target.username,
    },
  };
}

export async function respondToFriendRequest(
  db: D1Database,
  receiverId: string,
  requesterUserId: string,
  action: "accept" | "decline"
): Promise<{ ok: boolean; error?: string }> {
  const existing = await db
    .prepare(
      `SELECT user_id FROM friendships WHERE user_id = ? AND friend_id = ? AND status = 'pending'`
    )
    .bind(requesterUserId, receiverId)
    .first<{ user_id: string }>();

  if (!existing) {
    return { ok: false, error: "Friend request not found or already handled." };
  }

  if (action === "accept") {
    await db
      .prepare(
        `UPDATE friendships SET status = 'accepted'
         WHERE user_id = ? AND friend_id = ? AND status = 'pending'`
      )
      .bind(requesterUserId, receiverId)
      .run();
  } else {
    await db
      .prepare(
        `DELETE FROM friendships
         WHERE user_id = ? AND friend_id = ? AND status = 'pending'`
      )
      .bind(requesterUserId, receiverId)
      .run();
  }

  return { ok: true };
}

export async function cancelFriendRequest(
  db: D1Database,
  senderId: string,
  targetUserId: string
): Promise<void> {
  await db
    .prepare(
      `DELETE FROM friendships WHERE user_id = ? AND friend_id = ? AND status = 'pending'`
    )
    .bind(senderId, targetUserId)
    .run();
}

export async function removeFriend(
  db: D1Database,
  userId: string,
  friendUserId: string
): Promise<void> {
  await db
    .prepare(
      `DELETE FROM friendships
       WHERE status = 'accepted'
         AND ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))`
    )
    .bind(userId, friendUserId, friendUserId, userId)
    .run();
}

export async function getRegistrationEnabled(db: D1Database): Promise<boolean> {
  try {
    const row = await db
      .prepare(`SELECT value FROM app_settings WHERE key = 'allow_registrations'`)
      .first<{ value?: string }>();
    return row?.value !== "false";
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes("no such table")) {
      return true;
    }
    throw err;
  }
}

export async function setRegistrationEnabled(db: D1Database, enabled: boolean): Promise<void> {
  const val = enabled ? "true" : "false";
  await db
    .prepare(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES ('allow_registrations', ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
    .bind(val)
    .run();
}
