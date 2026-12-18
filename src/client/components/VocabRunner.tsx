import { useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, HelpCircle, RotateCw, Volume2, XCircle } from "lucide-react";
import { evaluateClozeWord } from "../../shared/grading.ts";
import { PASS_THRESHOLD, type DifficultyTier, type MissedItemInput, type TopicContent, type VocabEntry } from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { GermanKeypad } from "./GermanKeypad.tsx";

interface VocabRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

interface VocabQuizQuestion {
  id: string;
  entry: VocabEntry;
  prompt: string;
  hint?: string;
  options?: string[];
  correctOption?: string;
  speakText: string;
}

function buildDeterministicDistractors(
  target: VocabEntry,
  all: VocabEntry[],
  pickText: (v: VocabEntry) => string,
  seedIdx: number
): string[] {
  const pool = all
    .filter((v) => v.id !== target.id)
    .map(pickText)
    .filter((txt, idx, arr) => txt !== pickText(target) && arr.indexOf(txt) === idx);

  const chosen: string[] = [];
  for (let i = 0; i < Math.min(3, pool.length); i++) {
    chosen.push(pool[(seedIdx + i * 2) % pool.length]);
  }
  const combined = [...chosen, pickText(target)];
  // Deterministic rotation so correct option isn't always last
  const shift = (seedIdx * 3 + 1) % combined.length;
  return [...combined.slice(shift), ...combined.slice(0, shift)];
}

export function VocabRunner({ topic, tier, onBack, onComplete }: VocabRunnerProps) {
  const [showFlashcards, setShowFlashcards] = useState(tier === "easy");
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [typedAnswers, setTypedAnswers] = useState<Record<string, string>>({});
  const [activeInputId, setActiveInputId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const questions = useMemo<VocabQuizQuestion[]>(() => {
    const entries = topic.vocab;
    if (tier === "easy") {
      return entries.map((entry, idx) => {
        const deToEn = idx % 2 === 0;
        const formatDe = (v: VocabEntry) => (v.article ? `${v.article} ${v.word}` : v.word);
        const options = buildDeterministicDistractors(
          entry,
          entries,
          (v) => (deToEn ? v.english : formatDe(v)),
          idx
        );
        return {
          id: `${entry.id}-easy`,
          entry,
          prompt: deToEn
            ? `What is the English meaning of "${formatDe(entry)}"?`
            : `Select the German match for "${entry.english}":`,
          hint: entry.partOfSpeech,
          options,
          correctOption: deToEn ? entry.english : formatDe(entry),
          speakText: formatDe(entry),
        };
      });
    }

    if (tier === "intermediate") {
      return entries.map((entry, idx) => {
        if (entry.partOfSpeech === "Nomen" && entry.article) {
          return {
            id: `${entry.id}-inter`,
            entry,
            prompt: `Choose the correct article (der / die / das) for "${entry.word}" (${entry.english}):`,
            hint: entry.plural ? `Plural: ${entry.plural}` : undefined,
            options: ["der", "die", "das"],
            correctOption: entry.article,
            speakText: `${entry.article} ${entry.word}`,
          };
        }
        const options = buildDeterministicDistractors(
          entry,
          entries,
          (v) => v.word,
          idx + 2
        );
        return {
          id: `${entry.id}-inter`,
          entry,
          prompt: `Which German ${entry.partOfSpeech.toLowerCase()} completes: "${entry.exampleEn}"?`,
          hint: `Meaning: ${entry.english}`,
          options,
          correctOption: entry.word,
          speakText: entry.exampleDe,
        };
      });
    }

    // Hard tier: contextual cloze typing (german.net style)
    return entries.map((entry) => ({
      id: `${entry.id}-hard`,
      entry,
      prompt: entry.clozeDe,
      hint: `Hint: ${entry.english} (${entry.partOfSpeech}${entry.article ? `, ${entry.article}` : ""})`,
      speakText: entry.exampleDe,
    }));
  }, [topic.vocab, tier]);

  const activeClozeId = activeInputId ?? questions[0]?.id ?? "";

  const allAnswered = questions.every((q) =>
    tier === "hard"
      ? (typedAnswers[q.id] ?? "").trim().length > 0
      : Boolean(selectedOptions[q.id])
  );

  const handleSubmit = async () => {
    let correctCount = 0;
    const missed: MissedItemInput[] = [];

    for (const q of questions) {
      if (tier === "hard") {
        const res = evaluateClozeWord(typedAnswers[q.id] ?? "", q.entry.clozeAnswer);
        if (res.isCorrect) {
          correctCount += 1;
        } else {
          missed.push({
            itemKey: `${topic.id}:vocab:${q.entry.id}`,
            promptText: `${q.prompt} (${q.entry.english})`,
            expectedAnswer: q.entry.clozeAnswer,
          });
        }
      } else {
        const chosen = selectedOptions[q.id];
        if (chosen === q.correctOption) {
          correctCount += 1;
        } else {
          missed.push({
            itemKey: `${topic.id}:vocab:${q.entry.id}`,
            promptText: q.prompt,
            expectedAnswer: q.entry.article ? `${q.entry.article} ${q.entry.word}` : q.entry.word,
          });
        }
      }
    }

    const score = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    setSubmitted(true);
    await onComplete(score, missed);
  };

  const currentCard = topic.vocab[cardIdx];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Topic</span>
        </button>

        <div className="flex items-center gap-2">
          {tier === "easy" && (
            <button
              type="button"
              onClick={() => setShowFlashcards((s) => !s)}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300"
            >
              {showFlashcards ? "Hide Flashcard Warm-up" : "Show Flashcard Warm-up"}
            </button>
          )}
          <span className="rounded-xl bg-slate-200 px-3 py-1.5 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            Wortschatz • {tier.toUpperCase()} • ≥ {PASS_THRESHOLD}%
          </span>
        </div>
      </div>

      {/* Optional Flashcards Warm-up */}
      {showFlashcards && currentCard && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <span>
              Interactive Study Card ({cardIdx + 1}/{topic.vocab.length})
            </span>
            <button
              type="button"
              onClick={() =>
                void speakGermanText(
                  currentCard.article
                    ? `${currentCard.article} ${currentCard.word}`
                    : currentCard.word
                )
              }
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-slate-700 shadow-xs dark:bg-slate-900 dark:text-slate-200"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Pronounce</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCardFlipped((f) => !f)}
            className="mt-3 flex min-h-36 w-full flex-col items-center justify-center rounded-2xl border border-indigo-200 bg-white p-6 text-center shadow-xs transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
          >
            {!cardFlipped ? (
              <>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                  {currentCard.article ? `${currentCard.article} ` : ""}
                  {currentCard.word}
                </div>
                {currentCard.plural && (
                  <div className="mt-1 font-mono text-xs text-slate-500">
                    Plural: {currentCard.plural}
                  </div>
                )}
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Click to reveal meaning & example</span>
                </div>
              </>
            ) : (
              <>
                <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  {currentCard.english}
                </div>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                  {currentCard.exampleDe}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{currentCard.exampleEn}</p>
              </>
            )}
          </button>

          <div className="mt-3 flex justify-between">
            <button
              type="button"
              onClick={() => {
                setCardFlipped(false);
                setCardIdx((i) => (i - 1 + topic.vocab.length) % topic.vocab.length);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Previous Card
            </button>
            <button
              type="button"
              onClick={() => {
                setCardFlipped(false);
                setCardIdx((i) => (i + 1) % topic.vocab.length);
              }}
              className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Next Card
            </button>
          </div>
        </div>
      )}

      {/* Quiz Drill */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {tier === "easy"
            ? "Leicht: Vocabulary Recognition Quiz"
            : tier === "intermediate"
              ? "Mittel: Gender Articles (der/die/das) & Collocations"
              : "Schwer: Contextual Cloze Typing Drill"}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {tier === "hard"
            ? "Type the exact German word (including noun capitalization and umlauts) to complete each sentence."
            : "Answer all 8 items. Score at least 85% (7/8) to unlock the next tier."}
        </p>

        {tier === "hard" && (
          <div className="sticky top-16 z-20 mt-4 rounded-xl border border-indigo-200 bg-indigo-50/90 p-3 backdrop-blur-xs dark:border-indigo-900/60 dark:bg-slate-950/90">
            <GermanKeypad
              inputRef={inputRef}
              disabled={submitted}
              value={typedAnswers[activeClozeId] ?? ""}
              onChange={(val) =>
                setTypedAnswers((prev) => ({ ...prev, [activeClozeId]: val }))
              }
            />
          </div>
        )}

        <div className="mt-6 space-y-5">
          {questions.map((q, idx) => {
            const clozeEval =
              submitted && tier === "hard"
                ? evaluateClozeWord(typedAnswers[q.id] ?? "", q.entry.clozeAnswer)
                : null;
            const mcCorrect =
              submitted && tier !== "hard" && selectedOptions[q.id] === q.correctOption;

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-slate-500">
                      Item {idx + 1} of {questions.length}
                    </div>
                    <div className="text-base font-semibold text-slate-900 dark:text-white">
                      {q.prompt}
                    </div>
                    {q.hint && (
                      <div className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>{q.hint}</span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void speakGermanText(q.speakText)}
                    aria-label="Listen to pronunciation"
                    className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                {tier === "hard" ? (
                  <div className="mt-3">
                    <input
                      ref={activeClozeId === q.id ? inputRef : undefined}
                      type="text"
                      disabled={submitted}
                      onFocus={() => setActiveInputId(q.id)}
                      value={typedAnswers[q.id] ?? ""}
                      onChange={(e) =>
                        setTypedAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Type German word..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-indigo-500 disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    {clozeEval && (
                      <div
                        className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${
                          clozeEval.isCorrect
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {clozeEval.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        <span>{clozeEval.diagnostic}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options?.map((opt) => {
                      const chosen = selectedOptions[q.id] === opt;
                      const isAnswer = opt === q.correctOption;

                      let btnStyle =
                        "border-slate-200 bg-white text-slate-800 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100";
                      if (!submitted && chosen) {
                        btnStyle =
                          "border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100";
                      } else if (submitted && isAnswer) {
                        btnStyle =
                          "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
                      } else if (submitted && chosen && !isAnswer) {
                        btnStyle =
                          "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200";
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setSelectedOptions((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className={`rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {submitted && tier !== "hard" && (
                  <div
                    className={`mt-2 text-xs font-medium ${
                      mcCorrect
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-rose-700 dark:text-rose-400"
                    }`}
                  >
                    {mcCorrect
                      ? `Richtig! "${q.entry.exampleDe}"`
                      : `Correct: "${q.correctOption}" — ${q.entry.exampleDe}`}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!submitted && (
          <div className="mt-6 flex items-center justify-end">
            <button
              type="button"
              disabled={!allAnswered}
              onClick={() => void handleSubmit()}
              className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Submit & Grade Vocabulary
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
