import type { DifficultyTier, TranslationItem } from "../shared/types.ts";
import { A1_CONCEPTS_VOCAB } from "./a1ConceptsVocab.ts";

interface SeedSentence {
  tier: DifficultyTier;
  english: string;
  acceptedAnswers: string[];
  grammarHint: string;
  keyGrammarPoint: string;
}

function buildVocabLookup(upToConceptNum: number): Map<string, string> {
  const map = new Map<string, string>();
  for (let i = 1; i <= upToConceptNum; i++) {
    const entries = A1_CONCEPTS_VOCAB[`a1-c${i}`] ?? [];
    for (const e of entries) {
      map.set(e.word.toLowerCase(), e.id);
    }
  }
  return map;
}

function finalizeConceptSentences(
  unitId: string,
  conceptNum: number,
  candidates: SeedSentence[]
): TranslationItem[] {
  const vocabMap = buildVocabLookup(conceptNum);
  const seenEn = new Set<string>();
  const byTier: Record<DifficultyTier, SeedSentence[]> = {
    easy: [],
    intermediate: [],
    hard: [],
  };

  for (const c of candidates) {
    const key = c.english.toLowerCase().trim();
    if (seenEn.has(key)) continue;
    seenEn.add(key);
    byTier[c.tier].push(c);
  }

  const targetCounts: Record<DifficultyTier, number> = {
    easy: 67,
    intermediate: 67,
    hard: 66,
  };

  const result: TranslationItem[] = [];
  let seq = 1;
  for (const tier of ["easy", "intermediate", "hard"] as const) {
    const slice = byTier[tier].slice(0, targetCounts[tier]);
    if (slice.length < targetCounts[tier]) {
      throw new Error(
        `${unitId} tier ${tier} only generated ${slice.length}/${targetCounts[tier]} unique sentences`
      );
    }
    for (const item of slice) {
      const tokens = item.acceptedAnswers[0]
        .toLowerCase()
        .replace(/[.,!?]/g, "")
        .split(/\s+/);
      const reqIds = Array.from(
        new Set(tokens.map((t) => vocabMap.get(t)).filter((x): x is string => Boolean(x)))
      );
      result.push({
        id: `${unitId}-t${String(seq++).padStart(3, "0")}`,
        tier: item.tier,
        english: item.english,
        acceptedAnswers: item.acceptedAnswers,
        grammarHint: item.grammarHint,
        keyGrammarPoint: item.keyGrammarPoint,
        requiredVocabIds: reqIds,
        requiredConcepts: Array.from({ length: conceptNum }, (_, idx) => `a1-c${idx + 1}`),
      });
    }
  }
  return result;
}

// ---------- CONCEPT 1: Personal Pronouns (Nom, Akk, Dat) ----------
function generateC1(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const nomSein: Array<[string, string, string]> = [
    ["I", "Ich", "bin"],
    ["You (singular informal)", "Du", "bist"],
    ["He", "Er", "ist"],
    ["She", "Sie", "ist"],
    ["We", "Wir", "sind"],
    ["You all", "Ihr", "seid"],
    ["You (formal)", "Sie", "sind"],
    ["They", "Sie", "sind"],
  ];
  const roles: Array<[string, string]> = [
    ["the male teacher", "der Lehrer"],
    ["the female teacher", "die Lehrerin"],
    ["the male friend", "der Freund"],
    ["the female friend", "die Freundin"],
  ];
  // Easy: Nominative pronouns + sein / haben (32 + 32 + questions)
  for (const [enSub, deSub, verb] of nomSein) {
    for (const [enRole, deRole] of roles) {
      out.push({
        tier: "easy",
        english: `${enSub} ${verb === "bin" ? "am" : verb === "bist" || verb === "sind" && (enSub.startsWith("You") || enSub === "We" || enSub === "They") ? "are" : "is"} ${enRole}.`,
        acceptedAnswers: [`${deSub} ${verb} ${deRole}.`],
        grammarHint: `Use nominative pronoun "${deSub}" with "sein" (${verb}).`,
        keyGrammarPoint: "Nominative Pronouns + sein",
      });
    }
  }
  const habSub: Array<[string, string, string, string]> = [
    ["I", "have", "Ich", "habe"],
    ["You (informal)", "have", "Du", "hast"],
    ["He", "has", "Er", "hat"],
    ["She", "has", "Sie", "hat"],
    ["We", "have", "Wir", "haben"],
    ["You all", "have", "Ihr", "habt"],
    ["You (formal)", "have", "Sie", "haben"],
    ["They", "have", "Sie", "haben"],
  ];
  const akkRoles: Array<[string, string]> = [
    ["the male friend", "den Freund"],
    ["the female friend", "die Freundin"],
    ["the male teacher", "den Lehrer"],
    ["the female teacher", "die Lehrerin"],
  ];
  for (const [enSub, enVerb, deSub, deVerb] of habSub) {
    for (const [enObj, deObj] of akkRoles) {
      out.push({
        tier: "easy",
        english: `${enSub} ${enVerb} ${enObj}.`,
        acceptedAnswers: [`${deSub} ${deVerb} ${deObj}.`],
        grammarHint: `"haben" takes the accusative (masculine der -> den).`,
        keyGrammarPoint: "Nominative + haben",
      });
    }
  }
  for (const [enSub, deSub, verb] of nomSein) {
    out.push({
      tier: "easy",
      english: `${enSub === "I" ? "Am I" : enSub === "He" ? "Is he" : enSub === "She" ? "Is she" : "Are " + enSub.toLowerCase()} the male teacher?`,
      acceptedAnswers: [`${verb[0].toUpperCase() + verb.slice(1)} ${deSub === "Sie" ? "Sie" : deSub.toLowerCase()} der Lehrer?`],
      grammarHint: `Invert verb and subject for yes/no questions.`,
      keyGrammarPoint: "Pronoun Questions",
    });
  }

  // Intermediate: Accusative & Dative pronouns with sehen / fragen / helfen / danken
  const subjPool: Array<[string, string, number]> = [
    ["I", "Ich", 0],
    ["You (informal)", "Du", 1],
    ["He", "Er", 2],
    ["She", "Sie", 2],
    ["We", "Wir", 3],
    ["You all", "Ihr", 4],
    ["You (formal)", "Sie", 3],
    ["They", "Sie", 3],
  ];
  const akkPron: Array<[string, string]> = [
    ["me", "mich"],
    ["you (informal)", "dich"],
    ["him", "ihn"],
    ["her", "sie"],
    ["us", "uns"],
    ["you all", "euch"],
    ["them", "sie"],
    ["you (formal)", "Sie"],
  ];
  const datPron: Array<[string, string]> = [
    ["me", "mir"],
    ["you (informal)", "dir"],
    ["him", "ihm"],
    ["her", "ihr"],
    ["us", "uns"],
    ["you all", "euch"],
    ["them", "ihnen"],
    ["you (formal)", "Ihnen"],
  ];
  const sehenForms = ["sehe", "siehst", "sieht", "sehen", "seht"];
  const fragenForms = ["frage", "fragst", "fragt", "fragen", "fragt"];
  const helfenForms = ["helfe", "hilfst", "hilft", "helfen", "helft"];
  const dankenForms = ["danke", "dankst", "dankt", "danken", "dankt"];

  for (const [enS, deS, fIdx] of subjPool) {
    for (const [enO, deO] of akkPron) {
      if (enS.toLowerCase().startsWith(enO.split(" ")[0])) continue;
      out.push({
        tier: "intermediate",
        english: `${enS} ${fIdx === 2 ? "sees" : "see"} ${enO}.`,
        acceptedAnswers: [`${deS} ${sehenForms[fIdx]} ${deO}.`],
        grammarHint: `"sehen" takes the accusative pronoun (${deO}).`,
        keyGrammarPoint: "Accusative Pronouns (sehen)",
      });
    }
  }
  for (const [enS, deS, fIdx] of subjPool) {
    for (const [enO, deO] of datPron) {
      if (enS.toLowerCase().startsWith(enO.split(" ")[0])) continue;
      out.push({
        tier: "intermediate",
        english: `${enS} ${fIdx === 2 ? "helps" : "help"} ${enO}.`,
        acceptedAnswers: [`${deS} ${helfenForms[fIdx]} ${deO}.`],
        grammarHint: `"helfen" always takes the dative pronoun (${deO}).`,
        keyGrammarPoint: "Dative Pronouns (helfen)",
      });
    }
  }

  // Hard: Questions & third-person nouns + Accusative/Dative pronouns
  const nounSubj: Array<[string, string]> = [
    ["The male teacher", "Der Lehrer"],
    ["The female teacher", "Die Lehrerin"],
    ["The male friend", "Der Freund"],
    ["The female friend", "Die Freundin"],
  ];
  for (const [enN, deN] of nounSubj) {
    for (const [enO, deO] of akkPron) {
      out.push({
        tier: "hard",
        english: `${enN} asks ${enO}.`,
        acceptedAnswers: [`${deN} fragt ${deO}.`],
        grammarHint: `"fragen" takes accusative (${deO}).`,
        keyGrammarPoint: "Noun Subject + Accusative Pronoun",
      });
    }
    for (const [enO, deO] of datPron) {
      out.push({
        tier: "hard",
        english: `${enN} thanks ${enO}.`,
        acceptedAnswers: [`${deN} dankt ${deO}.`],
        grammarHint: `"danken" takes dative (${deO}).`,
        keyGrammarPoint: "Noun Subject + Dative Pronoun",
      });
    }
  }
  for (const [enS, deS, fIdx] of subjPool) {
    for (const [enO, deO] of akkPron.slice(0, 4)) {
      if (enS.toLowerCase().startsWith(enO.split(" ")[0])) continue;
      const deVerb = fragenForms[fIdx];
      out.push({
        tier: "hard",
        english: `${fIdx === 2 ? "Does " + enS.toLowerCase() : "Do " + enS.toLowerCase()} ask ${enO}?`,
        acceptedAnswers: [`${deVerb[0].toUpperCase() + deVerb.slice(1)} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} ${deO}?`],
        grammarHint: `Verb first in yes/no questions + accusative "${deO}".`,
        keyGrammarPoint: "Questions with Accusative Pronouns",
      });
    }
    for (const [enO, deO] of datPron.slice(0, 4)) {
      if (enS.toLowerCase().startsWith(enO.split(" ")[0])) continue;
      const deVerb = dankenForms[fIdx];
      out.push({
        tier: "hard",
        english: `${fIdx === 2 ? "Does " + enS.toLowerCase() : "Do " + enS.toLowerCase()} thank ${enO}?`,
        acceptedAnswers: [`${deVerb[0].toUpperCase() + deVerb.slice(1)} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} ${deO}?`],
        grammarHint: `"danken" requires dative pronoun "${deO}".`,
        keyGrammarPoint: "Questions with Dative Pronouns",
      });
    }
  }
  return finalizeConceptSentences("a1-c1", 1, out);
}

// ---------- CONCEPT 2: Auxiliary & Core Verbs ----------
function generateC2(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const subj: Array<[string, string, number]> = [
    ["I", "Ich", 0],
    ["You (informal)", "Du", 1],
    ["He", "Er", 2],
    ["She", "Sie", 2],
    ["We", "Wir", 3],
    ["You all", "Ihr", 4],
    ["You (formal)", "Sie", 3],
    ["They", "Sie", 3],
  ];

  // Easy: regular verbs in Präsens
  const regVerbs: Array<[string, string, string[], string]> = [
    ["learn", "learns", ["lerne", "lernst", "lernt", "lernen", "lernt"], "Regular Präsens conjugation of 'lernen'."],
    ["live", "lives", ["wohne", "wohnst", "wohnt", "wohnen", "wohnt"], "Regular Präsens conjugation of 'wohnen'."],
    ["work", "works", ["arbeite", "arbeitest", "arbeitet", "arbeiten", "arbeitet"], "Stems ending in -t add -e- before -st/-t."],
    ["study / do", "does", ["mache", "machst", "macht", "machen", "macht"], "Regular conjugation of 'machen'."],
    ["go", "goes", ["gehe", "gehst", "geht", "gehen", "geht"], "Regular conjugation of 'gehen'."],
    ["come", "comes", ["komme", "kommst", "kommt", "kommen", "kommt"], "Regular conjugation of 'kommen'."],
    ["write", "writes", ["schreibe", "schreibst", "schreibt", "schreiben", "schreibt"], "Regular conjugation of 'schreiben'."],
    ["understand", "understands", ["verstehe", "verstehst", "versteht", "verstehen", "versteht"], "Regular conjugation of 'verstehen'."],
    ["stay", "stays", ["bleibe", "bleibst", "bleibt", "bleiben", "bleibt"], "Regular conjugation of 'bleiben'."],
  ];
  for (const [enS, deS, fIdx] of subj) {
    for (const [vEn, vEn3, forms, hint] of regVerbs) {
      const verbEn = fIdx === 2 ? vEn3 : vEn;
      out.push({
        tier: "easy",
        english: `${enS} ${verbEn}.`,
        acceptedAnswers: [`${deS} ${forms[fIdx]}.`],
        grammarHint: hint,
        keyGrammarPoint: "Regular Präsens Verbs",
      });
    }
  }

  // Intermediate: stem-changing verbs (sprechen, essen, fahren, lesen, schlafen, geben, nehmen)
  const stemVerbs: Array<[string, string, string[], string, string]> = [
    ["speak", "speaks", ["spreche", "sprichst", "spricht", "sprechen", "sprecht"], "e -> i stem change in du/er/sie.", ""],
    ["eat", "eats", ["esse", "isst", "isst", "essen", "esst"], "e -> i stem change in du/er/sie.", ""],
    ["drive", "drives", ["fahre", "fährst", "fährt", "fahren", "fahrt"], "a -> ä stem change in du/er/sie.", ""],
    ["read", "reads", ["lese", "liest", "liest", "lesen", "lest"], "e -> ie stem change in du/er/sie.", ""],
    ["sleep", "sleeps", ["schlafe", "schläfst", "schläft", "schlafen", "schlaft"], "a -> ä stem change in du/er/sie.", ""],
    ["know (a fact)", "knows", ["weiß", "weißt", "weiß", "wissen", "wisst"], "Irregular singular stem 'weiß'.", ""],
    ["drink", "drinks", ["trinke", "trinkst", "trinkt", "trinken", "trinkt"], "Regular conjugation of 'trinken'.", ""],
    ["buy", "buys", ["kaufe", "kaufst", "kauft", "kaufen", "kauft"], "Regular conjugation of 'kaufen'.", ""],
    ["find", "finds", ["finde", "findest", "findet", "finden", "findet"], "Stem in -d adds -e- before -st/-t.", ""],
  ];
  for (const [enS, deS, fIdx] of subj) {
    for (const [vEn, vEn3, forms, hint] of stemVerbs) {
      const verbEn = fIdx === 2 ? vEn3 : vEn;
      out.push({
        tier: "intermediate",
        english: `${enS} ${verbEn}.`,
        acceptedAnswers: [`${deS} ${forms[fIdx]}.`],
        grammarHint: hint,
        keyGrammarPoint: "Stem-Changing Verbs (Präsens)",
      });
    }
  }

  // Hard: transitive verbs with accusative & dative objects + stem-changing questions
  const objTrans: Array<[string, string, string[], [string, string][]]> = [
    [
      "visit",
      "visits",
      ["besuche", "besuchst", "besucht", "besuchen", "besucht"],
      [
        ["the male friend", "den Freund"],
        ["the female friend", "die Freundin"],
        ["the male teacher", "den Lehrer"],
        ["me", "mich"],
        ["us", "uns"],
      ],
    ],
    [
      "look for",
      "looks for",
      ["suche", "suchst", "sucht", "suchen", "sucht"],
      [
        ["the male friend", "den Freund"],
        ["the female teacher", "die Lehrerin"],
        ["him", "ihn"],
        ["you (informal)", "dich"],
      ],
    ],
    [
      "know",
      "knows",
      ["kenne", "kennst", "kennt", "kennen", "kennt"],
      [
        ["the male teacher", "den Lehrer"],
        ["the female friend", "die Freundin"],
        ["him", "ihn"],
        ["you (formal)", "Sie"],
      ],
    ],
    [
      "believe",
      "believes",
      ["glaube", "glaubst", "glaubt", "glauben", "glaubt"],
      [
        ["me", "mir"],
        ["you (informal)", "dir"],
        ["him", "ihm"],
        ["us", "uns"],
        ["you (formal)", "Ihnen"],
      ],
    ],
    [
      "answer",
      "answers",
      ["antworte", "antwortest", "antwortet", "antworten", "antwortet"],
      [
        ["me", "mir"],
        ["you (informal)", "dir"],
        ["him", "ihm"],
        ["them", "ihnen"],
      ],
    ],
  ];
  for (const [enS, deS, fIdx] of subj) {
    for (const [vEn, vEn3, forms, objs] of objTrans) {
      const verbEn = fIdx === 2 ? vEn3 : vEn;
      for (const [oEn, oDe] of objs) {
        if (enS.toLowerCase().startsWith(oEn.split(" ")[0])) continue;
        out.push({
          tier: "hard",
          english: `${enS} ${verbEn} ${oEn}.`,
          acceptedAnswers: [`${deS} ${forms[fIdx]} ${oDe}.`],
          grammarHint: `Combine conjugated verb "${forms[fIdx]}" with the right case object "${oDe}".`,
          keyGrammarPoint: "Verb Conjugation + Case Objects",
        });
      }
    }
  }
  return finalizeConceptSentences("a1-c2", 2, out);
}

// ---------- CONCEPT 3: Modal Verbs ----------
function generateC3(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const subj: Array<[string, string, number]> = [
    ["I", "Ich", 0],
    ["You (informal)", "Du", 1],
    ["He", "Er", 2],
    ["She", "Sie", 2],
    ["We", "Wir", 3],
    ["You all", "Ihr", 4],
    ["You (formal)", "Sie", 3],
  ];
  const modals: Array<[string, string, string[], DifficultyTier]> = [
    ["can", "can", ["kann", "kannst", "kann", "können", "könnt"], "easy"],
    ["must", "must", ["muss", "musst", "muss", "müssen", "müsst"], "easy"],
    ["want to", "wants to", ["will", "willst", "will", "wollen", "wollt"], "easy"],
    ["may", "may", ["darf", "darfst", "darf", "dürfen", "dürft"], "intermediate"],
    ["should", "should", ["soll", "sollst", "soll", "sollen", "sollt"], "intermediate"],
    ["would like to", "would like to", ["möchte", "möchtest", "möchte", "möchten", "möchtet"], "intermediate"],
  ];
  const infs: Array<[string, string]> = [
    ["swim", "schwimmen"],
    ["cook", "kochen"],
    ["play", "spielen"],
    ["sing", "singen"],
    ["dance", "tanzen"],
    ["travel", "reisen"],
    ["pay", "bezahlen"],
    ["wait", "warten"],
    ["learn", "lernen"],
    ["sleep", "schlafen"],
    ["stay", "bleiben"],
  ];
  const advs: Array<[string, string]> = [
    ["today", "heute"],
    ["tomorrow", "morgen"],
    ["now", "jetzt"],
    ["often", "oft"],
    ["always", "immer"],
    ["gladly", "gern"],
  ];

  for (const [mEn, mEn3, mForms, tier] of modals) {
    for (const [enS, deS, fIdx] of subj) {
      for (const [iEn, iDe] of infs) {
        const modEn = fIdx === 2 ? mEn3 : mEn;
        out.push({
          tier,
          english: `${enS} ${modEn} ${iEn}.`,
          acceptedAnswers: [`${deS} ${mForms[fIdx]} ${iDe}.`],
          grammarHint: `Conjugated modal "${mForms[fIdx]}" in position 2 + infinitive "${iDe}" at the end.`,
          keyGrammarPoint: "Modal Verb Sentence Bracket",
        });
      }
    }
  }

  // Hard: Modal + adverb + infinitive / pronoun objects
  const objInf: Array<[string, string]> = [
    ["help me", "mir helfen"],
    ["help you (informal)", "dir helfen"],
    ["help us", "uns helfen"],
    ["visit him", "ihn besuchen"],
    ["visit them", "sie besuchen"],
    ["ask you (formal)", "Sie fragen"],
    ["thank you (informal)", "dir danken"],
  ];
  for (const [mEn, mEn3, mForms] of modals) {
    for (const [enS, deS, fIdx] of subj) {
      for (const [oiEn, oiDe] of objInf) {
        if (enS.toLowerCase().startsWith(oiEn.split(" ")[1] ?? "")) continue;
        const [aEn, aDe] = advs[(fIdx + oiEn.length) % advs.length];
        const modEn = fIdx === 2 ? mEn3 : mEn;
        out.push({
          tier: "hard",
          english: `${enS} ${modEn} ${oiEn} ${aEn}.`,
          acceptedAnswers: [
            `${deS} ${mForms[fIdx]} ${oiDe.split(" ")[0]} ${aDe} ${oiDe.split(" ")[1]}.`,
            `${deS} ${mForms[fIdx]} ${aDe} ${oiDe}.`,
          ],
          grammarHint: `Place "${mForms[fIdx]}" in position 2 and keep "${oiDe.split(" ")[1]}" at the end.`,
          keyGrammarPoint: "Modal Bracket with Pronouns & Adverbs",
        });
      }
    }
  }
  return finalizeConceptSentences("a1-c3", 3, out);
}

// ---------- CONCEPT 4: Separable Verbs & Imperative ----------
function generateC4(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const subj: Array<[string, string, number]> = [
    ["I", "Ich", 0],
    ["You (informal)", "Du", 1],
    ["He", "Er", 2],
    ["She", "Sie", 2],
    ["We", "Wir", 3],
    ["You all", "Ihr", 4],
    ["You (formal)", "Sie", 3],
  ];
  const sepVerbs: Array<[string, string, string, string, string[]]> = [
    ["get up", "gets up", "aufstehen", "auf", ["stehe", "stehst", "steht", "stehen", "steht"]],
    ["begin", "begins", "anfangen", "an", ["fange", "fängst", "fängt", "fangen", "fangt"]],
    ["stop", "stops", "aufhören", "auf", ["höre", "hörst", "hört", "hören", "hört"]],
    ["shop", "shops", "einkaufen", "ein", ["kaufe", "kaufst", "kauft", "kaufen", "kauft"]],
    ["watch TV", "watches TV", "fernsehen", "fern", ["sehe", "siehst", "sieht", "sehen", "seht"]],
    ["come along", "comes along", "mitkommen", "mit", ["komme", "kommst", "kommt", "kommen", "kommt"]],
    ["come back", "comes back", "zurückkommen", "zurück", ["komme", "kommst", "kommt", "kommen", "kommt"]],
    ["depart", "departs", "abfahren", "ab", ["fahre", "fährst", "fährt", "fahren", "fahrt"]],
    ["arrive", "arrives", "ankommen", "an", ["komme", "kommst", "kommt", "kommen", "kommt"]],
    ["transfer", "transfers", "umsteigen", "um", ["steige", "steigst", "steigt", "steigen", "steigt"]],
    ["board", "boards", "einsteigen", "ein", ["steige", "steigst", "steigt", "steigen", "steigt"]],
    ["get off", "gets off", "aussteigen", "aus", ["steige", "steigst", "steigt", "steigen", "steigt"]],
    ["fall asleep", "falls asleep", "einschlafen", "ein", ["schlafe", "schläfst", "schläft", "schlafen", "schlaft"]],
    ["wake up", "wakes up", "aufwachen", "auf", ["wache", "wachst", "wacht", "wachen", "wacht"]],
  ];
  const advs: Array<[string, string]> = [
    ["today", "heute"],
    ["tomorrow", "morgen"],
    ["now", "jetzt"],
    ["late", "spät"],
  ];

  // Easy: Present tense split with adverb
  for (const [enS, deS, fIdx] of subj) {
    for (const [vEn, vEn3, _inf, prefix, stems] of sepVerbs.slice(0, 10)) {
      const [aEn, aDe] = advs[(fIdx + prefix.length) % advs.length];
      out.push({
        tier: "easy",
        english: `${enS} ${fIdx === 2 ? vEn3 : vEn} ${aEn}.`,
        acceptedAnswers: [`${deS} ${stems[fIdx]} ${aDe} ${prefix}.`],
        grammarHint: `Split the separable prefix "${prefix}" to the end of the clause.`,
        keyGrammarPoint: "Separable Verbs (Präsens)",
      });
    }
  }

  // Intermediate: Separable verbs with modal verbs (stays together at end!) + pronoun objects
  const modals: Array<[string, string, string[]]> = [
    ["must", "must", ["muss", "musst", "muss", "müssen", "müsst"]],
    ["can", "can", ["kann", "kannst", "kann", "können", "könnt"]],
    ["want to", "wants to", ["will", "willst", "will", "wollen", "wollt"]],
  ];
  for (const [mEn, mEn3, mForms] of modals) {
    for (const [enS, deS, fIdx] of subj) {
      for (const [vEn, _vEn3, inf] of sepVerbs.slice(0, 6)) {
        out.push({
          tier: "intermediate",
          english: `${enS} ${fIdx === 2 ? mEn3 : mEn} ${vEn} today.`,
          acceptedAnswers: [`${deS} ${mForms[fIdx]} heute ${inf}.`],
          grammarHint: `With a modal verb, the separable verb "${inf}" stays unsplit at the end.`,
          keyGrammarPoint: "Separable Verbs + Modal Verbs",
        });
      }
    }
  }

  // Hard: Imperatives (du, ihr, Sie) + pronoun objects
  const impList: Array<[string, string, string, string, string]> = [
    ["Get up", "Steh", "Steht", "Stehen Sie", "auf"],
    ["Begin", "Fang", "Fangt", "Fangen Sie", "an"],
    ["Stop", "Hör", "Hört", "Hören Sie", "auf"],
    ["Shop", "Kauf", "Kauft", "Kaufen Sie", "ein"],
    ["Come along", "Komm", "Kommt", "Kommen Sie", "mit"],
    ["Come back", "Komm", "Kommt", "Kommen Sie", "zurück"],
    ["Board", "Steig", "Steigt", "Steigen Sie", "ein"],
    ["Get off", "Steig", "Steigt", "Steigen Sie", "aus"],
    ["Tidy up", "Räum", "Räumt", "Räumen Sie", "auf"],
    ["Listen", "Hör", "Hört", "Hören Sie", "zu"],
    ["Think", "Denk", "Denkt", "Denken Sie", "nach"],
    ["Keep going", "Geh", "Geht", "Gehen Sie", "weiter"],
    ["Wake up", "Wach", "Wacht", "Wachen Sie", "auf"],
    ["Open", "Mach", "Macht", "Machen Sie", "auf"],
    ["Close", "Mach", "Macht", "Machen Sie", "zu"],
  ];
  for (const [enCmd, duForm, ihrForm, sieForm, prefix] of impList) {
    out.push(
      {
        tier: "hard",
        english: `${enCmd} please! (informal singular)`,
        acceptedAnswers: [`${duForm} bitte ${prefix}!`],
        grammarHint: `du-imperative drops -st and places "${prefix}" at the end.`,
        keyGrammarPoint: "Imperative (du)",
      },
      {
        tier: "hard",
        english: `${enCmd} please! (informal plural)`,
        acceptedAnswers: [`${ihrForm} bitte ${prefix}!`],
        grammarHint: `ihr-imperative uses the ihr verb form + "${prefix}" at the end.`,
        keyGrammarPoint: "Imperative (ihr)",
      },
      {
        tier: "hard",
        english: `${enCmd} please! (formal)`,
        acceptedAnswers: [`${sieForm} bitte ${prefix}!`],
        grammarHint: `Sie-imperative puts "${sieForm}" first and "${prefix}" at the end.`,
        keyGrammarPoint: "Imperative (Sie)",
      },
      {
        tier: "hard",
        english: `${enCmd} now! (informal singular)`,
        acceptedAnswers: [`${duForm} jetzt ${prefix}!`],
        grammarHint: `du-imperative + adverb + prefix "${prefix}".`,
        keyGrammarPoint: "Imperative (du) + Adverb",
      },
      {
        tier: "hard",
        english: `${enCmd} now! (formal)`,
        acceptedAnswers: [`${sieForm} jetzt ${prefix}!`],
        grammarHint: `Formal imperative + adverb + prefix "${prefix}".`,
        keyGrammarPoint: "Imperative (Sie) + Adverb",
      }
    );
  }
  return finalizeConceptSentences("a1-c4", 4, out);
}

// ---------- CONCEPT 5: Nouns, Articles & Negation ----------
function generateC5(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const nouns: Array<[string, string, string, string, string]> = [
    ["table", "der", "Tisch", "ein", "einen"],
    ["chair", "der", "Stuhl", "ein", "einen"],
    ["key", "der", "Schlüssel", "ein", "einen"],
    ["computer", "der", "Computer", "ein", "einen"],
    ["pen", "der", "Stift", "ein", "einen"],
    ["lamp", "die", "Lampe", "eine", "eine"],
    ["door", "die", "Tür", "eine", "eine"],
    ["bag", "die", "Tasche", "eine", "eine"],
    ["city", "die", "Stadt", "eine", "eine"],
    ["apartment", "die", "Wohnung", "eine", "eine"],
    ["clock", "die", "Uhr", "eine", "eine"],
    ["book", "das", "Buch", "ein", "ein"],
    ["window", "das", "Fenster", "ein", "ein"],
    ["mobile phone", "das", "Handy", "ein", "ein"],
    ["car", "das", "Auto", "ein", "ein"],
    ["bicycle", "das", "Fahrrad", "ein", "ein"],
    ["country", "das", "Land", "ein", "ein"],
    ["house", "das", "Haus", "ein", "ein"],
    ["room", "das", "Zimmer", "ein", "ein"],
  ];

  // Easy: Definite & indefinite articles with sein / haben
  for (const [enN, art, deN, indefNom, indefAkk] of nouns) {
    const defAkk = art === "der" ? "den" : art;
    out.push(
      {
        tier: "easy",
        english: `The ${enN} is here.`,
        acceptedAnswers: [`${art[0].toUpperCase() + art.slice(1)} ${deN} ist hier.`],
        grammarHint: `Nominative definite article for "${deN}" is "${art}".`,
        keyGrammarPoint: "Definite Articles (der/die/das)",
      },
      {
        tier: "easy",
        english: `I have a ${enN}.`,
        acceptedAnswers: [`Ich habe ${indefAkk} ${deN}.`],
        grammarHint: `Accusative indefinite article for "${deN}" (${art}) is "${indefAkk}".`,
        keyGrammarPoint: "Indefinite Articles (ein/eine/einen)",
      },
      {
        tier: "easy",
        english: `We see the ${enN}.`,
        acceptedAnswers: [`Wir sehen ${defAkk} ${deN}.`],
        grammarHint: `Accusative definite article for "${deN}" is "${defAkk}".`,
        keyGrammarPoint: "Accusative Definite Articles",
      },
      {
        tier: "easy",
        english: `That is a ${enN}.`,
        acceptedAnswers: [`Das ist ${indefNom} ${deN}.`],
        grammarHint: `"sein" takes nominative "${indefNom}".`,
        keyGrammarPoint: "Nominative Indefinite Articles",
      }
    );
  }

  // Intermediate: Possessives (mein/dein/sein/ihr) & kein-negation
  const poss: Array<[string, string, string]> = [
    ["my", "mein", "meine"],
    ["your", "dein", "deine"],
    ["his", "sein", "seine"],
    ["her", "ihr", "ihre"],
  ];
  for (const [enN, art, deN] of nouns) {
    const keinAkk = art === "der" ? "keinen" : art === "die" ? "keine" : "kein";
    out.push({
      tier: "intermediate",
      english: `I have no ${enN}.`,
      acceptedAnswers: [`Ich habe ${keinAkk} ${deN}.`],
      grammarHint: `Negate nouns with "kein" (${keinAkk} in accusative for "${art} ${deN}").`,
      keyGrammarPoint: "Negation with kein",
    });
    for (const [pEn, pMascNeut, pFem] of poss) {
      const formNom = art === "die" ? pFem : pMascNeut;
      const formAkk = art === "der" ? `${pMascNeut}en` : art === "die" ? pFem : pMascNeut;
      out.push({
        tier: "intermediate",
        english: `He sees ${pEn} ${enN}.`,
        acceptedAnswers: [`Er sieht ${formAkk} ${deN}.`],
        grammarHint: `Possessive "${formNom}" becomes "${formAkk}" in the accusative.`,
        keyGrammarPoint: "Possessive Articles (Accusative)",
      });
    }
  }

  // Hard: nicht vs kein + separable verbs + modal verbs
  for (const [enN, art, deN] of nouns) {
    const defAkk = art === "der" ? "den" : art;
    const keinAkk = art === "der" ? "keinen" : art === "die" ? "keine" : "kein";
    out.push(
      {
        tier: "hard",
        english: `We are not buying the ${enN}.`,
        acceptedAnswers: [`Wir kaufen ${defAkk} ${deN} nicht.`],
        grammarHint: `With a definite article ("${defAkk}"), negate the verb with "nicht" at the end.`,
        keyGrammarPoint: "nicht vs. kein (Definite Noun)",
      },
      {
        tier: "hard",
        english: `We cannot buy a ${enN} today.`,
        acceptedAnswers: [`Wir können heute ${keinAkk} ${deN} kaufen.`],
        grammarHint: `Negate an indefinite noun with "${keinAkk}" before the infinitive.`,
        keyGrammarPoint: "Modal + kein Negation",
      },
      {
        tier: "hard",
        english: `She does not find my ${enN}.`,
        acceptedAnswers: [`Sie findet ${art === "der" ? "meinen" : art === "die" ? "meine" : "mein"} ${deN} nicht.`],
        grammarHint: `Negate possessive noun phrases with "nicht" at the end.`,
        keyGrammarPoint: "Possessive + nicht Negation",
      },
      {
        tier: "hard",
        english: `They are not looking for the ${enN} today.`,
        acceptedAnswers: [`Sie suchen ${defAkk} ${deN} heute nicht.`],
        grammarHint: `Place "nicht" at the end to negate the sentence.`,
        keyGrammarPoint: "Satznegation with nicht",
      }
    );
  }
  return finalizeConceptSentences("a1-c5", 5, out);
}

// ---------- CONCEPT 6: Cases & Basic Prepositions ----------
function generateC6(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const datPlaces: Array<[string, string, string]> = [
    ["the train station", "dem Bahnhof", "am Bahnhof"],
    ["the supermarket", "dem Supermarkt", "im Supermarkt"],
    ["the school", "der Schule", "in der Schule"],
    ["the office", "dem Büro", "im Büro"],
    ["the park", "dem Park", "im Park"],
    ["the cinema", "dem Kino", "ins Kino"],
    ["the bank", "der Bank", "in der Bank"],
    ["the post office", "der Post", "auf der Post"],
    ["the house", "dem Haus", "im Haus"],
    ["the city", "der Stadt", "in der Stadt"],
  ];

  // Easy: mit / zu / bei / von / aus + Dative, für / ohne + Accusative
  const mitVeh: Array<[string, string]> = [
    ["by car", "mit dem Auto"],
    ["by bicycle", "mit dem Fahrrad"],
    ["with my friend", "mit meinem Freund"],
    ["with the teacher", "mit dem Lehrer"],
    ["with her", "mit ihr"],
    ["with him", "mit ihm"],
    ["with us", "mit uns"],
  ];
  const subjs: Array<[string, string, number]> = [
    ["I", "Ich", 0],
    ["You (informal)", "Du", 1],
    ["He", "Er", 2],
    ["We", "Wir", 3],
    ["You (formal)", "Sie", 3],
  ];
  const fahrenForms = ["fahre", "fährst", "fährt", "fahren"];
  for (const [enS, deS, fIdx] of subjs) {
    for (const [vEn, vDe] of mitVeh) {
      out.push({
        tier: "easy",
        english: `${enS} ${fIdx === 2 ? "travels" : "travel"} ${vEn}.`,
        acceptedAnswers: [`${deS} ${fahrenForms[fIdx]} ${vDe}.`],
        grammarHint: `"mit" always takes the dative case.`,
        keyGrammarPoint: "Preposition mit + Dative",
      });
    }
  }
  const drinks: Array<[string, string, string]> = [
    ["coffee", "Kaffee", "einen Kaffee"],
    ["tea", "Tee", "einen Tee"],
    ["milk", "Milch", "die Milch"],
  ];
  const furObj: Array<[string, string]> = [
    ["you (informal)", "dich"],
    ["him", "ihn"],
    ["me", "mich"],
    ["us", "uns"],
    ["the male friend", "den Freund"],
    ["the female teacher", "die Lehrerin"],
    ["my mother", "meine Freundin"],
  ];
  for (const [dEn, dDe] of drinks) {
    for (const [fEn, fDe] of furObj.slice(0, 5)) {
      out.push({
        tier: "easy",
        english: `I am buying ${dEn} for ${fEn}.`,
        acceptedAnswers: [`Ich kaufe ${dDe} für ${fDe}.`],
        grammarHint: `"für" always requires the accusative case.`,
        keyGrammarPoint: "Preposition für + Accusative",
      });
    }
  }
  for (const [enS, deS, fIdx] of subjs) {
    for (const [pEn, pDat] of datPlaces.slice(0, 5)) {
      const komm = ["komme", "kommst", "kommt", "kommen"][fIdx];
      out.push({
        tier: "easy",
        english: `${enS} ${fIdx === 2 ? "comes" : "come"} from ${pEn}.`,
        acceptedAnswers: [`${deS} ${komm} aus ${pDat}.`],
        grammarHint: `"aus" always takes the dative case.`,
        keyGrammarPoint: "Preposition aus + Dative",
      });
    }
  }

  // Intermediate: in / zu / bei + Dative vs Accusative
  const gehenForms = ["gehe", "gehst", "geht", "gehen"];
  const arbeitenForms = ["arbeite", "arbeitest", "arbeitet", "arbeiten"];
  for (const [enS, deS, fIdx] of subjs) {
    for (const [pEn, pDat] of datPlaces.slice(0, 8)) {
      out.push({
        tier: "intermediate",
        english: `${enS} ${fIdx === 2 ? "goes" : "go"} to ${pEn}.`,
        acceptedAnswers: [
          `${deS} ${gehenForms[fIdx]} ${pDat.startsWith("dem") ? "zum " + pDat.slice(4) : "zur " + pDat.slice(4)}.`,
          `${deS} ${gehenForms[fIdx]} zu ${pDat}.`,
        ],
        grammarHint: `"zu" takes dative (zu dem = zum, zu der = zur).`,
        keyGrammarPoint: "zu + Dative (zum / zur)",
      });
    }
    for (const [pEn, pDat] of datPlaces.slice(0, 6)) {
      out.push({
        tier: "intermediate",
        english: `${enS} ${fIdx === 2 ? "works" : "work"} in ${pEn}.`,
        acceptedAnswers: [`${deS} ${arbeitenForms[fIdx]} in ${pDat}.`, `${deS} ${arbeitenForms[fIdx]} ${pDat.startsWith("dem") ? "im " + pDat.slice(4) : "in " + pDat}.`],
        grammarHint: `Location with "in" uses the dative case (im / in der).`,
        keyGrammarPoint: "Location with in + Dative",
      });
    }
  }

  // Hard: Time prepositions (um, am, im, seit) + case combinations
  const timePhrases: Array<[string, string]> = [
    ["at nine", "um neun"],
    ["at eight", "um acht"],
    ["since today", "seit heute"],
    ["today", "heute"],
  ];
  const akkVerbs: Array<[string, string, string[]]> = [
    ["drink", "drinks", ["trinke", "trinkst", "trinkt", "trinken"]],
    ["find", "finds", ["finde", "findest", "findet", "finden"]],
    ["need", "needs", ["brauche", "brauchst", "braucht", "brauchen"]],
  ];
  for (const [enS, deS, fIdx] of subjs) {
    for (const [pEn, pDat] of datPlaces.slice(0, 6)) {
      out.push({
        tier: "hard",
        english: `${enS} ${fIdx === 2 ? "is" : enS === "I" ? "am" : "are"} waiting at ${pEn} with the friend.`,
        acceptedAnswers: [
          `${deS} ${["warte", "wartest", "wartet", "warten"][fIdx]} in ${pDat} mit dem Freund.`,
          `${deS} ${["warte", "wartest", "wartet", "warten"][fIdx]} bei ${pDat} mit dem Freund.`,
        ],
        grammarHint: `Both "in/bei" (location) and "mit" require the dative case.`,
        keyGrammarPoint: "Combined Dative Prepositions",
      });
    }
    for (const [vEn, vEn3, vForms] of akkVerbs) {
      for (const [tEn, tDe] of timePhrases) {
        out.push({
          tier: "hard",
          english: `${enS} ${fIdx === 2 ? vEn3 : vEn} coffee ${tEn} in the office.`,
          acceptedAnswers: [
            `${deS} ${vForms[fIdx]} ${tDe} Kaffee im Büro.`,
            `${deS} ${vForms[fIdx]} Kaffee ${tDe} im Büro.`,
          ],
          grammarHint: `Combine time phrases with location (im Büro).`,
          keyGrammarPoint: "Time + Case Prepositions",
        });
      }
    }
    out.push({
      tier: "hard",
      english: `The gift for ${enS === "I" ? "me" : enS === "He" ? "him" : enS === "We" ? "us" : "you"} is from the teacher.`,
      acceptedAnswers: [
        `Das Geschenk für ${enS === "I" ? "mich" : enS === "He" ? "ihn" : enS === "We" ? "uns" : enS === "You (informal)" ? "dich" : "Sie"} ist von dem Lehrer.`,
        `Das Geschenk für ${enS === "I" ? "mich" : enS === "He" ? "ihn" : enS === "We" ? "uns" : enS === "You (informal)" ? "dich" : "Sie"} ist vom Lehrer.`,
      ],
      grammarHint: `"für" takes accusative, while "von" takes dative (von dem = vom).`,
      keyGrammarPoint: "Accusative (für) vs. Dative (von)",
    });
  }
  return finalizeConceptSentences("a1-c6", 6, out);
}

// ---------- CONCEPT 7: Word Order, Questions & Connectors ----------
function generateC7(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const wWords: Array<[string, string, string, string]> = [
    ["Who", "Wer", "works in the office", "arbeitet im Büro"],
    ["Where", "Wo", "do you live", "wohnst du"],
    ["Where from", "Woher", "do you come", "kommst du"],
    ["Where to", "Wohin", "are you driving", "fährst du"],
    ["When", "Wann", "does the film begin", "fängt der Film an"],
    ["Why", "Warum", "are you learning", "lernst du"],
    ["What", "Was", "are you buying", "kaufst du"],
    ["How", "Wie", "do you find the book", "findest du das Buch"],
  ];

  // Easy: W-questions & simple adjectives
  const adjs: Array<[string, string]> = [
    ["good", "gut"],
    ["bad", "schlecht"],
    ["big", "groß"],
    ["small", "klein"],
    ["new", "neu"],
    ["old", "alt"],
    ["fast", "schnell"],
    ["slow", "langsam"],
    ["important", "wichtig"],
    ["right", "richtig"],
  ];
  const nouns: Array<[string, string]> = [
    ["The book", "Das Buch"],
    ["The house", "Das Haus"],
    ["The apartment", "Die Wohnung"],
    ["The city", "Die Stadt"],
    ["The car", "Das Auto"],
    ["The room", "Das Zimmer"],
    ["The table", "Der Tisch"],
  ];
  for (const [nEn, nDe] of nouns) {
    for (const [aEn, aDe] of adjs) {
      out.push({
        tier: "easy",
        english: `${nEn} is very ${aEn}.`,
        acceptedAnswers: [`${nDe} ist sehr ${aDe}.`],
        grammarHint: `Predicate adjective "${aDe}" does not take an ending after "ist".`,
        keyGrammarPoint: "V2 Statements with Adjectives",
      });
    }
  }
  for (const [wEn, wDe, restEn, restDe] of wWords) {
    out.push({
      tier: "easy",
      english: `${wEn} ${restEn}?`,
      acceptedAnswers: [`${wDe} ${restDe}?`],
      grammarHint: `W-questions put "${wDe}" in position 1 and the verb in position 2.`,
      keyGrammarPoint: "W-Questions (V2 Rule)",
    });
  }

  // Intermediate: Coordinating conjunctions (und, aber, oder, denn)
  const clausesA: Array<[string, string]> = [
    ["I drink coffee", "Ich trinke Kaffee"],
    ["She reads a book", "Sie liest ein Buch"],
    ["We stay here", "Wir bleiben hier"],
    ["He works in the office", "Er arbeitet im Büro"],
    ["You learn quickly", "Du lernst schnell"],
  ];
  const clausesB: Array<[string, string]> = [
    ["the tea is warm", "der Tee ist gut"],
    ["he writes a letter", "er schreibt einen Brief"],
    ["she is coming tomorrow", "sie kommt morgen"],
    ["we need time", "wir brauchen Zeit"],
  ];
  for (const [aEn, aDe] of clausesA) {
    for (const [bEn, bDe] of clausesB) {
      out.push(
        {
          tier: "intermediate",
          english: `${aEn}, and ${bEn}.`,
          acceptedAnswers: [`${aDe} und ${bDe}.`, `${aDe}, und ${bDe}.`],
          grammarHint: `"und" takes position 0 — normal subject-verb order follows.`,
          keyGrammarPoint: "Connector: und (Position 0)",
        },
        {
          tier: "intermediate",
          english: `${aEn}, but ${bEn}.`,
          acceptedAnswers: [`${aDe}, aber ${bDe}.`],
          grammarHint: `"aber" keeps the verb in position 2 after the subject.`,
          keyGrammarPoint: "Connector: aber (Position 0)",
        },
        {
          tier: "intermediate",
          english: `${aEn}, because ${bEn}.`,
          acceptedAnswers: [`${aDe}, denn ${bDe}.`],
          grammarHint: `"denn" (because) keeps normal V2 word order.`,
          keyGrammarPoint: "Connector: denn (V2 Cause)",
        }
      );
    }
  }
  const orPairs: Array<[string, string]> = [
    ["Do you want tea or coffee?", "Möchtest du Tee oder Kaffee?"],
    ["Are we going to the cinema or to the park?", "Gehen wir ins Kino oder in den Park?"],
    ["Is the book new or old?", "Ist das Buch neu oder alt?"],
    ["Are you coming today or tomorrow?", "Kommst du heute oder morgen?"],
    ["Is the car fast or slow?", "Ist das Auto schnell oder langsam?"],
    ["Is the room big or small?", "Ist das Zimmer groß oder klein?"],
    ["Is the answer right or bad?", "Ist die Antwort richtig oder schlecht?"],
  ];
  for (const [en, de] of orPairs) {
    out.push({
      tier: "intermediate",
      english: en,
      acceptedAnswers: [de],
      grammarHint: `Use "oder" to connect alternatives.`,
      keyGrammarPoint: "Connector: oder",
    });
  }

  // Hard: V2 inversion (time/place first) & dann
  const fronts: Array<[string, string]> = [
    ["Today", "Heute"],
    ["Tomorrow", "Morgen"],
    ["Here", "Hier"],
    ["There", "Dort"],
    ["Then", "Dann"],
  ];
  const actions: Array<[string, string, string]> = [
    ["I am working in the office", "arbeite ich im Büro", "ich arbeite im Büro"],
    ["we are going to the cinema", "gehen wir ins Kino", "wir gehen ins Kino"],
    ["she is visiting her friend", "besucht sie ihre Freundin", "sie besucht ihre Freundin"],
    ["he is buying a new book", "kauft er ein neues Buch", "er kauft ein neues Buch"],
    ["they are learning very fast", "lernen sie sehr schnell", "sie lernen sehr schnell"],
    ["you are staying at home", "bleibst du hier", "du bleibst hier"],
    ["we are drinking coffee", "trinken wir Kaffee", "wir trinken Kaffee"],
    ["I am calling my teacher", "rufe ich meinen Lehrer an", "ich rufe meinen Lehrer an"],
    ["she is writing a letter", "schreibt sie einen Brief", "sie schreibt einen Brief"],
    ["he is driving by car", "fährt er mit dem Auto", "er fährt mit dem Auto"],
    ["we are reading the book", "lesen wir das Buch", "wir lesen das Buch"],
    ["I am also helping you", "helfe ich dir auch", "ich helfe dir auch"],
    ["they are waiting at the station", "warten sie am Bahnhof", "sie warten am Bahnhof"],
    ["you all are eating now", "esst ihr jetzt", "ihr esst jetzt"],
  ];
  for (const [fEn, fDe] of fronts) {
    for (const [aEn, invDe] of actions) {
      out.push({
        tier: "hard",
        english: `${fEn} ${aEn}.`,
        acceptedAnswers: [`${fDe} ${invDe}.`],
        grammarHint: `When "${fDe}" starts the sentence, the conjugated verb MUST stay in position 2!`,
        keyGrammarPoint: "V2 Inversion (Time/Place First)",
      });
    }
  }
  return finalizeConceptSentences("a1-c7", 7, out);
}

// ---------- CONCEPT 8: Intro Past Tense (Perfekt + war/hatte) ----------
function generateC8(): TranslationItem[] {
  const out: SeedSentence[] = [];
  const subj: Array<[string, string, number]> = [
    ["I", "Ich", 0],
    ["You (informal)", "Du", 1],
    ["He", "Er", 2],
    ["She", "Sie", 2],
    ["We", "Wir", 3],
    ["You all", "Ihr", 4],
    ["You (formal)", "Sie", 3],
  ];
  const warForms = ["war", "warst", "war", "waren", "wart"];
  const hatteForms = ["hatte", "hattest", "hatte", "hatten", "hattet"];
  const habForms = ["habe", "hast", "hat", "haben", "habt"];
  const seinForms = ["bin", "bist", "ist", "sind", "seid"];

  // Easy: war, hatte, and regular Perfekt with haben
  const places: Array<[string, string]> = [
    ["at the cinema", "im Kino"],
    ["in the office", "im Büro"],
    ["in the city", "in der Stadt"],
    ["in the park", "im Park"],
  ];
  for (const [enS, deS, fIdx] of subj) {
    for (const [pEn, pDe] of places) {
      out.push({
        tier: "easy",
        english: `Yesterday ${enS.toLowerCase() === "i" ? "I" : enS.toLowerCase()} ${fIdx === 0 || fIdx === 2 ? "was" : "were"} ${pEn}.`,
        acceptedAnswers: [`Gestern ${warForms[fIdx]} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} ${pDe}.`, `${deS} ${warForms[fIdx]} gestern ${pDe}.`],
        grammarHint: `Use Präteritum "${warForms[fIdx]}" for past of "sein".`,
        keyGrammarPoint: "Präteritum: war",
      });
    }
    out.push({
      tier: "easy",
      english: `Yesterday ${enS.toLowerCase() === "i" ? "I" : enS.toLowerCase()} had no time.`,
      acceptedAnswers: [`Gestern ${hatteForms[fIdx]} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} keine Zeit.`, `${deS} ${hatteForms[fIdx]} gestern keine Zeit.`],
      grammarHint: `Use Präteritum "${hatteForms[fIdx]}" for past of "haben".`,
      keyGrammarPoint: "Präteritum: hatte",
    });
  }
  const regPerf: Array<[string, string, string]> = [
    ["learned a lot", "viel gelernt", "gelernt"],
    ["worked in the office", "im Büro gearbeitet", "gearbeitet"],
    ["lived in the city", "in der Stadt gewohnt", "gewohnt"],
    ["bought a book", "ein Buch gekauft", "gekauft"],
    ["cooked soup", "gut gekocht", "gekocht"],
    ["waited here", "hier gewartet", "gewartet"],
    ["paid already", "schon bezahlt", "bezahlt"],
    ["visited the friend", "den Freund besucht", "besucht"],
  ];
  for (const [enS, deS, fIdx] of subj) {
    for (const [rEn, rDe, p2] of regPerf) {
      out.push({
        tier: "easy",
        english: `${enS} ${rEn}.`,
        acceptedAnswers: [`${deS} ${habForms[fIdx]} ${rDe}.`],
        grammarHint: `Perfekt uses "${habForms[fIdx]}" in position 2 + "${p2}" at the end.`,
        keyGrammarPoint: "Perfekt (Regular Verbs + haben)",
      });
    }
  }

  // Intermediate: Irregular Perfekt with haben & separable Perfekt
  const irregPerf: Array<[string, string, string]> = [
    ["ate well", "gut gegessen", "gegessen"],
    ["drank coffee", "Kaffee getrunken", "getrunken"],
    ["read the book", "das Buch gelesen", "gelesen"],
    ["wrote a letter", "einen Brief geschrieben", "geschrieben"],
    ["spoke slowly", "langsam gesprochen", "gesprochen"],
    ["saw the house", "das Haus gesehen", "gesehen"],
    ["did the shopping", "im Supermarkt eingekauft", "eingekauft"],
    ["asked the teacher", "den Lehrer gefragt", "gefragt"],
    ["looked for the key", "den Schlüssel gesucht", "gesucht"],
    ["said that", "das gesagt", "gesagt"],
  ];
  for (const [enS, deS, fIdx] of subj) {
    for (const [iEn, iDe, p2] of irregPerf) {
      out.push({
        tier: "intermediate",
        english: `Yesterday ${enS.toLowerCase() === "i" ? "I" : enS.toLowerCase()} ${iEn}.`,
        acceptedAnswers: [
          `Gestern ${habForms[fIdx]} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} ${iDe}.`,
          `${deS} ${habForms[fIdx]} gestern ${iDe}.`,
        ],
        grammarHint: `Irregular Partizip II "${p2}" goes to the very end.`,
        keyGrammarPoint: "Perfekt (Irregular & Separable Verbs)",
      });
    }
  }

  // Hard: Perfekt with sein (motion / change of state) + connectors & questions
  const seinPerf: Array<[string, string, string]> = [
    ["went to the park", "in den Park gegangen", "gegangen"],
    ["came to the office", "ins Büro gekommen", "gekommen"],
    ["drove by car", "mit dem Auto gefahren", "gefahren"],
    ["flew quickly", "schnell geflogen", "geflogen"],
    ["was at the bank", "bei der Bank gewesen", "gewesen"],
  ];
  for (const [enS, deS, fIdx] of subj) {
    for (const [sEn, sDe, p2] of seinPerf) {
      out.push(
        {
          tier: "hard",
          english: `Yesterday ${enS.toLowerCase() === "i" ? "I" : enS.toLowerCase()} ${sEn}.`,
          acceptedAnswers: [
            `Gestern ${seinForms[fIdx]} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} ${sDe}.`,
            `${deS} ${seinForms[fIdx]} gestern ${sDe}.`,
          ],
          grammarHint: `Verbs of movement/state use "sein" (${seinForms[fIdx]}) + "${p2}".`,
          keyGrammarPoint: "Perfekt with sein",
        },
        {
          tier: "hard",
          english: `The day before yesterday ${enS.toLowerCase() === "i" ? "I" : enS.toLowerCase()} ${sEn}, but yesterday ${enS.toLowerCase() === "i" ? "I" : enS.toLowerCase()} stayed here.`,
          acceptedAnswers: [
            `Vorgestern ${seinForms[fIdx]} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} ${sDe}, aber gestern ${warForms[fIdx]} ${deS === "Sie" ? "Sie" : deS.toLowerCase()} hier.`,
          ],
          grammarHint: `Use "vorgestern" + Perfekt with "sein" (${seinForms[fIdx]} ... ${p2}).`,
          keyGrammarPoint: "Past Narrative + Connectors",
        }
      );
    }
  }
  return finalizeConceptSentences("a1-c8", 8, out);
}

export function getA1ConceptSentences(conceptId: string): TranslationItem[] {
  switch (conceptId) {
    case "a1-c1":
      return generateC1();
    case "a1-c2":
      return generateC2();
    case "a1-c3":
      return generateC3();
    case "a1-c4":
      return generateC4();
    case "a1-c5":
      return generateC5();
    case "a1-c6":
      return generateC6();
    case "a1-c7":
      return generateC7();
    case "a1-c8":
      return generateC8();
    default:
      return [];
  }
}
