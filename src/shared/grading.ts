import {
  PASS_THRESHOLD,
  type DifficultyTier,
  type MissedItemInput,
  type ModuleStage,
  type ModuleSubmissionInput,
  type ModuleType,
  type ObjectiveQuestion,
  type SpeakingTask,
  type TopicContent,
  type TranslationItem,
  type VocabAnswerVariant,
  type VocabEntry,
  type VocabMode,
  type WritingTask,
} from "./types.ts";

export interface TranslationEvaluation {
  isCorrect: boolean;
  diagnostic: string;
  matchedAnswer: string;
  issueType: "exact" | "umlaut" | "capitalization" | "wording";
}

export type WordDiffPart =
  | { kind: "match"; text: string }
  | {
      kind: "near";
      userText: string;
      expectedText: string;
      reason: "capitalization" | "umlaut";
    }
  | { kind: "wrong"; text: string }
  | { kind: "missing"; text: string };

function stripEdgePunctuation(token: string): string {
  return token.replace(/^[.,!?;:„“"()–—\-]+|[.,!?;:„“"()–—\-]+$/g, "");
}

function classifyWordPair(
  userTok: string,
  expTok: string
): "exact" | "capitalization" | "umlaut" | null {
  const uCore = foldNonGermanAccents(stripEdgePunctuation(userTok));
  const eCore = foldNonGermanAccents(stripEdgePunctuation(expTok));
  if (!uCore || !eCore) return null;
  if (uCore === eCore) return "exact";
  if (uCore.toLowerCase() === eCore.toLowerCase()) return "capitalization";
  if (
    foldGermanDiacritics(uCore).toLowerCase() === foldGermanDiacritics(eCore).toLowerCase() ||
    foldAsciiDigraphs(uCore).toLowerCase() === foldAsciiDigraphs(eCore).toLowerCase()
  ) {
    return "umlaut";
  }
  return null;
}

/**
 * Aligns a learner's German sentence against an expected sentence by word,
 * surfacing exact matches, capitalization/umlaut near-misses, extra wrong words,
 * and missing words without breaking on word insertions or omissions.
 */
export function computeGermanWordDiff(
  userInput: string,
  expected: string
): WordDiffPart[] {
  const cleanUser = normalizeGermanWhitespaceAndPunctuation(userInput);
  const cleanExp = normalizeGermanWhitespaceAndPunctuation(expected);
  const uTokens = cleanUser ? cleanUser.split(" ") : [];
  const eTokens = cleanExp ? cleanExp.split(" ") : [];

  if (uTokens.length === 0) {
    return eTokens.map((t) => ({ kind: "missing", text: t }));
  }
  if (eTokens.length === 0) {
    return uTokens.map((t) => ({ kind: "wrong", text: t }));
  }

  const m = uTokens.length;
  const n = eTokens.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      const rel = classifyWordPair(uTokens[i], eTokens[j]);
      const pairScore = rel === "exact" ? 3 : rel !== null ? 2 : -1;
      const takeBoth = pairScore >= 0 ? pairScore + dp[i + 1][j + 1] : -1;
      const skipUser = dp[i + 1][j];
      const skipExp = dp[i][j + 1];
      dp[i][j] = Math.max(takeBoth, skipUser, skipExp);
    }
  }

  const parts: WordDiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    const rel = classifyWordPair(uTokens[i], eTokens[j]);
    const pairScore = rel === "exact" ? 3 : rel !== null ? 2 : -1;
    if (pairScore >= 0 && dp[i][j] === pairScore + dp[i + 1][j + 1]) {
      if (rel === "exact") {
        parts.push({ kind: "match", text: eTokens[j] });
      } else if (rel === "capitalization" || rel === "umlaut") {
        parts.push({
          kind: "near",
          userText: stripEdgePunctuation(uTokens[i]),
          expectedText: stripEdgePunctuation(eTokens[j]),
          reason: rel,
        });
      }
      i += 1;
      j += 1;
    } else if (dp[i][j] === dp[i + 1][j]) {
      parts.push({ kind: "wrong", text: uTokens[i] });
      i += 1;
    } else {
      parts.push({ kind: "missing", text: eTokens[j] });
      j += 1;
    }
  }

  while (i < m) {
    parts.push({ kind: "wrong", text: uTokens[i] });
    i += 1;
  }
  while (j < n) {
    parts.push({ kind: "missing", text: eTokens[j] });
    j += 1;
  }

  return parts;
}

/**
 * Strips trailing sentence punctuation and collapses whitespace while preserving
 * German diacritics (ä, ö, ü, ß) and letter casing.
 */
export function normalizeGermanWhitespaceAndPunctuation(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/g, "")
    .trim();
}

/** Normalizes non-German acute accents (`é -> e`, `É -> E`) because German keypads omit `é`. */
function foldNonGermanAccents(input: string): string {
  return input.replace(/é/g, "e").replace(/É/g, "E");
}

/** Replaces German umlauts/ß with ASCII base letters only for diagnostic comparison. */
function foldGermanDiacritics(input: string): string {
  return input
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/Ä/g, "A")
    .replace(/Ö/g, "O")
    .replace(/Ü/g, "U")
    .replace(/ß/g, "ss");
}

/** Replaces German digraph equivalents (`ae`, `oe`, `ue`, `ss`) for diagnostic hints. */
function foldAsciiDigraphs(input: string): string {
  return input
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/Ä/g, "Ae")
    .replace(/Ö/g, "Oe")
    .replace(/Ü/g, "Ue")
    .replace(/ß/g, "ss");
}

export function evaluateTranslation(userInput: string, item: TranslationItem): TranslationEvaluation {
  const cleanedUser = normalizeGermanWhitespaceAndPunctuation(userInput);
  const primary = item.acceptedAnswers[0] ?? "";

  if (!cleanedUser) {
    return {
      isCorrect: false,
      diagnostic: "Please type your German translation before checking.",
      matchedAnswer: primary,
      issueType: "wording",
    };
  }

  for (const candidate of item.acceptedAnswers) {
    const cleanedCandidate = normalizeGermanWhitespaceAndPunctuation(candidate);
    if (foldNonGermanAccents(cleanedUser) === foldNonGermanAccents(cleanedCandidate)) {
      return {
        isCorrect: true,
        diagnostic: "Perfekt! Exact German spelling, case, and word order.",
        matchedAnswer: candidate,
        issueType: "exact",
      };
    }
  }

  // Check if only capitalization differs (e.g. lowercase noun)
  for (const candidate of item.acceptedAnswers) {
    const cleanedCandidate = normalizeGermanWhitespaceAndPunctuation(candidate);
    if (
      foldNonGermanAccents(cleanedUser).toLowerCase() ===
      foldNonGermanAccents(cleanedCandidate).toLowerCase()
    ) {
      return {
        isCorrect: false,
        diagnostic:
          "Almost there! Check German noun capitalization (all nouns and sentence starts must be capitalized).",
        matchedAnswer: candidate,
        issueType: "capitalization",
      };
    }
  }

  // Check if only umlaut/ß differs
  for (const candidate of item.acceptedAnswers) {
    const cleanedCandidate = normalizeGermanWhitespaceAndPunctuation(candidate);
    if (
      foldGermanDiacritics(foldNonGermanAccents(cleanedUser)).toLowerCase() ===
        foldGermanDiacritics(foldNonGermanAccents(cleanedCandidate)).toLowerCase() ||
      foldAsciiDigraphs(foldNonGermanAccents(cleanedUser)).toLowerCase() ===
        foldAsciiDigraphs(foldNonGermanAccents(cleanedCandidate)).toLowerCase()
    ) {
      return {
        isCorrect: false,
        diagnostic:
          "Close! Check German umlauts and eszett (ä, ö, ü, ß) — use the German keypad above the input.",
        matchedAnswer: candidate,
        issueType: "umlaut",
      };
    }
  }

  return {
    isCorrect: false,
    diagnostic: `Expected: "${primary}". Review: ${item.grammarHint}`,
    matchedAnswer: primary,
    issueType: "wording",
  };
}

export function evaluateClozeWord(userInput: string, expectedWord: string): {
  isCorrect: boolean;
  diagnostic: string;
} {
  const cleaned = userInput.trim().replace(/[.!?,;:]+$/g, "");
  const expected = expectedWord.trim();

  if (cleaned === expected) {
    return { isCorrect: true, diagnostic: "Richtig!" };
  }
  if (cleaned.toLowerCase() === expected.toLowerCase()) {
    return {
      isCorrect: false,
      diagnostic: `Watch capitalization: "${expected}"`,
    };
  }
  if (
    foldGermanDiacritics(cleaned).toLowerCase() === foldGermanDiacritics(expected).toLowerCase()
  ) {
    return {
      isCorrect: false,
      diagnostic: `Watch umlaut / ß spelling: "${expected}"`,
    };
  }
  return {
    isCorrect: false,
    diagnostic: `Correct word: "${expected}"`,
  };
}

export function evaluateActiveVocab(
  userInput: string,
  entry: Pick<VocabEntry, "article" | "word">
): {
  isCorrect: boolean;
  expected: string;
  diagnostic: string;
} {
  const expected = entry.article ? `${entry.article} ${entry.word}` : entry.word;
  const cleaned = userInput.trim().replace(/\s+/g, " ").replace(/[.!?,;:]+$/g, "");

  if (!cleaned) {
    return {
      isCorrect: false,
      expected,
      diagnostic: `Please type the German answer${entry.article ? " with article (der/die/das)" : ""}.`,
    };
  }

  if (foldNonGermanAccents(cleaned) === foldNonGermanAccents(expected)) {
    return { isCorrect: true, expected, diagnostic: "Richtig! Exact match." };
  }

  if (
    entry.article &&
    foldNonGermanAccents(cleaned).toLowerCase() === foldNonGermanAccents(entry.word).toLowerCase()
  ) {
    return {
      isCorrect: false,
      expected,
      diagnostic: `Include the article (der / die / das)! Expected: "${expected}"`,
    };
  }

  const parts = cleaned.split(" ");
  if (
    entry.article &&
    parts.length >= 2 &&
    ["der", "die", "das"].includes(parts[0].toLowerCase()) &&
    foldNonGermanAccents(parts.slice(1).join(" ")) === foldNonGermanAccents(entry.word) &&
    parts[0].toLowerCase() !== entry.article
  ) {
    return {
      isCorrect: false,
      expected,
      diagnostic: `Right word, wrong article! Expected "${expected}" (not "${parts[0]}").`,
    };
  }

  if (foldNonGermanAccents(cleaned).toLowerCase() === foldNonGermanAccents(expected).toLowerCase()) {
    return {
      isCorrect: false,
      expected,
      diagnostic: `Watch German capitalization: "${expected}"`,
    };
  }

  if (
    foldGermanDiacritics(foldNonGermanAccents(cleaned)).toLowerCase() ===
      foldGermanDiacritics(foldNonGermanAccents(expected)).toLowerCase() ||
    foldAsciiDigraphs(foldNonGermanAccents(cleaned)).toLowerCase() ===
      foldAsciiDigraphs(foldNonGermanAccents(expected)).toLowerCase()
  ) {
    return {
      isCorrect: false,
      expected,
      diagnostic: `Watch umlaut / ß spelling: "${expected}"`,
    };
  }

  return {
    isCorrect: false,
    expected,
    diagnostic: `Correct answer: "${expected}"`,
  };
}

export interface RubricEvaluation {
  score: number;
  passed: boolean;
  wordCount: number;
  matchedPoints: string[];
  missingPoints: string[];
  connectorsFound: string[];
  feedback: string[];
}

function tokenizeWords(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean);
}

function hasTextSpam(words: string[]): boolean {
  if (words.length < 4) return false;
  const unique = new Set(words.map((w) => w.toLowerCase()));
  return unique.size / words.length < 0.35;
}

export function evaluateWriting(text: string, task: WritingTask): RubricEvaluation {
  const trimmed = text.trim();
  const words = tokenizeWords(trimmed);
  const wordCount = words.length;
  const lower = trimmed.toLowerCase();

  if (wordCount === 0) {
    return {
      score: 0,
      passed: false,
      wordCount: 0,
      matchedPoints: [],
      missingPoints: task.requiredPoints.map((p) => p.labelEn),
      connectorsFound: [],
      feedback: ["Write your response in German covering all required content points."],
    };
  }

  if (hasTextSpam(words)) {
    return {
      score: 15,
      passed: false,
      wordCount,
      matchedPoints: [],
      missingPoints: task.requiredPoints.map((p) => p.labelEn),
      connectorsFound: [],
      feedback: ["Avoid repeating the same words; write complete, varied German sentences."],
    };
  }

  // 1. Word count (25 pts)
  const wordRatio = Math.min(1, wordCount / Math.max(1, task.minWords));
  const lengthPts = Math.round(wordRatio * 25);

  // 2. Content points / Inhaltspunkte (45 pts)
  const matchedPoints: string[] = [];
  const missingPoints: string[] = [];
  for (const point of task.requiredPoints) {
    const hit = point.keywordsDe.some((kw) => lower.includes(kw.toLowerCase()));
    if (hit) {
      matchedPoints.push(point.labelEn);
    } else {
      missingPoints.push(point.labelEn);
    }
  }
  const contentRatio =
    task.requiredPoints.length === 0 ? 1 : matchedPoints.length / task.requiredPoints.length;
  const contentPts = Math.round(contentRatio * 45);

  // 3. Target connectors & structure (15 pts)
  const connectorsFound = task.targetConnectors.filter((c) => lower.includes(c.toLowerCase()));
  const targetMinConnectors = Math.min(2, task.targetConnectors.length);
  const connectorRatio =
    targetMinConnectors === 0 ? 1 : Math.min(1, connectorsFound.length / targetMinConnectors);
  const connectorPts = Math.round(connectorRatio * 15);

  // 4. Orthography, punctuation & German sentence signals (15 pts)
  let orthoPts = 0;
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 2);
  if (sentences.length >= 2) orthoPts += 5;
  const startsCapitalized = /^[A-ZÄÖÜ]/.test(trimmed);
  if (startsCapitalized) orthoPts += 5;
  const hasCapitalizedMidNounsOrPunct =
    /[.!?]$/.test(trimmed) && /\s[A-ZÄÖÜ][a-zäöüß]{2,}/.test(trimmed);
  if (hasCapitalizedMidNounsOrPunct) orthoPts += 5;

  const score = Math.min(100, lengthPts + contentPts + connectorPts + orthoPts);
  const feedback: string[] = [];
  if (wordCount < task.minWords) {
    feedback.push(
      `Word count is ${wordCount}/${task.minWords} minimum — expand your points with details.`
    );
  }
  if (missingPoints.length > 0) {
    feedback.push(`Cover missing point(s): ${missingPoints.join("; ")}.`);
  }
  if (connectorsFound.length < targetMinConnectors) {
    feedback.push(`Use level connectors such as: ${task.targetConnectors.join(", ")}.`);
  }
  if (!startsCapitalized || !/[.!?]$/.test(trimmed)) {
    feedback.push("Start sentences with a capital letter and close with proper punctuation.");
  }
  if (score >= PASS_THRESHOLD && feedback.length === 0) {
    feedback.push("Strong Goethe-ready writing: all content points, length, and structure met.");
  }

  return {
    score,
    passed: score >= PASS_THRESHOLD,
    wordCount,
    matchedPoints,
    missingPoints,
    connectorsFound,
    feedback,
  };
}

export function evaluateSpeaking(transcript: string, task: SpeakingTask): RubricEvaluation {
  const trimmed = transcript.trim();
  const words = tokenizeWords(trimmed);
  const wordCount = words.length;
  const lower = trimmed.toLowerCase();

  if (wordCount === 0) {
    return {
      score: 0,
      passed: false,
      wordCount: 0,
      matchedPoints: [],
      missingPoints: task.targetPhrases.map((p) => p.labelEn),
      connectorsFound: [],
      feedback: [
        "Record your German response or enter your spoken transcript to check against the Goethe rubric.",
      ],
    };
  }

  if (hasTextSpam(words)) {
    return {
      score: 15,
      passed: false,
      wordCount,
      matchedPoints: [],
      missingPoints: task.targetPhrases.map((p) => p.labelEn),
      connectorsFound: [],
      feedback: ["Speak full natural German sentences covering all prompt cards."],
    };
  }

  // 1. Spoken length & fluency (30 pts)
  const lengthPts = Math.round(Math.min(1, wordCount / Math.max(1, task.minWords)) * 30);

  // 2. Prompt target phrases (50 pts)
  const matchedPoints: string[] = [];
  const missingPoints: string[] = [];
  for (const phrase of task.targetPhrases) {
    const hit = phrase.patternsDe.some((pat) => lower.includes(pat.toLowerCase()));
    if (hit) {
      matchedPoints.push(phrase.labelEn);
    } else {
      missingPoints.push(phrase.labelEn);
    }
  }
  const phraseRatio =
    task.targetPhrases.length === 0 ? 1 : matchedPoints.length / task.targetPhrases.length;
  const phrasePts = Math.round(phraseRatio * 50);

  // 3. Cohesive discourse & lexical variety (20 pts)
  const uniqueWords = new Set(words.map((w) => w.toLowerCase())).size;
  const varietyRatio = uniqueWords / Math.max(1, wordCount);
  const varietyPts = varietyRatio >= 0.6 ? 12 : Math.round(varietyRatio * 15);
  const germanDiscourseMarkers = [
    "ich",
    "und",
    "aber",
    "weil",
    "deshalb",
    "zuerst",
    "außerdem",
    "meiner meinung",
    "könnten",
    "möchte",
  ];
  const connectorsFound = germanDiscourseMarkers.filter((m) => lower.includes(m));
  const markerPts = connectorsFound.length >= 2 ? 8 : connectorsFound.length * 4;

  const score = Math.min(100, lengthPts + phrasePts + varietyPts + markerPts);
  const feedback: string[] = [];
  if (wordCount < task.minWords) {
    feedback.push(
      `Spoke ${wordCount}/${task.minWords} target words — elaborate further on every cue card.`
    );
  }
  if (missingPoints.length > 0) {
    feedback.push(`Address remaining cue(s): ${missingPoints.join("; ")}.`);
  }
  if (score >= PASS_THRESHOLD && feedback.length === 0) {
    feedback.push("Clear, well-structured German speaking response meeting ≥ 85% criteria.");
  }

  return {
    score,
    passed: score >= PASS_THRESHOLD,
    wordCount,
    matchedPoints,
    missingPoints,
    connectorsFound,
    feedback,
  };
}

/** Formats a German vocab entry with its article when present. */
export function formatVocabEntryDe(entry: VocabEntry): string {
  return entry.article ? `${entry.article} ${entry.word}` : entry.word;
}

/** Grades one passive or active vocab answer against a curriculum VocabEntry. */
export function evaluateVocabAnswer(
  entry: VocabEntry,
  mode: VocabMode,
  answer: string,
  variant?: VocabAnswerVariant
): { isCorrect: boolean; expected: string } {
  if (mode === "active") {
    const res = evaluateActiveVocab(answer, entry);
    return { isCorrect: res.isCorrect, expected: res.expected };
  }

  const trimmed = answer.trim();
  const formatDe = formatVocabEntryDe(entry);
  if (variant === "article") {
    return {
      isCorrect: Boolean(entry.article) && trimmed === entry.article,
      expected: entry.article || formatDe,
    };
  }
  if (variant === "en") {
    return {
      isCorrect: trimmed === entry.english,
      expected: entry.english,
    };
  }
  if (variant === "de") {
    return {
      isCorrect: trimmed === formatDe,
      expected: formatDe,
    };
  }
  return {
    isCorrect:
      trimmed === entry.english ||
      trimmed === formatDe ||
      (Boolean(entry.article) && trimmed === entry.article),
    expected: formatDe,
  };
}

/** Strips pre-submit exam answers from a TopicContent payload sent to browsers. */
export function sanitizeTopicForClient(topic: TopicContent): TopicContent {
  const stripQuestions = <T extends { questions: ObjectiveQuestion[] }>(tasks: T[]): T[] =>
    tasks.map((task) => ({
      ...task,
      questions: task.questions.map((q) => ({
        ...q,
        correctIndex: -1,
        evidenceQuote: undefined,
        explanation: "",
      })),
    }));

  return {
    ...topic,
    reading: topic.reading
      ? {
          easy: stripQuestions(topic.reading.easy ?? []),
          intermediate: stripQuestions(topic.reading.intermediate ?? []),
          hard: stripQuestions(topic.reading.hard ?? []),
        }
      : undefined,
    listening: topic.listening
      ? {
          easy: stripQuestions(topic.listening.easy ?? []),
          intermediate: stripQuestions(topic.listening.intermediate ?? []),
          hard: stripQuestions(topic.listening.hard ?? []),
        }
      : undefined,
    writing: topic.writing
      ? {
          easy: (topic.writing.easy ?? []).map((t) => ({ ...t, modelAnswerDe: "" })),
          intermediate: (topic.writing.intermediate ?? []).map((t) => ({ ...t, modelAnswerDe: "" })),
          hard: (topic.writing.hard ?? []).map((t) => ({ ...t, modelAnswerDe: "" })),
        }
      : undefined,
    speaking: topic.speaking
      ? {
          easy: (topic.speaking.easy ?? []).map((t) => ({ ...t, modelTranscriptDe: "" })),
          intermediate: (topic.speaking.intermediate ?? []).map((t) => ({ ...t, modelTranscriptDe: "" })),
          hard: (topic.speaking.hard ?? []).map((t) => ({ ...t, modelTranscriptDe: "" })),
        }
      : undefined,
  };
}

export interface ServerGradedOutcome {
  ok: true;
  score: number;
  missedItems: MissedItemInput[];
  masteredVocabIds?: string[];
  verifiedTranslationIds?: string[];
}

/**
 * Computes score, missed items, and verified item IDs from user responses on the server
 * (also reused locally by guest preview so grading rules never diverge).
 */
export function gradeModuleSubmission(params: {
  topic: TopicContent;
  moduleType: ModuleType;
  tier: ModuleStage;
  submission: ModuleSubmissionInput;
  existingQueueMasteredIds?: string[];
  existingQueueFirstTryCount?: number;
  learnedVocabIds?: Set<string>;
}): ServerGradedOutcome | { ok: false; error: string } {
  const { topic, moduleType, tier, submission } = params;

  if (moduleType === "reading" || moduleType === "listening") {
    if (submission.kind !== "mcq") {
      return { ok: false, error: "Invalid MCQ submission payload." };
    }
    const tasks = topic[moduleType]?.[tier as DifficultyTier] ?? [];
    if (tasks.length === 0) {
      return { ok: false, error: "No tasks found for this tier." };
    }
    let correct = 0;
    let total = 0;
    const missedItems: MissedItemInput[] = [];
    for (const task of tasks) {
      for (const q of task.questions) {
        total += 1;
        if (submission.answers[q.id] === q.correctIndex) {
          correct += 1;
        } else {
          missedItems.push({
            itemKey: `${topic.id}:${moduleType}:${tier}:${q.id}`,
            promptText: q.prompt,
            expectedAnswer: q.options[q.correctIndex] ?? "",
          });
        }
      }
    }
    return {
      ok: true,
      score: Math.round((correct / Math.max(1, total)) * 100),
      missedItems,
    };
  }

  if (moduleType === "writing") {
    if (submission.kind !== "rubric") {
      return { ok: false, error: "Invalid writing submission payload." };
    }
    const tasks = topic.writing?.[tier as DifficultyTier] ?? [];
    if (tasks.length === 0) {
      return { ok: false, error: "No writing tasks found for this tier." };
    }
    let scoreSum = 0;
    const missedItems: MissedItemInput[] = [];
    for (const t of tasks) {
      const res = evaluateWriting(submission.responses[t.id] ?? "", t);
      scoreSum += res.score;
      if (res.score < PASS_THRESHOLD) {
        missedItems.push({
          itemKey: `${topic.id}:writing:${tier}:${t.id}`,
          promptText: `${t.formatLabel}: ${t.scenarioEn}`,
          expectedAnswer: t.modelAnswerDe,
        });
      }
    }
    return {
      ok: true,
      score: Math.round(scoreSum / tasks.length),
      missedItems,
    };
  }

  if (moduleType === "speaking") {
    if (submission.kind !== "rubric") {
      return { ok: false, error: "Invalid speaking submission payload." };
    }
    const tasks = topic.speaking?.[tier as DifficultyTier] ?? [];
    if (tasks.length === 0) {
      return { ok: false, error: "No speaking tasks found for this tier." };
    }
    let scoreSum = 0;
    const missedItems: MissedItemInput[] = [];
    for (const t of tasks) {
      const res = evaluateSpeaking(submission.responses[t.id] ?? "", t);
      scoreSum += res.score;
      if (res.score < PASS_THRESHOLD) {
        missedItems.push({
          itemKey: `${topic.id}:speaking:${tier}:${t.id}`,
          promptText: `${t.formatLabel}: ${t.scenarioEn}`,
          expectedAnswer: t.modelTranscriptDe,
        });
      }
    }
    return {
      ok: true,
      score: Math.round(scoreSum / tasks.length),
      missedItems,
    };
  }

  if (moduleType === "vocab") {
    if (submission.kind !== "vocab" || (tier !== "passive" && tier !== "active")) {
      return { ok: false, error: "Invalid vocabulary submission payload." };
    }
    const validEntryIds = new Set(topic.vocab.map((v) => v.id));
    const prevMastered = new Set(
      (params.existingQueueMasteredIds ?? []).filter((id) => validEntryIds.has(id))
    );
    if (prevMastered.size >= topic.vocab.length) {
      prevMastered.clear();
    }

    let firstTryCorrect = Math.max(
      0,
      Math.min(prevMastered.size, params.existingQueueFirstTryCount ?? 0)
    );
    const missedItems: MissedItemInput[] = [];

    for (const entry of topic.vocab) {
      if (prevMastered.has(entry.id)) continue;
      const finalAns = submission.finalAnswers[entry.id];
      if (
        !finalAns ||
        typeof finalAns.answer !== "string" ||
        !evaluateVocabAnswer(entry, tier, finalAns.answer, finalAns.variant).isCorrect
      ) {
        return {
          ok: false,
          error: "Complete every vocabulary item with a verified answer before submitting.",
        };
      }
      const firstAns = submission.firstAttemptAnswers[entry.id] ?? finalAns;
      if (
        firstAns &&
        typeof firstAns.answer === "string" &&
        evaluateVocabAnswer(entry, tier, firstAns.answer, firstAns.variant).isCorrect
      ) {
        firstTryCorrect += 1;
      } else {
        missedItems.push({
          itemKey: `${topic.id}:vocab:${tier}:${entry.id}`,
          promptText: `${entry.english} (${tier})`,
          expectedAnswer: formatVocabEntryDe(entry),
        });
      }
    }

    return {
      ok: true,
      score: Math.round((firstTryCorrect / Math.max(1, topic.vocab.length)) * 100),
      missedItems,
      masteredVocabIds: topic.vocab.map((v) => v.id),
    };
  }

  // Translation module
  if (submission.kind !== "translation") {
    return { ok: false, error: "Invalid translation submission payload." };
  }
  const tierItems = topic.translations.filter((t) => t.tier === tier);
  if (tierItems.length === 0) {
    return { ok: false, error: "No translation items found for this tier." };
  }

  const tierItemMap = new Map(tierItems.map((it) => [it.id, it]));
  const uniqueIds = Array.from(new Set(submission.itemIds)).filter((id) => tierItemMap.has(id));
  if (uniqueIds.length === 0 || uniqueIds.length !== submission.itemIds.length) {
    return { ok: false, error: "Invalid translation item IDs." };
  }

  const learnedSet = params.learnedVocabIds ?? new Set<string>();
  const unlockedItems = tierItems.filter(
    (it) => !it.requiredVocabIds?.length || it.requiredVocabIds.every((id) => learnedSet.has(id))
  );
  const expectedMinCount =
    submission.allowUnlearnedPractice || unlockedItems.length === 0
      ? tierItems.length
      : unlockedItems.length;
  if (uniqueIds.length < expectedMinCount) {
    return { ok: false, error: "All active translation items must be completed before submitting." };
  }

  const uniqueIdSet = new Set(uniqueIds);
  const prevMastered = new Set(
    (params.existingQueueMasteredIds ?? []).filter((id) => uniqueIdSet.has(id))
  );
  if (prevMastered.size >= uniqueIds.length) {
    prevMastered.clear();
  }

  let firstTryCorrect = Math.max(
    0,
    Math.min(prevMastered.size, params.existingQueueFirstTryCount ?? 0)
  );
  const missedItems: MissedItemInput[] = [];

  for (const id of uniqueIds) {
    if (prevMastered.has(id)) continue;
    const item = tierItemMap.get(id)!;
    const finalAns = submission.finalAnswers[id] ?? "";
    if (!evaluateTranslation(finalAns, item).isCorrect) {
      return {
        ok: false,
        error: "Complete every translation sentence accurately before submitting.",
      };
    }
    const firstAns = submission.firstAttemptAnswers[id] ?? finalAns;
    if (evaluateTranslation(firstAns, item).isCorrect) {
      firstTryCorrect += 1;
    } else {
      missedItems.push({
        itemKey: `${topic.id}:translation:${tier}:${item.id}`,
        promptText: `Translate: "${item.english}"`,
        expectedAnswer: item.acceptedAnswers[0] ?? "",
      });
    }
  }

  return {
    ok: true,
    score: Math.round((firstTryCorrect / Math.max(1, uniqueIds.length)) * 100),
    missedItems,
    verifiedTranslationIds: uniqueIds,
  };
}
