export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export type UnitKind = "concept" | "topic" | "capstone";

export const MODULE_ORDER = [
  "vocab",
  "translation",
  "reading",
  "listening",
  "writing",
  "speaking",
] as const;
export type ModuleType = (typeof MODULE_ORDER)[number];

export const CONCEPT_MODULE_ORDER = ["vocab", "translation"] as const;
export const CAPSTONE_MODULE_ORDER = [
  "translation",
  "reading",
  "listening",
  "writing",
  "speaking",
] as const;

export const VOCAB_MODES = ["passive", "active"] as const;
export type VocabMode = (typeof VOCAB_MODES)[number];

export const TIER_ORDER = ["easy", "intermediate", "hard"] as const;
export type DifficultyTier = (typeof TIER_ORDER)[number];

export type ModuleStage = VocabMode | DifficultyTier;

export const PASS_THRESHOLD = 85;
export const CAPSTONE_TOPIC_SUFFIX = "capstone";

export interface LevelInfo {
  level: CefrLevel;
  title: string;
  subtitle: string;
  examName: string;
  passingRule: string;
  accentColor: string;
  targetCumulativeVocab: number;
  targetNewVocab: number;
}

export interface TopicManifest {
  id: string; // e.g. "a1-c1", "a1-01", "a1-capstone"
  level: CefrLevel;
  kind: UnitKind;
  order: number; // 1-based within level
  titleDe: string;
  titleEn: string;
  description: string;
  goetheFocus: string;
  isCapstone?: boolean;
  vocabCount: number;
  modules: readonly ModuleType[];
}

export type GermanArticle = "der" | "die" | "das" | "";
export type PartOfSpeech = "Nomen" | "Verb" | "Adjektiv" | "Ausdruck" | "Pronomen" | "Präposition";

export interface VocabEntry {
  id: string;
  article: GermanArticle;
  word: string;
  plural: string;
  partOfSpeech: PartOfSpeech;
  english: string;
  exampleDe: string;
  exampleEn: string;
  /** Optional sentence with `___` placeholder */
  clozeDe?: string;
  /** Optional expected word inside cloze blank */
  clozeAnswer?: string;
}

export interface TranslationItem {
  id: string;
  tier: DifficultyTier;
  english: string;
  acceptedAnswers: string[];
  grammarHint: string;
  keyGrammarPoint: string;
  requiredVocabIds?: string[];
  requiredConcepts?: string[];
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
  id: string;
  tier: DifficultyTier;
  formatLabel: string;
  title: string;
  passage: string;
  questions: ObjectiveQuestion[];
  requiredVocabIds?: string[];
}

export interface DialogueLine {
  speaker: string;
  gender: "female" | "male";
  lineDe: string;
  lineEn: string;
}

export interface ListeningTask {
  id: string;
  tier: DifficultyTier;
  formatLabel: string;
  title: string;
  contextEn: string;
  maxReplays: number;
  dialogue: DialogueLine[];
  questions: ObjectiveQuestion[];
  requiredVocabIds?: string[];
}

export interface RequiredPoint {
  id: string;
  labelEn: string;
  /** At least one pattern in this group must appear (case-insensitive substring or regex token) */
  keywordsDe: string[];
}

export interface WritingTask {
  id: string;
  tier: DifficultyTier;
  formatLabel: string;
  scenarioEn: string;
  promptDe: string;
  requiredPoints: RequiredPoint[];
  minWords: number;
  maxWords: number;
  targetConnectors: string[];
  modelAnswerDe: string;
  requiredVocabIds?: string[];
}

export interface SpeakingTargetPhrase {
  labelEn: string;
  patternsDe: string[];
}

export interface SpeakingTask {
  id: string;
  tier: DifficultyTier;
  formatLabel: string;
  scenarioEn: string;
  promptDe: string;
  cueCards: string[];
  targetPhrases: SpeakingTargetPhrase[];
  minWords: number;
  modelTranscriptDe: string;
  partnerQuestionDe: string;
  requiredVocabIds?: string[];
}

export interface TopicContent {
  id: string;
  level: CefrLevel;
  kind: UnitKind;
  order: number;
  titleDe: string;
  titleEn: string;
  description: string;
  goetheFocus: string;
  isCapstone?: boolean;
  vocab: VocabEntry[];
  translations: TranslationItem[];
  reading?: Record<DifficultyTier, ReadingTask[]>;
  listening?: Record<DifficultyTier, ListeningTask[]>;
  writing?: Record<DifficultyTier, WritingTask[]>;
  speaking?: Record<DifficultyTier, SpeakingTask[]>;
}

export interface ProgressRecord {
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  tier: ModuleStage;
  bestScore: number;
  passed: boolean;
  attempts: number;
  updatedAt: string;
}

export interface LearnedVocabRecord {
  vocabId: string;
  unitId: string;
  level: CefrLevel;
  passiveLearned: boolean;
  activeLearned: boolean;
  updatedAt: string;
}

export interface UnitQueueState {
  unitId: string;
  moduleType: ModuleType;
  stage: ModuleStage;
  masteredIds: string[];
  totalCount: number;
  firstTryCorrectCount: number;
  attemptsCount: number;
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
  username: string | null;
  xp: number;
  streakCount: number;
  longestStreak: number;
  dailyGoalXp: number;
  dailyXpEarned: number;
  lastActiveDate: string | null;
  isGuest?: boolean;
}

export type LeaderboardScope = "global" | "friends";
export type LeaderboardPeriod = "daily" | "weekly" | "monthly";

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  username: string;
  periodXp: number;
  totalXp: number;
  streakCount: number;
  isCurrentUser: boolean;
  isFriend: boolean;
}

export interface LeaderboardResponse {
  scope: LeaderboardScope;
  period: LeaderboardPeriod;
  periodStartIso: string;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
}

export type FriendRelationStatus =
  | "none"
  | "pending_sent"
  | "pending_received"
  | "friends";

export interface FriendSearchResult {
  userId: string;
  displayName: string;
  username: string;
  streakCount: number;
  totalXp: number;
  relation: FriendRelationStatus;
}

export interface FriendRequestItem {
  userId: string;
  displayName: string;
  username: string;
  streakCount: number;
  totalXp: number;
  createdAt: string;
}

export interface FriendRequestsResponse {
  incoming: FriendRequestItem[];
  outgoing: FriendRequestItem[];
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
  learnedVocab: LearnedVocabRecord[];
  queueStates: UnitQueueState[];
  masteredTranslationIds?: string[];
  pendingFriendRequests?: number;
}

export interface MissedItemInput {
  itemKey: string;
  promptText: string;
  expectedAnswer: string;
}

export type VocabAnswerVariant = "en" | "de" | "article";

export interface VocabAnswerInput {
  answer: string;
  variant?: VocabAnswerVariant;
}

export interface McqSubmissionInput {
  kind: "mcq";
  answers: Record<string, number>;
}

export interface RubricSubmissionInput {
  kind: "rubric";
  responses: Record<string, string>;
}

export interface VocabSubmissionInput {
  kind: "vocab";
  firstAttemptAnswers: Record<string, VocabAnswerInput>;
  finalAnswers: Record<string, VocabAnswerInput>;
}

export interface TranslationSubmissionInput {
  kind: "translation";
  itemIds: string[];
  allowUnlearnedPractice?: boolean;
  firstAttemptAnswers: Record<string, string>;
  finalAnswers: Record<string, string>;
}

export type ModuleSubmissionInput =
  | McqSubmissionInput
  | RubricSubmissionInput
  | VocabSubmissionInput
  | TranslationSubmissionInput;

export interface SubmitOutcome {
  snapshot: UserProgressSnapshot;
  score?: number;
  passed: boolean;
  xpEarned: number;
  newlyEarnedBadges: AchievementBadge[];
}
