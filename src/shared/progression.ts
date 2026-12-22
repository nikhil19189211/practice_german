import {
  CEFR_LEVELS,
  PASS_THRESHOLD,
  TIER_ORDER,
  VOCAB_MODES,
  type CefrLevel,
  type ModuleStage,
  type ModuleType,
  type ProgressRecord,
  type TopicManifest,
  type UserProfile,
} from "./types.ts";
import { getTopicsForLevel, getTopicById, LEVEL_INFO } from "./curriculumManifest.ts";

export type ProgressMap = Map<string, ProgressRecord>;

export function getModulesForUnit(unit: Pick<TopicManifest, "modules">): readonly ModuleType[] {
  return unit.modules;
}

export function getStagesForModule(moduleType: ModuleType): readonly ModuleStage[] {
  return moduleType === "vocab" ? VOCAB_MODES : TIER_ORDER;
}

export const XP_PER_VOCAB = 1;
export const XP_PER_TRANSLATION = 2;
export const XP_PERFECT_BONUS = 20;

export function computeStageCompletionXp(params: {
  moduleType: ModuleType;
  tier: ModuleStage;
  score: number;
  passed: boolean;
  wasAlreadyPassed: boolean;
}): number {
  if (!params.passed) return 0;

  if (params.moduleType === "vocab") {
    if (params.wasAlreadyPassed) return 5;
    return params.score === 100 ? XP_PERFECT_BONUS : 0;
  }

  const firstClearXp =
    params.tier === "hard" ? 50 : params.tier === "intermediate" ? 20 : 10;
  const repeatClearXp =
    params.tier === "hard" ? 15 : params.tier === "intermediate" ? 10 : 5;

  if (params.wasAlreadyPassed) {
    return repeatClearXp;
  }

  return firstClearXp + (params.score === 100 ? XP_PERFECT_BONUS : 0);
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isMasteryQueueModule(moduleType: ModuleType): boolean {
  return moduleType === "vocab" || moduleType === "translation";
}

export function makeProgressKey(
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType,
  tier: ModuleStage
): string {
  return `${level}:${topicId}:${moduleType}:${tier}`;
}

export function buildProgressMap(records: ProgressRecord[]): ProgressMap {
  const map = new Map<string, ProgressRecord>();
  for (const r of records) {
    map.set(makeProgressKey(r.level, r.topicId, r.moduleType, r.tier), r);
  }
  return map;
}

export function isTierPassed(
  map: ProgressMap,
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType,
  tier: ModuleStage
): boolean {
  const rec = map.get(makeProgressKey(level, topicId, moduleType, tier));
  if (!rec || !rec.passed) return false;
  if (isMasteryQueueModule(moduleType)) return true;
  return rec.bestScore >= PASS_THRESHOLD;
}

export function isModuleCompleted(
  map: ProgressMap,
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType
): boolean {
  const unit = getTopicById(topicId);
  if (!unit || !unit.modules.includes(moduleType)) return true;
  return getStagesForModule(moduleType).every((stage) =>
    isTierPassed(map, level, topicId, moduleType, stage)
  );
}

export function isTopicCompleted(map: ProgressMap, level: CefrLevel, topicId: string): boolean {
  const unit = getTopicById(topicId);
  if (!unit) return false;
  return unit.modules.every((mod) => isModuleCompleted(map, level, topicId, mod));
}

export function isLevelCompleted(map: ProgressMap, level: CefrLevel): boolean {
  const topics = getTopicsForLevel(level);
  return topics.length > 0 && topics.every((t) => isTopicCompleted(map, level, t.id));
}

/**
 * Every CEFR level (A1..C2) is directly accessible so learners can start at
 * any level's first concept without being forced through earlier levels.
 */
export function isLevelUnlocked(_map: ProgressMap, level: CefrLevel): boolean {
  return CEFR_LEVELS.includes(level);
}

export function isTopicUnlocked(map: ProgressMap, level: CefrLevel, topicId: string): boolean {
  if (!isLevelUnlocked(map, level)) return false;
  const topics = getTopicsForLevel(level);
  const idx = topics.findIndex((t) => t.id === topicId);
  if (idx < 0) return false;
  if (idx === 0) return true;
  const previousTopic = topics[idx - 1];
  return isTopicCompleted(map, level, previousTopic.id);
}

/**
 * Within any unlocked unit:
 * - Vocab & Sentence Translation are open by default.
 * - All 4 exam pillars (Reading, Listening, Writing, Speaking) unlock together
 *   once both Vocab (if present) and Sentence Translation are completed.
 */
export function isModuleUnlocked(
  map: ProgressMap,
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType
): boolean {
  const unit = getTopicById(topicId);
  if (!unit || !unit.modules.includes(moduleType)) return false;
  if (!isTopicUnlocked(map, level, topicId)) return false;

  if (moduleType === "vocab" || moduleType === "translation") {
    return true;
  }

  const vocabDone = !unit.modules.includes("vocab") || isModuleCompleted(map, level, topicId, "vocab");
  const transDone =
    !unit.modules.includes("translation") ||
    isModuleCompleted(map, level, topicId, "translation");
  return vocabDone && transDone;
}

/**
 * Within Vocab: both Passive and Active are open by default.
 * Within Translation and the 4 exam sections: Easy -> Intermediate -> Hard remain sequential.
 */
export function isTierUnlocked(
  map: ProgressMap,
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType,
  tier: ModuleStage
): boolean {
  const stages = getStagesForModule(moduleType);
  if (!stages.includes(tier)) return false;
  if (!isModuleUnlocked(map, level, topicId, moduleType)) return false;

  if (moduleType === "vocab") {
    return true;
  }

  const tierIdx = stages.indexOf(tier);
  if (tierIdx <= 0) return true;
  const previousTier = stages[tierIdx - 1];
  return isTierPassed(map, level, topicId, moduleType, previousTier);
}

export const MODULE_LABELS: Record<ModuleType, { de: string; en: string }> = {
  vocab: { de: "Wortschatz", en: "Vocabulary" },
  translation: { de: "Übersetzung", en: "Sentence Translation" },
  reading: { de: "Lesen", en: "Reading" },
  listening: { de: "Hören", en: "Listening" },
  writing: { de: "Schreiben", en: "Writing" },
  speaking: { de: "Sprechen", en: "Speaking" },
};

export const STAGE_LABELS: Record<ModuleStage, { de: string; en: string }> = {
  passive: { de: "Passiv (Auswahl)", en: "Passive (MCQ)" },
  active: { de: "Aktiv (Schreiben)", en: "Active (Type w/ Article)" },
  easy: { de: "Leicht", en: "Easy" },
  intermediate: { de: "Mittel", en: "Intermediate" },
  hard: { de: "Schwer", en: "Hard" },
};

export const TIER_LABELS = STAGE_LABELS;

export function getUnlockBlockerMessage(
  map: ProgressMap,
  level: CefrLevel,
  topicId?: string,
  moduleType?: ModuleType,
  tier?: ModuleStage
): string | null {
  if (!isLevelUnlocked(map, level)) {
    return `Level ${level} is unavailable.`;
  }

  if (!topicId) return null;
  const topics = getTopicsForLevel(level);
  const topicIdx = topics.findIndex((t) => t.id === topicId);
  if (topicIdx < 0) return "Unit not found.";
  const unit = topics[topicIdx];

  if (!isTopicUnlocked(map, level, topicId)) {
    const prevTopic = topics[topicIdx - 1];
    return `Locked: Complete "${prevTopic.titleDe}" first to unlock this ${unit.kind}.`;
  }

  if (!moduleType) return null;
  if (!unit.modules.includes(moduleType)) {
    return `${MODULE_LABELS[moduleType].en} is not part of this ${unit.kind}.`;
  }

  if (!isModuleUnlocked(map, level, topicId, moduleType)) {
    return `Locked: Complete both ${MODULE_LABELS.vocab.de} (Passive & Active) and ${MODULE_LABELS.translation.de} (Easy, Intermediate & Hard) to unlock Reading, Listening, Writing, and Speaking.`;
  }

  if (!tier) return null;
  const stages = getStagesForModule(moduleType);
  if (!stages.includes(tier)) {
    return `Stage "${tier}" is not valid for ${MODULE_LABELS[moduleType].en}.`;
  }

  if (!isTierUnlocked(map, level, topicId, moduleType, tier)) {
    const tierIdx = stages.indexOf(tier);
    const prevTier = stages[tierIdx - 1];
    if (isMasteryQueueModule(moduleType)) {
      return `Locked: Master all items in ${STAGE_LABELS[prevTier].en} (${STAGE_LABELS[prevTier].de}) first.`;
    }
    return `Locked: Score ≥ ${PASS_THRESHOLD}% on ${STAGE_LABELS[prevTier].en} (${STAGE_LABELS[prevTier].de}) first.`;
  }

  return null;
}

export interface NextStepPointer {
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  tier: ModuleStage;
  topicTitleDe: string;
}

export function getNextRecommendedStep(
  map: ProgressMap,
  preferredLevel?: CefrLevel
): NextStepPointer {
  const orderedLevels = preferredLevel
    ? [preferredLevel, ...CEFR_LEVELS.filter((l) => l !== preferredLevel)]
    : [...CEFR_LEVELS];

  for (const level of orderedLevels) {
    if (!isLevelUnlocked(map, level)) continue;
    const topics = getTopicsForLevel(level);
    for (const topic of topics) {
      if (!isTopicUnlocked(map, level, topic.id)) continue;
      for (const mod of topic.modules) {
        if (!isModuleUnlocked(map, level, topic.id, mod)) continue;
        for (const stage of getStagesForModule(mod)) {
          if (!isTierPassed(map, level, topic.id, mod, stage)) {
            return {
              level,
              topicId: topic.id,
              moduleType: mod,
              tier: stage,
              topicTitleDe: topic.titleDe,
            };
          }
        }
      }
    }
  }

  const finalTopic = getTopicById("c2-capstone")!;
  return {
    level: "C2",
    topicId: finalTopic.id,
    moduleType: "speaking",
    tier: "hard",
    topicTitleDe: finalTopic.titleDe,
  };
}

export interface LevelReadiness {
  level: CefrLevel;
  overallPct: number;
  completedTopics: number;
  totalTopics: number;
  byModule: Record<ModuleType, number>;
}

export function computeLevelReadiness(map: ProgressMap, level: CefrLevel): LevelReadiness {
  const topics = getTopicsForLevel(level);

  const byModule: Record<ModuleType, number> = {
    vocab: 0,
    translation: 0,
    reading: 0,
    listening: 0,
    writing: 0,
    speaking: 0,
  };

  let passedAll = 0;
  let totalAll = 0;

  for (const mod of Object.keys(byModule) as ModuleType[]) {
    let passedMod = 0;
    let totalMod = 0;
    const stages = getStagesForModule(mod);
    for (const topic of topics) {
      if (!topic.modules.includes(mod)) continue;
      for (const stage of stages) {
        totalMod += 1;
        totalAll += 1;
        if (isTierPassed(map, level, topic.id, mod, stage)) {
          passedMod += 1;
          passedAll += 1;
        }
      }
    }
    byModule[mod] = totalMod === 0 ? 0 : Math.round((passedMod / totalMod) * 100);
  }

  const completedTopics = topics.filter((t) => isTopicCompleted(map, level, t.id)).length;
  const overallPct = totalAll === 0 ? 0 : Math.round((passedAll / totalAll) * 100);

  return {
    level,
    overallPct,
    completedTopics,
    totalTopics: topics.length,
    byModule,
  };
}

export function getRankTitle(xp: number): string {
  if (xp >= 15000) return "C2 Sprachmeister";
  if (xp >= 9000) return "Goethe-Kandidat";
  if (xp >= 4500) return "Fortgeschrittener";
  if (xp >= 1800) return "Wortschatz-Bauer";
  if (xp >= 400) return "Aufsteiger";
  return "Anfänger";
}

export function computeUnlockedBadgeIds(
  user: Pick<UserProfile, "streakCount" | "longestStreak">,
  records: ProgressRecord[]
): string[] {
  const map = buildProgressMap(records);
  const earned = new Set<string>();

  if (records.some((r) => r.passed)) {
    earned.add("first-pass");
  }

  if (records.some((r) => r.tier === "hard" && r.bestScore === 100)) {
    earned.add("perfectionist");
  }

  const maxStreak = Math.max(user.streakCount, user.longestStreak);
  if (maxStreak >= 3) earned.add("streak-3");
  if (maxStreak >= 7) earned.add("streak-7");

  for (const level of CEFR_LEVELS) {
    const topics = getTopicsForLevel(level);
    if (topics.some((t) => t.kind === "topic" && isTopicCompleted(map, level, t.id))) {
      earned.add("topic-master");
    }
    if (isLevelCompleted(map, level)) {
      earned.add(`level-${level.toLowerCase()}`);
    }
  }

  return Array.from(earned);
}

export function isFirstConceptOfAnyLevel(topicId: string): boolean {
  return CEFR_LEVELS.some((lvl) => `${lvl.toLowerCase()}-c1` === topicId);
}

/** Only A1 Concept 1 (`a1-c1`) is unlocked for unauthenticated guests. */
export function isGuestAllowedTopic(level: CefrLevel, topicId: string): boolean {
  return level === "A1" && topicId === "a1-c1";
}

export { LEVEL_INFO };
