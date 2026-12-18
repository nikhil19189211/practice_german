import {
  CEFR_LEVELS,
  MODULE_ORDER,
  PASS_THRESHOLD,
  TIER_ORDER,
  type CefrLevel,
  type DifficultyTier,
  type ModuleType,
  type ProgressRecord,
  type UserProfile,
} from "./types.ts";
import { getTopicsForLevel, getTopicById, LEVEL_INFO } from "./curriculumManifest.ts";

export type ProgressMap = Map<string, ProgressRecord>;

export function makeProgressKey(
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType,
  tier: DifficultyTier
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
  tier: DifficultyTier
): boolean {
  const rec = map.get(makeProgressKey(level, topicId, moduleType, tier));
  return Boolean(rec && rec.passed && rec.bestScore >= PASS_THRESHOLD);
}

export function isModuleCompleted(
  map: ProgressMap,
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType
): boolean {
  return TIER_ORDER.every((tier) => isTierPassed(map, level, topicId, moduleType, tier));
}

export function isTopicCompleted(map: ProgressMap, level: CefrLevel, topicId: string): boolean {
  return MODULE_ORDER.every((mod) => isModuleCompleted(map, level, topicId, mod));
}

export function isLevelCompleted(map: ProgressMap, level: CefrLevel): boolean {
  const topics = getTopicsForLevel(level);
  return topics.length > 0 && topics.every((t) => isTopicCompleted(map, level, t.id));
}

export function isLevelUnlocked(map: ProgressMap, level: CefrLevel): boolean {
  const idx = CEFR_LEVELS.indexOf(level);
  if (idx <= 0) return true;
  const previousLevel = CEFR_LEVELS[idx - 1];
  return isLevelCompleted(map, previousLevel);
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

export function isModuleUnlocked(
  map: ProgressMap,
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType
): boolean {
  if (!isTopicUnlocked(map, level, topicId)) return false;
  const modIdx = MODULE_ORDER.indexOf(moduleType);
  if (modIdx <= 0) return true;
  const previousMod = MODULE_ORDER[modIdx - 1];
  return isModuleCompleted(map, level, topicId, previousMod);
}

export function isTierUnlocked(
  map: ProgressMap,
  level: CefrLevel,
  topicId: string,
  moduleType: ModuleType,
  tier: DifficultyTier
): boolean {
  if (!isModuleUnlocked(map, level, topicId, moduleType)) return false;
  const tierIdx = TIER_ORDER.indexOf(tier);
  if (tierIdx <= 0) return true;
  const previousTier = TIER_ORDER[tierIdx - 1];
  return isTierPassed(map, level, topicId, moduleType, previousTier);
}

export const MODULE_LABELS: Record<ModuleType, { de: string; en: string }> = {
  vocab: { de: "Wortschatz", en: "Vocabulary" },
  translation: { de: "Übersetzung", en: "EN → DE Translation" },
  reading: { de: "Lesen", en: "Reading" },
  listening: { de: "Hören", en: "Listening" },
  writing: { de: "Schreiben", en: "Writing" },
  speaking: { de: "Sprechen", en: "Speaking" },
};

export const TIER_LABELS: Record<DifficultyTier, { de: string; en: string }> = {
  easy: { de: "Leicht", en: "Easy" },
  intermediate: { de: "Mittel", en: "Intermediate" },
  hard: { de: "Schwer", en: "Hard" },
};

export function getUnlockBlockerMessage(
  map: ProgressMap,
  level: CefrLevel,
  topicId?: string,
  moduleType?: ModuleType,
  tier?: DifficultyTier
): string | null {
  if (!isLevelUnlocked(map, level)) {
    const idx = CEFR_LEVELS.indexOf(level);
    const prev = CEFR_LEVELS[idx - 1];
    return `Locked: Complete all ${prev} topics and the ${prev} Capstone (${LEVEL_INFO[prev].title}) with ≥ ${PASS_THRESHOLD}% first.`;
  }

  if (!topicId) return null;
  const topics = getTopicsForLevel(level);
  const topicIdx = topics.findIndex((t) => t.id === topicId);
  if (topicIdx < 0) return "Topic not found.";

  if (!isTopicUnlocked(map, level, topicId)) {
    const prevTopic = topics[topicIdx - 1];
    return `Locked: Complete "${prevTopic.titleDe}" (all 6 modules at ≥ ${PASS_THRESHOLD}%) to unlock this topic.`;
  }

  if (!moduleType) return null;
  if (!isModuleUnlocked(map, level, topicId, moduleType)) {
    const modIdx = MODULE_ORDER.indexOf(moduleType);
    const prevMod = MODULE_ORDER[modIdx - 1];
    return `Locked: Finish ${MODULE_LABELS[prevMod].de} (${MODULE_LABELS[prevMod].en}) across Easy, Intermediate & Hard with ≥ ${PASS_THRESHOLD}% first.`;
  }

  if (!tier) return null;
  if (!isTierUnlocked(map, level, topicId, moduleType, tier)) {
    const tierIdx = TIER_ORDER.indexOf(tier);
    const prevTier = TIER_ORDER[tierIdx - 1];
    return `Locked: Score ≥ ${PASS_THRESHOLD}% on ${TIER_LABELS[prevTier].en} (${TIER_LABELS[prevTier].de}) first.`;
  }

  return null;
}

export interface NextStepPointer {
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  tier: DifficultyTier;
  topicTitleDe: string;
}

export function getNextRecommendedStep(map: ProgressMap): NextStepPointer {
  for (const level of CEFR_LEVELS) {
    if (!isLevelUnlocked(map, level)) continue;
    const topics = getTopicsForLevel(level);
    for (const topic of topics) {
      if (!isTopicUnlocked(map, level, topic.id)) continue;
      for (const mod of MODULE_ORDER) {
        if (!isModuleUnlocked(map, level, topic.id, mod)) continue;
        for (const tier of TIER_ORDER) {
          if (!isTierPassed(map, level, topic.id, mod, tier)) {
            return {
              level,
              topicId: topic.id,
              moduleType: mod,
              tier,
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
  const totalTiersPerMod = topics.length * TIER_ORDER.length;

  const byModule = {
    vocab: 0,
    translation: 0,
    reading: 0,
    listening: 0,
    writing: 0,
    speaking: 0,
  } satisfies Record<ModuleType, number>;

  let passedAll = 0;
  const totalAll = topics.length * MODULE_ORDER.length * TIER_ORDER.length;

  for (const mod of MODULE_ORDER) {
    let passedMod = 0;
    for (const topic of topics) {
      for (const tier of TIER_ORDER) {
        if (isTierPassed(map, level, topic.id, mod, tier)) {
          passedMod += 1;
          passedAll += 1;
        }
      }
    }
    byModule[mod] = totalTiersPerMod === 0 ? 0 : Math.round((passedMod / totalTiersPerMod) * 100);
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
    if (topics.some((t) => isTopicCompleted(map, level, t.id))) {
      earned.add("topic-master");
    }
    if (isLevelCompleted(map, level)) {
      earned.add(`level-${level.toLowerCase()}`);
    }
  }

  return Array.from(earned);
}
