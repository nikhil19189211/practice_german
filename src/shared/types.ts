export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const MODULE_ORDER = [
  "vocab",
  "translation",
  "reading",
  "listening",
  "writing",
  "speaking",
] as const;
export type ModuleType = (typeof MODULE_ORDER)[number];

export const TIER_ORDER = ["easy", "intermediate", "hard"] as const;
export type DifficultyTier = (typeof TIER_ORDER)[number];

export const PASS_THRESHOLD = 85;
export const CAPSTONE_TOPIC_SUFFIX = "capstone";

export interface LevelInfo {
  level: CefrLevel;
  title: string;
  subtitle: string;
  examName: string;
  passingRule: string;
  accentColor: string;
}

export interface TopicManifest {
  id: string; // e.g. "a1-01"
  level: CefrLevel;
  order: number; // 1-based within level
  titleDe: string;
  titleEn: string;
  description: string;
  goetheFocus: string;
  isCapstone?: boolean;
}

export type GermanArticle = "der" | "die" | "das" | "";
export type PartOfSpeech = "Nomen" | "Verb" | "Adjektiv" | "Ausdruck";

export interface VocabEntry {
  id: string;
  article: GermanArticle;
  word: string;
  plural: string;
  partOfSpeech: PartOfSpeech;
  english: string;
  exampleDe: string;
  exampleEn: string;
  /** Sentence with `___` placeholder for hard cloze drill */
  clozeDe: string;
  /** Expected German word (exact case & umlauts) inside the cloze blank */
  clozeAnswer: string;
}

export interface TranslationItem {
  id: string;
  tier: DifficultyTier;
  english: string;
  acceptedAnswers: string[];
  grammarHint: string;
  keyGrammarPoint: string;
}

export interface ObjectiveQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  evidenceQuote?: string;
  explanation: string;
}

export interface ReadingTask {
  tier: DifficultyTier;
  formatLabel: string;
  title: string;
  passage: string;
  questions: ObjectiveQuestion[];
}

export interface DialogueLine {
  speaker: string;
  gender: "female" | "male";
  lineDe: string;
  lineEn: string;
}

export interface ListeningTask {
  tier: DifficultyTier;
  formatLabel: string;
  title: string;
  contextEn: string;
  maxReplays: number;
  dialogue: DialogueLine[];
  questions: ObjectiveQuestion[];
}

export interface RequiredPoint {
  id: string;
  labelEn: string;
  /** At least one pattern in this group must appear (case-insensitive substring or regex token) */
  keywordsDe: string[];
}

export interface WritingTask {
  tier: DifficultyTier;
  formatLabel: string;
  scenarioEn: string;
  promptDe: string;
  requiredPoints: RequiredPoint[];
  minWords: number;
  maxWords: number;
  targetConnectors: string[];
  modelAnswerDe: string;
}

export interface SpeakingTargetPhrase {
  labelEn: string;
  patternsDe: string[];
}

export interface SpeakingTask {
  tier: DifficultyTier;
  formatLabel: string;
  scenarioEn: string;
  promptDe: string;
  cueCards: string[];
  targetPhrases: SpeakingTargetPhrase[];
  minWords: number;
  modelTranscriptDe: string;
  partnerQuestionDe: string;
}

export interface TopicContent {
  id: string;
  level: CefrLevel;
  order: number;
  titleDe: string;
  titleEn: string;
  description: string;
  goetheFocus: string;
  isCapstone?: boolean;
  vocab: VocabEntry[];
  translations: TranslationItem[];
  reading: Record<DifficultyTier, ReadingTask>;
  listening: Record<DifficultyTier, ListeningTask>;
  writing: Record<DifficultyTier, WritingTask>;
  speaking: Record<DifficultyTier, SpeakingTask>;
}

export interface ProgressRecord {
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  tier: DifficultyTier;
  bestScore: number;
  passed: boolean;
  attempts: number;
  updatedAt: string;
}

export interface WeakItemRecord {
  itemKey: string;
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  promptText: string;
  expectedAnswer: string;
  missCount: number;
  resolved: boolean;
  lastMissedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  xp: number;
  streakCount: number;
  longestStreak: number;
  dailyGoalXp: number;
  dailyXpEarned: number;
  lastActiveDate: string | null;
  isGuest?: boolean;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlockedAt?: string;
}

export interface UserProgressSnapshot {
  user: UserProfile;
  progress: ProgressRecord[];
  weakItems: WeakItemRecord[];
  achievements: AchievementBadge[];
}

export interface MissedItemInput {
  itemKey: string;
  promptText: string;
  expectedAnswer: string;
}

export interface SubmitOutcome {
  snapshot: UserProgressSnapshot;
  passed: boolean;
  xpEarned: number;
  newlyEarnedBadges: AchievementBadge[];
}
