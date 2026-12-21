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

  it("enforces strict prior-only vocab and concept ordering across all translation questions", () => {
    const unitIndex = new Map(TOPIC_MANIFEST.map((m, i) => [m.id, i]));
    const loadedUnits = TOPIC_MANIFEST.map((m) => loadUnitFromPublic(m.level, m.id));

    const earliestWordUnit = new Map<string, number>();
    loadedUnits.forEach((u, idx) => {
      for (const v of u.vocab) {
        const w = v.word.toLowerCase().trim();
        if (!earliestWordUnit.has(w)) earliestWordUnit.set(w, idx);
      }
    });

    const stemCandidates = (tok: string): string[] => {
      const out = [tok];
      if (tok.endsWith("e")) out.push(`${tok}n`, `${tok.slice(0, -1)}en`);
      if (tok.endsWith("st")) out.push(`${tok.slice(0, -2)}en`, `${tok.slice(0, -1)}n`);
      if (tok.endsWith("t")) out.push(`${tok.slice(0, -1)}en`, `${tok.slice(0, -1)}n`);
      if (tok.endsWith("n")) out.push(`${tok}en`, tok.slice(0, -1));
      if (tok.endsWith("en")) out.push(tok.slice(0, -2), tok.slice(0, -1));
      if (tok.endsWith("s")) out.push(tok.slice(0, -1));
      if (tok.endsWith("er")) out.push(tok.slice(0, -2));
      return out;
    };

    const irregularLemma: Record<string, string> = {
      bin: "sein", bist: "sein", ist: "sein", sind: "sein", seid: "sein", war: "sein",
      habe: "haben", hast: "haben", hat: "haben", hatte: "haben", hatten: "haben",
      wird: "werden", wirst: "werden", werde: "werden", wurde: "werden", würden: "werden",
      kann: "können", kannst: "können", konnte: "können", könnte: "können",
      muss: "müssen", musst: "müssen", musste: "müssen",
      will: "wollen", willst: "wollen", wollte: "wollen",
      darf: "dürfen", darfst: "dürfen", dürfte: "dürfen",
      soll: "sollen", sollst: "sollen", sollte: "sollen",
      möchte: "möchten", weiß: "wissen", spricht: "sprechen", isst: "essen",
      liest: "lesen", sieht: "sehen", fährt: "fahren", fährst: "fahren",
      schläft: "schlafen", läuft: "laufen", hilft: "helfen", gibt: "geben",
      nimmt: "nehmen", trifft: "treffen", trägt: "tragen", fliegen: "fliegen",
      mich: "ich", mir: "ich", dich: "du", dir: "du", ihn: "er", ihm: "er",
      uns: "wir", euch: "ihr", ihnen: "sie",
      den: "der", dem: "der", des: "der", eine: "ein", einen: "ein", einem: "ein", einer: "ein",
      keine: "kein", keinen: "kein", keinem: "kein", keiner: "kein",
      meine: "mein", meinen: "mein", meinem: "mein", meiner: "mein",
      am: "an", im: "in", zum: "zu", zur: "zu", beim: "bei", vom: "von", ins: "in", ans: "an",
    };

    const sepPrefixes = ["ab", "an", "auf", "aus", "ein", "mit", "nach", "vor", "zu", "fern", "zurück", "los"];
    const seenVocabIds = new Set<string>();
    const seenWords = new Set<string>();
    const seenSepStems = new Set<string>();
    const seenMultiPhrases = new Set<string>();

    const a1C7Idx = unitIndex.get("a1-c7")!;
    const a1C4Idx = unitIndex.get("a1-c4")!;
    const a2C3Idx = unitIndex.get("a2-c3")!;
    const b1C2Idx = unitIndex.get("b1-c2")!;
    const b1C3Idx = unitIndex.get("b1-c3")!;
    const b1C4Idx = unitIndex.get("b1-c4")!;
    const b1C7Idx = unitIndex.get("b1-c7")!;

    for (let ui = 0; ui < loadedUnits.length; ui++) {
      const unit = loadedUnits[ui];
      const ownSepPrefixes = new Set<string>();
      for (const v of unit.vocab) {
        seenVocabIds.add(v.id);
        const w = v.word.toLowerCase().trim();
        seenWords.add(w);
        if (w.includes(" ")) seenMultiPhrases.add(w);
        if (v.plural) seenWords.add(v.plural.toLowerCase().trim());
        for (const p of sepPrefixes) {
          if (w.startsWith(p) && w.length > p.length + 2) {
            ownSepPrefixes.add(p);
            seenSepStems.add(w.slice(p.length));
          }
        }
      }

      if (unit.kind === "concept" && (unit.level === "B2" || unit.level === "C1" || unit.level === "C2")) {
        expect(unit.translations.length, `${unit.id} B2-C2 concept count`).toBeGreaterThanOrEqual(9);
        for (const tier of TIER_ORDER) {
          expect(
            unit.translations.filter((t) => t.tier === tier).length,
            `${unit.id} ${tier} count`
          ).toBeGreaterThanOrEqual(3);
        }
        for (const tr of unit.translations) {
          expect(tr.acceptedAnswers[0]).not.toBe("Diese Regel ist sehr wichtig.");
          expect(tr.requiredVocabIds?.length ?? 0, `${unit.id}/${tr.id} requiredVocabIds`).toBeGreaterThan(0);
        }
      }

      for (const tr of unit.translations) {
        for (const vid of tr.requiredVocabIds ?? []) {
          expect(seenVocabIds.has(vid), `${unit.id}/${tr.id} future vocabId ${vid}`).toBe(true);
        }
        for (const cid of tr.requiredConcepts ?? []) {
          const ci = unitIndex.get(cid);
          expect(ci !== undefined && ci <= ui, `${unit.id}/${tr.id} future concept ${cid}`).toBe(true);
        }

        for (const ans of tr.acceptedAnswers) {
          const ansLower = ans.toLowerCase();
          const tokens = ansLower
            .replace(/[.,!?;:"()„“]/g, "")
            .split(/\s+/)
            .filter(Boolean);

          for (const tok of tokens) {
            const introIdx = earliestWordUnit.get(tok);
            if (introIdx === undefined || introIdx <= ui) continue;

            const lemma = irregularLemma[tok];
            const cands = [...stemCandidates(tok), ...(lemma ? [lemma] : [])];
            const learned = cands.some((c) => seenWords.has(c));
            const isSepPrefix = ownSepPrefixes.has(tok);
            const isSepStem = cands.some((c) => seenSepStems.has(c));
            const inLearnedPhrase = [...seenMultiPhrases].some(
              (phrase) => phrase.split(/\s+/).includes(tok) && ansLower.includes(phrase)
            );
            const isHomograph =
              (tok === "weiß" && seenWords.has("wissen")) ||
              (tok === "gewohnt" && seenWords.has("wohnen")) ||
              (tok === "ruhe" && seenWords.has("sich ausruhen")) ||
              (tok === "tragen" && seenWords.has("sich eintragen")) ||
              (tok === "verliebt" && seenWords.has("sich verlieben")) ||
              (tok === "ob" && ansLower.includes("als ob"));

            if (!learned && !isSepPrefix && !isSepStem && !inLearnedPhrase && !isHomograph) {
              expect(
                introIdx <= ui,
                `${unit.id}/${tr.id} uses "${tok}" before ${TOPIC_MANIFEST[introIdx].id}: "${ans}"`
              ).toBe(true);
            }
          }

          if (unit.kind === "concept") {
            expect(
              /(—wait|no 'fast'|no train yet|no 'Deutsch'|newspamits|\bruhig\b|\bam allowed tos|\bam supposed tos|\bam interesteds)/i.test(tr.english),
              `${unit.id}/${tr.id} leftover EN note/template: "${tr.english}"`
            ).toBe(false);
            expect(/\bWait:/i.test(tr.grammarHint), `${unit.id}/${tr.id} leftover hint note`).toBe(false);
            expect(/\([^)]*$/.test(tr.english), `${unit.id}/${tr.id} unclosed paren in EN`).toBe(false);
            expect(
              /\b(einen|keinen|diesen|den)\s+(Junge|Mensch|Herr|Name|Buchstabe|Kollege|Student|Nachbar)\b/.test(ans),
              `${unit.id}/${tr.id} weak N-declension missing -n: "${ans}"`
            ).toBe(false);

            if (ui < a1C7Idx) {
              expect(ans.endsWith("?"), `${unit.id}/${tr.id} premature question: "${ans}"`).toBe(false);
            }
            if (ui < a1C4Idx) {
              const isGreetingExcl = /^(Hallo|Guten|Danke[, !.]|Herzlichen|Herzlich|Entschuldigung|Tschüss|Willkommen|Auf|Ja, bitte)/i.test(ans);
              expect(
                ans.includes("!") && !isGreetingExcl,
                `${unit.id}/${tr.id} premature imperative: "${ans}"`
              ).toBe(false);
            }
            if (ui < a2C3Idx) {
              expect(/\bsich\b/i.test(ans), `${unit.id}/${tr.id} premature reflexive sich: "${ans}"`).toBe(false);
            }
            if (ui < b1C2Idx) {
              expect(
                /\b(wegen|trotz|während|statt)\b/i.test(ans),
                `${unit.id}/${tr.id} premature genitive prep: "${ans}"`
              ).toBe(false);
            }
            if (ui < b1C3Idx && unit.level === "B1") {
              expect(
                /,\s*(der|die|das|den|dem|denen|dessen|deren)\b/i.test(ans),
                `${unit.id}/${tr.id} premature relative clause: "${ans}"`
              ).toBe(false);
            }
            if (ui < b1C4Idx && unit.level === "A2") {
              expect(/\bzu\s+\w+en\b/i.test(ans), `${unit.id}/${tr.id} premature zu+Inf: "${ans}"`).toBe(false);
            }
            if (ui < b1C7Idx) {
              expect(
                /\b(darauf|worauf|damit|womit|daran|woran|darüber|worüber|dafür|wofür|dagegen|wogegen)\b/i.test(ans),
                `${unit.id}/${tr.id} premature da-/wo- compound: "${ans}"`
              ).toBe(false);
            }
          }
        }
      }
    }
  });
});
