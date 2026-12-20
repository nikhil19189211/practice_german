import {
  PASS_THRESHOLD,
  type SpeakingTask,
  type TranslationItem,
  type VocabEntry,
  type WritingTask,
} from "./types.ts";

export interface TranslationEvaluation {
  isCorrect: boolean;
  diagnostic: string;
  matchedAnswer: string;
  issueType: "exact" | "umlaut" | "capitalization" | "wording";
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
