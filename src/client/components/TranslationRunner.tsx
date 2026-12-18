import { useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Lightbulb, Volume2, XCircle } from "lucide-react";
import { evaluateTranslation, type TranslationEvaluation } from "../../shared/grading.ts";
import { PASS_THRESHOLD, type DifficultyTier, type MissedItemInput, type TopicContent } from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { GermanKeypad } from "./GermanKeypad.tsx";

interface TranslationRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

export function TranslationRunner({
  topic,
  tier,
  onBack,
  onComplete,
}: TranslationRunnerProps) {
  const items = useMemo(
    () => topic.translations.filter((t) => t.tier === tier),
    [topic.translations, tier]
  );

  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});
  const [evaluations, setEvaluations] = useState<Record<string, TranslationEvaluation>>({});
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const allFilled = items.every((item) => (inputs[item.id] ?? "").trim().length > 0);

  const handleSubmit = async () => {
    const results: Record<string, TranslationEvaluation> = {};
    let correct = 0;
    const missed: MissedItemInput[] = [];

    for (const item of items) {
      const evalRes = evaluateTranslation(inputs[item.id] ?? "", item);
      results[item.id] = evalRes;
      if (evalRes.isCorrect) {
        correct += 1;
      } else {
        missed.push({
          itemKey: `${topic.id}:translation:${item.id}`,
          promptText: `Translate: "${item.english}"`,
          expectedAnswer: item.acceptedAnswers[0] ?? "",
        });
      }
    }

    setEvaluations(results);
    setSubmitted(true);
    const score = Math.round((correct / Math.max(1, items.length)) * 100);
    await onComplete(score, missed);
  };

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

        <span className="rounded-xl bg-slate-200 px-3 py-1.5 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
          Übersetzung (EN → DE) • {tier.toUpperCase()} • ≥ {PASS_THRESHOLD}%
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          English → German Translation ({topic.level}: {topic.titleDe})
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Write natural German sentences with proper capitalization and umlauts (ä, ö, ü, ß). Valid alternative phrasings are accepted.
        </p>

        <div className="sticky top-16 z-20 mt-4 rounded-xl border border-indigo-200 bg-indigo-50/90 p-3 backdrop-blur-xs dark:border-indigo-900/60 dark:bg-slate-950/90">
          <GermanKeypad
            inputRef={inputRef}
            disabled={submitted}
            value={inputs[activeId] ?? ""}
            onChange={(val) => setInputs((prev) => ({ ...prev, [activeId]: val }))}
          />
        </div>

        <div className="mt-6 space-y-5">
          {items.map((item, idx) => {
            const evalRes = evaluations[item.id];
            const isSelected = activeId === item.id;

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                    Sentence {idx + 1} • {item.keyGrammarPoint}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setHintsShown((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>{hintsShown[item.id] ? "Hide Grammar Hint" : "Grammar Hint"}</span>
                  </button>
                </div>

                <p className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">
                  "{item.english}"
                </p>

                {hintsShown[item.id] && (
                  <p className="mt-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                    {item.grammarHint}
                  </p>
                )}

                <input
                  ref={isSelected ? inputRef : undefined}
                  type="text"
                  disabled={submitted}
                  onFocus={() => setActiveId(item.id)}
                  value={inputs[item.id] ?? ""}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="Type German translation..."
                  className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-indigo-500 disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />

                {evalRes && (
                  <div
                    className={`mt-3 rounded-xl border p-3 text-xs ${
                      evalRes.isCorrect
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 font-semibold">
                        {evalRes.isCorrect ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        )}
                        <span>{evalRes.diagnostic}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakGermanText(evalRes.matchedAnswer)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/80 px-2 py-1 font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Hear</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!submitted && (
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={!allFilled}
              onClick={() => void handleSubmit()}
              className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Submit & Grade Translation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
