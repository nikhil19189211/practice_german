import { describe, expect, it } from "vitest";
import {
  computeGermanWordDiff,
  evaluateActiveVocab,
  evaluateClozeWord,
  evaluateSpeaking,
  evaluateTranslation,
  evaluateWriting,
  gradeModuleSubmission,
  sanitizeTopicForClient,
} from "../grading.ts";
import {
  buildProgressMap,
  computeLevelReadiness,
  computeStageCompletionXp,
  getNextRecommendedStep,
  getStagesForModule,
  getUnlockBlockerMessage,
  isGuestAllowedTopic,
  isLevelUnlocked,
  isModuleUnlocked,
  isTierUnlocked,
  isTopicUnlocked,
  shuffleArray,
} from "../progression.ts";
import {
  CEFR_LEVELS,
  PASS_THRESHOLD,
  type ProgressRecord,
  type SpeakingTask,
  type TopicContent,
  type TranslationItem,
  type WritingTask,
} from "../types.ts";
import { getTopicsForLevel } from "../curriculumManifest.ts";

describe("Goethe Open-Level Concept -> Topic Progression Engine", () => {
  it("opens all CEFR levels (A1–C2), each level's first concept, Vocab (Passive+Active), and Translation Easy by default", () => {
    const map = buildProgressMap([]);
    for (const lvl of CEFR_LEVELS) {
      expect(isLevelUnlocked(map, lvl)).toBe(true);
      const firstConceptId = `${lvl.toLowerCase()}-c1`;
      expect(isTopicUnlocked(map, lvl, firstConceptId)).toBe(true);
      expect(isTopicUnlocked(map, lvl, `${lvl.toLowerCase()}-c2`)).toBe(false);

      expect(isModuleUnlocked(map, lvl, firstConceptId, "vocab")).toBe(true);
      expect(isModuleUnlocked(map, lvl, firstConceptId, "translation")).toBe(true);

      expect(isTierUnlocked(map, lvl, firstConceptId, "vocab", "passive")).toBe(true);
      expect(isTierUnlocked(map, lvl, firstConceptId, "vocab", "active")).toBe(true);

      expect(isTierUnlocked(map, lvl, firstConceptId, "translation", "easy")).toBe(true);
      expect(isTierUnlocked(map, lvl, firstConceptId, "translation", "intermediate")).toBe(false);
      expect(isTierUnlocked(map, lvl, firstConceptId, "translation", "hard")).toBe(false);
    }
  });

  it("keeps translation tiers sequential (easy -> intermediate -> hard)", () => {
    const records: ProgressRecord[] = [
      {
        level: "A1",
        topicId: "a1-c1",
        moduleType: "translation",
        tier: "easy",
        bestScore: 90,
        passed: true,
        attempts: 1,
        updatedAt: "2026-12-19T10:00:00Z",
      },
    ];
    const map1 = buildProgressMap(records);
    expect(isTierUnlocked(map1, "A1", "a1-c1", "translation", "intermediate")).toBe(true);
    expect(isTierUnlocked(map1, "A1", "a1-c1", "translation", "hard")).toBe(false);

    records.push({
      level: "A1",
      topicId: "a1-c1",
      moduleType: "translation",
      tier: "intermediate",
      bestScore: 88,
      passed: true,
      attempts: 1,
      updatedAt: "2026-12-19T10:05:00Z",
    });
    const map2 = buildProgressMap(records);
    expect(isTierUnlocked(map2, "A1", "a1-c1", "translation", "hard")).toBe(true);
  });

  it("unlocks all 4 topic exam sections (Reading, Listening, Writing, Speaking) together once Vocab & Translation complete", () => {
    const a1Units = getTopicsForLevel("A1");
    const records: ProgressRecord[] = [];
    for (const unit of a1Units.filter((u) => u.kind === "concept")) {
      for (const mod of unit.modules) {
        for (const stage of getStagesForModule(mod)) {
          records.push({
            level: "A1",
            topicId: unit.id,
            moduleType: mod,
            tier: stage,
            bestScore: 95,
            passed: true,
            attempts: 1,
            updatedAt: "2026-12-19T10:00:00Z",
          });
        }
      }
    }

    const beforeMap = buildProgressMap(records);
    expect(isTopicUnlocked(beforeMap, "A1", "a1-01")).toBe(true);
    expect(isModuleUnlocked(beforeMap, "A1", "a1-01", "vocab")).toBe(true);
    expect(isModuleUnlocked(beforeMap, "A1", "a1-01", "translation")).toBe(true);
    expect(isModuleUnlocked(beforeMap, "A1", "a1-01", "reading")).toBe(false);
    expect(isModuleUnlocked(beforeMap, "A1", "a1-01", "speaking")).toBe(false);

    // Complete vocab + translation of a1-01
    for (const mod of ["vocab", "translation"] as const) {
      for (const stage of getStagesForModule(mod)) {
        records.push({
          level: "A1",
          topicId: "a1-01",
          moduleType: mod,
          tier: stage,
          bestScore: 90,
          passed: true,
          attempts: 1,
          updatedAt: "2026-12-19T10:00:00Z",
        });
      }
    }

    const afterMap = buildProgressMap(records);
    expect(isModuleUnlocked(afterMap, "A1", "a1-01", "reading")).toBe(true);
    expect(isModuleUnlocked(afterMap, "A1", "a1-01", "listening")).toBe(true);
    expect(isModuleUnlocked(afterMap, "A1", "a1-01", "writing")).toBe(true);
    expect(isModuleUnlocked(afterMap, "A1", "a1-01", "speaking")).toBe(true);

    // Still requires 85% inside reading easy -> intermediate
    records.push({
      level: "A1",
      topicId: "a1-01",
      moduleType: "reading",
      tier: "easy",
      bestScore: 84,
      passed: false,
      attempts: 1,
      updatedAt: "2026-12-19T10:10:00Z",
    });
    const gatedMap = buildProgressMap(records);
    expect(isTierUnlocked(gatedMap, "A1", "a1-01", "reading", "intermediate")).toBe(false);
    expect(getUnlockBlockerMessage(gatedMap, "A1", "a1-01", "reading", "intermediate")).toContain(
      `${PASS_THRESHOLD}%`
    );
  });

  it("computes level readiness and supports preferredLevel in getNextRecommendedStep", () => {
    const a1Units = getTopicsForLevel("A1");
    const records: ProgressRecord[] = [];
    for (const unit of a1Units) {
      for (const mod of unit.modules) {
        for (const stage of getStagesForModule(mod)) {
          records.push({
            level: "A1",
            topicId: unit.id,
            moduleType: mod,
            tier: stage,
            bestScore: 90,
            passed: true,
            attempts: 1,
            updatedAt: "2026-12-19T10:00:00Z",
          });
        }
      }
    }

    const fullA1Map = buildProgressMap(records);
    expect(computeLevelReadiness(fullA1Map, "A1").overallPct).toBe(100);
    expect(getNextRecommendedStep(fullA1Map, "B1")).toMatchObject({
      level: "B1",
      topicId: "b1-c1",
      moduleType: "vocab",
      tier: "passive",
    });
  });
});

describe("German Grading & Rubric Engine", () => {
  const sampleTranslation: TranslationItem = {
    id: "t1",
    tier: "easy",
    english: "I live in Munich.",
    acceptedAnswers: ["Ich wohne in München."],
    grammarHint: "Capitalize München and use ü.",
    keyGrammarPoint: "Präsens + Umlaut",
  };

  it("evaluates active vocab strictly with article (german.net style)", () => {
    const noun = { article: "der" as const, word: "Tisch" };
    expect(evaluateActiveVocab("der Tisch", noun).isCorrect).toBe(true);
    expect(evaluateActiveVocab("Tisch", noun).isCorrect).toBe(false);
    expect(evaluateActiveVocab("die Tisch", noun).diagnostic).toContain("wrong article");
    expect(evaluateActiveVocab("der tisch", noun).diagnostic).toContain("capitalization");
    expect(evaluateActiveVocab("das Cafe", { article: "das", word: "Café" }).isCorrect).toBe(true);
    expect(evaluateActiveVocab("das cafe", { article: "das", word: "Café" }).isCorrect).toBe(false);
  });

  it("validates exact German translation, capitalization, and umlauts", () => {
    expect(evaluateTranslation("Ich wohne in München", sampleTranslation).isCorrect).toBe(true);
    expect(evaluateTranslation("Ich wohne in München!", sampleTranslation).isCorrect).toBe(true);

    const capIssue = evaluateTranslation("ich wohne in münchen.", sampleTranslation);
    expect(capIssue.isCorrect).toBe(false);
    expect(capIssue.issueType).toBe("capitalization");

    const umlautIssue = evaluateTranslation("Ich wohne in Munchen.", sampleTranslation);
    expect(umlautIssue.isCorrect).toBe(false);
    expect(umlautIssue.issueType).toBe("umlaut");
  });

  it("evaluates cloze words with German spelling sensitivity", () => {
    expect(evaluateClozeWord("Straße", "Straße").isCorrect).toBe(true);
    expect(evaluateClozeWord("straße", "Straße").isCorrect).toBe(false);
    expect(evaluateClozeWord("Strasse", "Straße").isCorrect).toBe(false);
  });

  it("scores writing rubrics accurately and blocks repetition spam", () => {
    const task: WritingTask = {
      id: "w1",
      tier: "easy",
      formatLabel: "Kurznachricht",
      scenarioEn: "Invite a friend to coffee",
      promptDe: "Schreiben Sie eine Nachricht.",
      requiredPoints: [
        { id: "p1", labelEn: "Greeting", keywordsDe: ["hallo", "liebe", "lieber"] },
        { id: "p2", labelEn: "Time & Place", keywordsDe: ["uhr", "café", "samstag"] },
      ],
      minWords: 20,
      maxWords: 50,
      targetConnectors: ["und", "aber"],
      modelAnswerDe:
        "Hallo Anna, wie geht es dir? Am Samstag habe ich Zeit und möchte gern mit dir ins Café gehen. Wir können uns um 15 Uhr treffen, aber sag mir bitte noch Bescheid!",
    };

    const spam = evaluateWriting("hallo hallo hallo hallo hallo hallo hallo", task);
    expect(spam.passed).toBe(false);

    const modelRes = evaluateWriting(task.modelAnswerDe, task);
    expect(modelRes.score).toBeGreaterThanOrEqual(PASS_THRESHOLD);
    expect(modelRes.passed).toBe(true);
  });

  it("scores speaking transcripts against target cues", () => {
    const task: SpeakingTask = {
      id: "s1",
      tier: "easy",
      formatLabel: "Sich vorstellen",
      scenarioEn: "Introduce yourself",
      promptDe: "Stellen Sie sich vor.",
      cueCards: ["Name", "Land", "Beruf"],
      targetPhrases: [
        { labelEn: "Name", patternsDe: ["ich heiße", "mein name"] },
        { labelEn: "Origin", patternsDe: ["ich komme aus"] },
      ],
      minWords: 15,
      modelTranscriptDe:
        "Hallo, ich heiße Lukas und ich komme aus Österreich. Ich arbeite als Ingenieur und lerne Deutsch.",
      partnerQuestionDe: "Wie heißen Sie?",
    };

    const good = evaluateSpeaking(task.modelTranscriptDe, task);
    expect(good.score).toBeGreaterThanOrEqual(PASS_THRESHOLD);
    expect(good.passed).toBe(true);
  });

  it("computes tiered XP, 100% first-pass bonus, scaled repeat pass, and 0 XP on failure", () => {
    // Failed attempts earn 0 XP
    expect(
      computeStageCompletionXp({
        moduleType: "reading",
        tier: "hard",
        score: 84,
        passed: false,
        wasAlreadyPassed: false,
      })
    ).toBe(0);

    // First-time tier clears (easy=10, intermediate=20, hard=50)
    expect(
      computeStageCompletionXp({
        moduleType: "reading",
        tier: "easy",
        score: 90,
        passed: true,
        wasAlreadyPassed: false,
      })
    ).toBe(10);
    expect(
      computeStageCompletionXp({
        moduleType: "listening",
        tier: "intermediate",
        score: 90,
        passed: true,
        wasAlreadyPassed: false,
      })
    ).toBe(20);
    expect(
      computeStageCompletionXp({
        moduleType: "writing",
        tier: "hard",
        score: 90,
        passed: true,
        wasAlreadyPassed: false,
      })
    ).toBe(50);

    // 100% first-time pass adds +20 XP bonus (30 / 40 / 70 total)
    expect(
      computeStageCompletionXp({
        moduleType: "reading",
        tier: "easy",
        score: 100,
        passed: true,
        wasAlreadyPassed: false,
      })
    ).toBe(30);
    expect(
      computeStageCompletionXp({
        moduleType: "speaking",
        tier: "hard",
        score: 100,
        passed: true,
        wasAlreadyPassed: false,
      })
    ).toBe(70);

    // Repeat passes pay scaled XP (5 / 10 / 15) without 100% bonus
    expect(
      computeStageCompletionXp({
        moduleType: "reading",
        tier: "easy",
        score: 100,
        passed: true,
        wasAlreadyPassed: true,
      })
    ).toBe(5);
    expect(
      computeStageCompletionXp({
        moduleType: "reading",
        tier: "intermediate",
        score: 100,
        passed: true,
        wasAlreadyPassed: true,
      })
    ).toBe(10);
    expect(
      computeStageCompletionXp({
        moduleType: "reading",
        tier: "hard",
        score: 100,
        passed: true,
        wasAlreadyPassed: true,
      })
    ).toBe(15);

    // Vocab completion gives +20 only on 100% first-time accuracy (1 XP/word credited per word)
    expect(
      computeStageCompletionXp({
        moduleType: "vocab",
        tier: "passive",
        score: 90,
        passed: true,
        wasAlreadyPassed: false,
      })
    ).toBe(0);
    expect(
      computeStageCompletionXp({
        moduleType: "vocab",
        tier: "active",
        score: 100,
        passed: true,
        wasAlreadyPassed: false,
      })
    ).toBe(20);
  });

  it("shuffles queue items without mutating or losing elements", () => {
    const source = ["a", "b", "c", "d", "e", "f"];
    const shuffled = shuffleArray(source);
    expect(source).toEqual(["a", "b", "c", "d", "e", "f"]);
    expect(shuffled).toHaveLength(source.length);
    expect([...shuffled].sort()).toEqual([...source].sort());
  });

  it("restricts unauthenticated guest access strictly to A1 Concept 1", () => {
    expect(isGuestAllowedTopic("A1", "a1-c1")).toBe(true);
    expect(isGuestAllowedTopic("A1", "a1-c2")).toBe(false);
    expect(isGuestAllowedTopic("A1", "a1-01")).toBe(false);
    expect(isGuestAllowedTopic("A2", "a2-c1")).toBe(false);
    expect(isGuestAllowedTopic("C2", "c2-c1")).toBe(false);
  });

  it("redacts exam answers for client and grades submissions server-side", () => {
    const sampleUnit: TopicContent = {
      id: "a1-01",
      level: "A1",
      kind: "topic",
      order: 9,
      titleDe: "Test",
      titleEn: "Test",
      description: "Test",
      goetheFocus: "Test",
      vocab: [
        {
          id: "v1",
          article: "der",
          word: "Tisch",
          plural: "Tische",
          partOfSpeech: "Nomen",
          english: "table",
          exampleDe: "Der Tisch ist groß.",
          exampleEn: "The table is big.",
        },
      ],
      translations: [
        {
          id: "tr1",
          tier: "easy",
          english: "The table.",
          acceptedAnswers: ["Der Tisch"],
          grammarHint: "der",
          keyGrammarPoint: "Article",
        },
      ],
      reading: {
        easy: [
          {
            id: "r1",
            tier: "easy",
            formatLabel: "Teil 1",
            title: "Kurztext",
            passage: "Der Tisch ist neu.",
            questions: [
              {
                id: "rq1",
                prompt: "Was ist neu?",
                options: ["Der Stuhl", "Der Tisch"],
                correctIndex: 1,
                evidenceQuote: "Der Tisch ist neu.",
                explanation: "Line 1.",
              },
            ],
          },
        ],
        intermediate: [],
        hard: [],
      },
      writing: {
        easy: [
          {
            id: "w1",
            tier: "easy",
            formatLabel: "E-Mail",
            scenarioEn: "Write note",
            promptDe: "Schreiben Sie kurz.",
            requiredPoints: [{ id: "p1", labelEn: "Table", keywordsDe: ["Tisch"] }],
            minWords: 5,
            maxWords: 20,
            targetConnectors: ["und"],
            modelAnswerDe: "Der Tisch ist gut und neu.",
          },
        ],
        intermediate: [],
        hard: [],
      },
    };

    const sanitized = sanitizeTopicForClient(sampleUnit);
    expect(sanitized.reading?.easy[0].questions[0].correctIndex).toBe(-1);
    expect(sanitized.reading?.easy[0].questions[0].explanation).toBe("");
    expect(sanitized.writing?.easy[0].modelAnswerDe).toBe("");

    const mcqOk = gradeModuleSubmission({
      topic: sampleUnit,
      moduleType: "reading",
      tier: "easy",
      submission: { kind: "mcq", answers: { rq1: 1 } },
    });
    expect(mcqOk).toEqual({ ok: true, score: 100, missedItems: [] });

    const vocabFail = gradeModuleSubmission({
      topic: sampleUnit,
      moduleType: "vocab",
      tier: "active",
      submission: {
        kind: "vocab",
        firstAttemptAnswers: { v1: { answer: "falsch" } },
        finalAnswers: { v1: { answer: "falsch" } },
      },
    });
    expect(vocabFail.ok).toBe(false);

    const trPartialMiss = gradeModuleSubmission({
      topic: sampleUnit,
      moduleType: "translation",
      tier: "easy",
      submission: {
        kind: "translation",
        itemIds: ["tr1"],
        firstAttemptAnswers: { tr1: "Das Tisch" },
        finalAnswers: { tr1: "Der Tisch" },
      },
    });
    expect(trPartialMiss.ok).toBe(true);
    if (trPartialMiss.ok) {
      expect(trPartialMiss.score).toBe(0);
      expect(trPartialMiss.missedItems).toHaveLength(1);
    }
  });

  it("computes word-level diff highlighting capitalization, umlaut near-misses, wrong, and missing words", () => {
    const nearDiff = computeGermanWordDiff("ich heisse anna", "Ich heiße Anna.");
    expect(nearDiff).toEqual([
      { kind: "near", userText: "ich", expectedText: "Ich", reason: "capitalization" },
      { kind: "near", userText: "heisse", expectedText: "heiße", reason: "umlaut" },
      { kind: "near", userText: "anna", expectedText: "Anna", reason: "capitalization" },
    ]);

    const mixedDiff = computeGermanWordDiff("Ich bin heute müde", "Ich bin sehr müde.");
    expect(mixedDiff).toEqual([
      { kind: "match", text: "Ich" },
      { kind: "match", text: "bin" },
      { kind: "wrong", text: "heute" },
      { kind: "missing", text: "sehr" },
      { kind: "match", text: "müde" },
    ]);
  });
});
