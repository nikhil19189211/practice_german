import { describe, expect, it } from "vitest";
import { TOPIC_MANIFEST } from "../../shared/curriculumManifest.ts";
import { evaluateSpeaking, evaluateWriting } from "../../shared/grading.ts";
import { PASS_THRESHOLD, TIER_ORDER, type TopicContent } from "../../shared/types.ts";
import { LEVEL_A1_TOPICS } from "../levels/a1.ts";
import { LEVEL_A2_TOPICS } from "../levels/a2.ts";
import { LEVEL_B1_TOPICS } from "../levels/b1.ts";
import { LEVEL_B2_TOPICS } from "../levels/b2.ts";
import { LEVEL_C1_TOPICS } from "../levels/c1.ts";
import { LEVEL_C2_TOPICS } from "../levels/c2.ts";

const ALL_TOPICS: TopicContent[] = [
  ...LEVEL_A1_TOPICS,
  ...LEVEL_A2_TOPICS,
  ...LEVEL_B1_TOPICS,
  ...LEVEL_B2_TOPICS,
  ...LEVEL_C1_TOPICS,
  ...LEVEL_C2_TOPICS,
];

describe("Complete A1–C2 Goethe Curriculum Integrity", () => {
  it("contains every single topic from the official manifest in exact order", () => {
    expect(ALL_TOPICS.length).toBe(TOPIC_MANIFEST.length);
    for (let i = 0; i < TOPIC_MANIFEST.length; i++) {
      expect(ALL_TOPICS[i].id).toBe(TOPIC_MANIFEST[i].id);
      expect(ALL_TOPICS[i].level).toBe(TOPIC_MANIFEST[i].level);
    }
  });

  it("ensures every topic has complete vocab, 3-tier translations, reading, listening, writing, and speaking", () => {
    for (const topic of ALL_TOPICS) {
      expect(topic.vocab.length, `${topic.id} vocab count`).toBeGreaterThanOrEqual(8);
      for (const v of topic.vocab) {
        expect(v.word.trim().length, `${topic.id} ${v.id} word`).toBeGreaterThan(0);
        expect(v.clozeDe, `${topic.id} ${v.id} clozeDe`).toContain("___");
        expect(v.clozeAnswer.trim().length, `${topic.id} ${v.id} clozeAnswer`).toBeGreaterThan(0);
      }

      for (const tier of TIER_ORDER) {
        const trans = topic.translations.filter((t) => t.tier === tier);
        expect(trans.length, `${topic.id} translations ${tier}`).toBeGreaterThanOrEqual(3);
        for (const tr of trans) {
          expect(tr.acceptedAnswers.length).toBeGreaterThanOrEqual(1);
        }

        const read = topic.reading[tier];
        expect(read.passage.trim().length, `${topic.id} reading ${tier}`).toBeGreaterThan(40);
        expect(read.questions.length, `${topic.id} reading q ${tier}`).toBeGreaterThanOrEqual(3);
        for (const q of read.questions) {
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(q.options.length);
        }

        const listen = topic.listening[tier];
        expect(listen.dialogue.length, `${topic.id} listening dialogue ${tier}`).toBeGreaterThanOrEqual(3);
        expect(listen.questions.length, `${topic.id} listening q ${tier}`).toBeGreaterThanOrEqual(3);

        const write = topic.writing[tier];
        const writeEval = evaluateWriting(write.modelAnswerDe, write);
        expect(
          writeEval.score,
          `${topic.id} writing ${tier} model score (${writeEval.feedback.join("; ")})`
        ).toBeGreaterThanOrEqual(PASS_THRESHOLD);

        const speak = topic.speaking[tier];
        const speakEval = evaluateSpeaking(speak.modelTranscriptDe, speak);
        expect(
          speakEval.score,
          `${topic.id} speaking ${tier} model score (${speakEval.feedback.join("; ")})`
        ).toBeGreaterThanOrEqual(PASS_THRESHOLD);
      }
    }
  });
});
