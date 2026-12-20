import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LEVEL_INFO, TOPIC_MANIFEST } from "../../shared/curriculumManifest.ts";
import { evaluateSpeaking, evaluateWriting } from "../../shared/grading.ts";
import { CEFR_LEVELS, PASS_THRESHOLD, TIER_ORDER, type TopicContent } from "../../shared/types.ts";

function loadUnitFromPublic(level: string, id: string): TopicContent {
  const filePath = path.resolve("public/curriculum", level.toLowerCase(), `${id}.json`);
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw) as TopicContent;
}

describe("Complete Goethe Curriculum JSON Integrity & Learned-Vocab Validator", () => {
  it("has a valid JSON file for every unit in TOPIC_MANIFEST", () => {
    for (const manifest of TOPIC_MANIFEST) {
      const unit = loadUnitFromPublic(manifest.level, manifest.id);
      expect(unit.id).toBe(manifest.id);
      expect(unit.level).toBe(manifest.level);
      expect(unit.kind).toBe(manifest.kind);
    }
  });

  it("ensures every unit and level matches exact JSON vocab counts (3,409 total) with unique A1–B1 vocab", () => {
    const seenA1ToB1Keys = new Set<string>();
    const learnedVocabSoFar = new Set<string>();
    let cumulativeTotal = 0;

    for (const lvl of CEFR_LEVELS) {
      const units = TOPIC_MANIFEST.filter((u) => u.level === lvl);
      let levelTotal = 0;

      for (const manifest of units) {
        const unit = loadUnitFromPublic(lvl, manifest.id);
        expect(unit.vocab.length, `${unit.id} vocab count`).toBe(manifest.vocabCount);
        levelTotal += unit.vocab.length;

        for (const v of unit.vocab) {
          expect(v.word.trim().length, `${unit.id} ${v.id}`).toBeGreaterThan(0);
          if (lvl === "A1" || lvl === "A2" || lvl === "B1") {
            const uniqueKey = `${v.article ?? ""}|${v.word.trim()}|${v.partOfSpeech}`;
            expect(seenA1ToB1Keys.has(uniqueKey), `Duplicate vocab ${uniqueKey} in ${unit.id}`).toBe(false);
            seenA1ToB1Keys.add(uniqueKey);
          }
          learnedVocabSoFar.add(v.id);
        }

        if (manifest.kind === "concept" && (lvl === "A1" || lvl === "A2" || lvl === "B1")) {
          expect(unit.translations.length, `${unit.id} sentence count`).toBe(200);
          for (const tier of TIER_ORDER) {
            const count = unit.translations.filter((t) => t.tier === tier).length;
            expect(count, `${unit.id} ${tier}`).toBeGreaterThanOrEqual(66);
          }
          // Verify every sentence's requiredVocabIds are already learned
          for (const tr of unit.translations) {
            for (const reqId of tr.requiredVocabIds ?? []) {
              expect(
                learnedVocabSoFar.has(reqId),
                `${unit.id} ${tr.id} references unlearned vocab ${reqId}`
              ).toBe(true);
            }
          }
        }
      }

      cumulativeTotal += levelTotal;
      expect(levelTotal, `${lvl} new vocab total`).toBe(LEVEL_INFO[lvl].targetNewVocab);
      expect(cumulativeTotal, `${lvl} cumulative vocab total`).toBe(
        LEVEL_INFO[lvl].targetCumulativeVocab
      );
    }

    expect(seenA1ToB1Keys.size).toBe(3201);
    expect(cumulativeTotal).toBe(3409);
  });

  it("ensures every topic and capstone has 3 reading, 3 listening, 3 writing, and 3 speaking tasks per difficulty tier", () => {
    for (const manifest of TOPIC_MANIFEST) {
      if (manifest.kind === "concept") continue;
      const unit = loadUnitFromPublic(manifest.level, manifest.id);

      for (const tier of TIER_ORDER) {
        const readTasks = unit.reading?.[tier] ?? [];
        expect(readTasks.length, `${unit.id} reading ${tier}`).toBe(3);
        for (const r of readTasks) {
          expect(r.passage.trim().length).toBeGreaterThan(25);
          expect(r.questions.length).toBeGreaterThanOrEqual(2);
        }

        const listenTasks = unit.listening?.[tier] ?? [];
        expect(listenTasks.length, `${unit.id} listening ${tier}`).toBe(3);
        for (const l of listenTasks) {
          expect(l.dialogue.length).toBeGreaterThanOrEqual(2);
          expect(l.questions.length).toBeGreaterThanOrEqual(2);
        }

        const writeTasks = unit.writing?.[tier] ?? [];
        expect(writeTasks.length, `${unit.id} writing ${tier}`).toBe(3);
        for (const w of writeTasks) {
          const evalRes = evaluateWriting(w.modelAnswerDe, w);
          expect(
            evalRes.score,
            `${unit.id} writing ${tier} ${w.id} model score (${evalRes.feedback.join("; ")})`
          ).toBeGreaterThanOrEqual(PASS_THRESHOLD);
        }

        const speakTasks = unit.speaking?.[tier] ?? [];
        expect(speakTasks.length, `${unit.id} speaking ${tier}`).toBe(3);
        for (const s of speakTasks) {
          const evalRes = evaluateSpeaking(s.modelTranscriptDe, s);
          expect(
            evalRes.score,
            `${unit.id} speaking ${tier} ${s.id} model score (${evalRes.feedback.join("; ")})`
          ).toBeGreaterThanOrEqual(PASS_THRESHOLD);
        }
      }
    }
  });
});
