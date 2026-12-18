import { describe, expect, it } from "vitest";
import { evaluateClozeWord, evaluateSpeaking, evaluateTranslation, evaluateWriting } from "../grading.ts";
import {
  buildProgressMap,
  computeLevelReadiness,
  getNextRecommendedStep,
  getUnlockBlockerMessage,
  isLevelUnlocked,
  isModuleUnlocked,
  isTierUnlocked,
  isTopicUnlocked,
} from "../progression.ts";
import { MODULE_ORDER, PASS_THRESHOLD, TIER_ORDER, type ProgressRecord, type SpeakingTask, type TranslationItem, type WritingTask } from "../types.ts";
import { getTopicsForLevel } from "../curriculumManifest.ts";

describe("Strict 85% Step-by-Step Progression Engine", () => {
  it("starts with only A1, a1-01, vocab, and easy unlocked", () => {
    const map = buildProgressMap([]);
    expect(isLevelUnlocked(map, "A1")).toBe(true);
    expect(isLevelUnlocked(map, "A2")).toBe(false);
    expect(isLevelUnlocked(map, "C2")).toBe(false);

    expect(isTopicUnlocked(map, "A1", "a1-01")).toBe(true);
    expect(isTopicUnlocked(map, "A1", "a1-02")).toBe(false);

    expect(isModuleUnlocked(map, "A1", "a1-01", "vocab")).toBe(true);
    expect(isModuleUnlocked(map, "A1", "a1-01", "translation")).toBe(false);
    expect(isModuleUnlocked(map, "A1", "a1-01", "reading")).toBe(false);

    expect(isTierUnlocked(map, "A1", "a1-01", "vocab", "easy")).toBe(true);
    expect(isTierUnlocked(map, "A1", "a1-01", "vocab", "intermediate")).toBe(false);
    expect(isTierUnlocked(map, "A1", "a1-01", "vocab", "hard")).toBe(false);
  });

  it("keeps intermediate locked when easy score is below 85%", () => {
    const records: ProgressRecord[] = [
      {
        level: "A1",
        topicId: "a1-01",
        moduleType: "vocab",
        tier: "easy",
        bestScore: 84,
        passed: false,
        attempts: 1,
        updatedAt: "2026-12-18T10:00:00Z",
      },
    ];
    const map = buildProgressMap(records);
    expect(isTierUnlocked(map, "A1", "a1-01", "vocab", "intermediate")).toBe(false);
    expect(getUnlockBlockerMessage(map, "A1", "a1-01", "vocab", "intermediate")).toContain(
      `${PASS_THRESHOLD}%`
    );
  });

  it("unlocks intermediate at 85% and unlocks translation only after all 3 vocab tiers pass", () => {
    const records: ProgressRecord[] = [
      {
        level: "A1",
        topicId: "a1-01",
        moduleType: "vocab",
        tier: "easy",
        bestScore: 85,
        passed: true,
        attempts: 1,
        updatedAt: "2026-12-18T10:00:00Z",
      },
      {
        level: "A1",
        topicId: "a1-01",
        moduleType: "vocab",
        tier: "intermediate",
        bestScore: 88,
        passed: true,
        attempts: 1,
        updatedAt: "2026-12-18T10:05:00Z",
      },
    ];
    const map1 = buildProgressMap(records);
    expect(isTierUnlocked(map1, "A1", "a1-01", "vocab", "hard")).toBe(true);
    expect(isModuleUnlocked(map1, "A1", "a1-01", "translation")).toBe(false);

    records.push({
      level: "A1",
      topicId: "a1-01",
      moduleType: "vocab",
      tier: "hard",
      bestScore: 90,
      passed: true,
      attempts: 1,
      updatedAt: "2026-12-18T10:10:00Z",
    });
    const map2 = buildProgressMap(records);
    expect(isModuleUnlocked(map2, "A1", "a1-01", "translation")).toBe(true);
    expect(getNextRecommendedStep(map2)).toMatchObject({
      level: "A1",
      topicId: "a1-01",
      moduleType: "translation",
      tier: "easy",
    });
  });

  it("unlocks A2 only after every A1 topic + A1 Capstone pass across all modules & tiers", () => {
    const a1Topics = getTopicsForLevel("A1");
    const records: ProgressRecord[] = [];
    for (const topic of a1Topics) {
      for (const mod of MODULE_ORDER) {
        for (const tier of TIER_ORDER) {
          if (topic.id === "a1-capstone" && mod === "speaking" && tier === "hard") {
            continue; // Leave final step incomplete
          }
          records.push({
            level: "A1",
            topicId: topic.id,
            moduleType: mod,
            tier,
            bestScore: 90,
            passed: true,
            attempts: 1,
            updatedAt: "2026-12-18T10:00:00Z",
          });
        }
      }
    }

    const almostMap = buildProgressMap(records);
    expect(isLevelUnlocked(almostMap, "A2")).toBe(false);

    records.push({
      level: "A1",
      topicId: "a1-capstone",
      moduleType: "speaking",
      tier: "hard",
      bestScore: 86,
      passed: true,
      attempts: 1,
      updatedAt: "2026-12-18T10:00:00Z",
    });
    const fullA1Map = buildProgressMap(records);
    expect(isLevelUnlocked(fullA1Map, "A2")).toBe(true);
    expect(isTopicUnlocked(fullA1Map, "A2", "a2-01")).toBe(true);
    expect(computeLevelReadiness(fullA1Map, "A1").overallPct).toBe(100);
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
});
