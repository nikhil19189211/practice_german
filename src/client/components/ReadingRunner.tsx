import { useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, XCircle } from "lucide-react";
import { PASS_THRESHOLD, type DifficultyTier, type MissedItemInput, type TopicContent } from "../../shared/types.ts";

interface ReadingRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

export function ReadingRunner({ topic, tier, onBack, onComplete }: ReadingRunnerProps) {
  const task = topic.reading[tier];
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = task.questions.every((q) => typeof selected[q.id] === "number");

  const handleSubmit = async () => {
    let correct = 0;
    const missed: MissedItemInput[] = [];
    for (const q of task.questions) {
      if (selected[q.id] === q.correctIndex) {
        correct += 1;
      } else {
        missed.push({
          itemKey: `${topic.id}:reading:${tier}:${q.id}`,
          promptText: q.prompt,
          expectedAnswer: q.options[q.correctIndex] ?? "",
        });
      }
    }
    setSubmitted(true);
    const score = Math.round((correct / Math.max(1, task.questions.length)) * 100);
    await onComplete(score, missed);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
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
          Lesen (Reading) • {tier.toUpperCase()} • ≥ {PASS_THRESHOLD}%
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Reading Passage */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <BookOpen className="h-3.5 w-3.5" />
            <span>{task.formatLabel}</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {task.title}
          </h1>
          <div className="mt-4 space-y-4 whitespace-pre-line text-base leading-relaxed text-slate-800 dark:text-slate-200">
            {task.passage}
          </div>
        </article>

        {/* Questions */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Comprehension Tasks ({task.questions.length})
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Read carefully and verify every detail against the German text.
            </p>

            <div className="mt-4 space-y-5">
              {task.questions.map((q, idx) => {
                const userChoice = selected[q.id];
                const isCorrect = submitted && userChoice === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="text-xs font-semibold text-slate-500">
                      Question {idx + 1}
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {q.prompt}
                    </p>

                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const chosen = userChoice === optIdx;
                        const correct = optIdx === q.correctIndex;

                        let style =
                          "border-slate-200 bg-white text-slate-800 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200";
                        if (!submitted && chosen) {
                          style =
                            "border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-100";
                        } else if (submitted && correct) {
                          style =
                            "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
                        } else if (submitted && chosen && !correct) {
                          style =
                            "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200";
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() =>
                              setSelected((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div
                        className={`mt-3 rounded-xl p-2.5 text-xs ${
                          isCorrect
                            ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                            : "bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          {isCorrect ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <XCircle className="h-4 w-4" />
                          )}
                          <span>{isCorrect ? "Richtig!" : "Falsch"}</span>
                        </div>
                        <p className="mt-1">{q.explanation}</p>
                        {q.evidenceQuote && (
                          <p className="mt-1 italic opacity-85">
                            Text evidence: "{q.evidenceQuote}"
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!submitted && (
              <button
                type="button"
                disabled={!allAnswered}
                onClick={() => void handleSubmit()}
                className="mt-5 w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Submit Lesen Answers
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
