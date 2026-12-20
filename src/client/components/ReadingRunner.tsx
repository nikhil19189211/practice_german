import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, XCircle } from "lucide-react";
import {
  PASS_THRESHOLD,
  type DifficultyTier,
  type MissedItemInput,
  type TopicContent,
} from "../../shared/types.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";

interface ReadingRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

export function ReadingRunner({ topic, tier, onBack, onComplete }: ReadingRunnerProps) {
  const tasks = topic.reading?.[tier] ?? [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [focusedQIdx, setFocusedQIdx] = useState(0);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const activeTask = tasks[activeIdx];
  const allQuestions = tasks.flatMap((t) => t.questions);
  const allAnswered =
    allQuestions.length > 0 &&
    allQuestions.every((q) => typeof selected[q.id] === "number");

  useEffect(() => {
    setFocusedQIdx(0);
  }, [activeIdx]);

  const handleSubmit = useCallback(async () => {
    let correct = 0;
    const missed: MissedItemInput[] = [];
    for (const t of tasks) {
      for (const q of t.questions) {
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
    }
    setSubmitted(true);
    const score = Math.round((correct / Math.max(1, allQuestions.length)) * 100);
    await onComplete(score, missed);
  }, [allQuestions.length, onComplete, selected, tasks, tier, topic.id]);

  useEffect(() => {
    if (!activeTask) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(tasks.length - 1, i + 1));
        return;
      }

      if (!submitted) {
        const optIdx = ["1", "2", "3", "4"].indexOf(e.key);
        const qList = activeTask.questions;
        const targetQ = qList[focusedQIdx] ?? qList[0];
        if (optIdx !== -1 && targetQ && targetQ.options[optIdx] !== undefined) {
          e.preventDefault();
          setSelected((prev) => ({ ...prev, [targetQ.id]: optIdx }));
          if (focusedQIdx < qList.length - 1) {
            setFocusedQIdx((idx) => Math.min(qList.length - 1, idx + 1));
          }
          return;
        }

        if (e.key === "Enter") {
          e.preventDefault();
          if (activeIdx < tasks.length - 1 && qList.every((q) => typeof selected[q.id] === "number")) {
            setActiveIdx((i) => i + 1);
          } else if (allAnswered) {
            void handleSubmit();
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIdx, activeTask, allAnswered, focusedQIdx, handleSubmit, selected, submitted, tasks.length]);

  if (!activeTask) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <button type="button" onClick={onBack} className="text-sm font-semibold underline">
          Back to Topic
        </button>
        <p className="mt-4 text-sm text-slate-500">No reading tasks found for this tier.</p>
      </div>
    );
  }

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
          Lesen (Reading) • {tier.toUpperCase()} • {tasks.length} Tasks • ≥ {PASS_THRESHOLD}%
        </span>
      </div>

      {/* Task Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {tasks.map((t, idx) => {
            const answered = t.questions.every((q) => typeof selected[q.id] === "number");
            const isCurrent = idx === activeIdx;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  isCurrent
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : answered
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                <span>Question {idx + 1} of {tasks.length}</span>
                {answered && <CheckCircle2 className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Shortcuts: 1–4 Answer • ←/→ Switch Task • Enter Next/Submit
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Reading Passage */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <BookOpen className="h-3.5 w-3.5" />
            <span>{activeTask.formatLabel}</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {activeTask.title}
          </h1>
          <div className="mt-4 space-y-4 whitespace-pre-line text-base leading-relaxed text-slate-800 dark:text-slate-200">
            {activeTask.passage}
          </div>
        </article>

        {/* Questions */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Task {activeIdx + 1} Comprehension
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Complete all {tasks.length} reading tasks in this tier, then submit.
            </p>

            <div className="mt-4 space-y-5">
              {activeTask.questions.map((q, qIdx) => {
                const userChoice = selected[q.id];
                const isCorrect = submitted && userChoice === q.correctIndex;
                const isFocused = !submitted && qIdx === focusedQIdx;

                return (
                  <div
                    key={q.id}
                    onClick={() => setFocusedQIdx(qIdx)}
                    className={`rounded-2xl border p-4 transition ${
                      isFocused
                        ? "border-indigo-400 bg-indigo-50/30 dark:border-indigo-600 dark:bg-indigo-950/20"
                        : "border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span>Item {qIdx + 1}</span>
                      {isFocused && (
                        <span className="text-indigo-600 dark:text-indigo-400">
                          Active (Keys 1–4)
                        </span>
                      )}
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
                            onClick={() => {
                              setFocusedQIdx(qIdx);
                              setSelected((prev) => ({ ...prev, [q.id]: optIdx }));
                            }}
                            className={`flex w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${style}`}
                          >
                            {isFocused && (
                              <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                                {optIdx + 1}
                              </kbd>
                            )}
                            <span>{opt}</span>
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
                        <ExplanationToggle enableShortcutKey={false} className="mt-2.5">
                          <p>{q.explanation}</p>
                          {q.evidenceQuote && (
                            <p className="mt-1.5 italic opacity-85">
                              Text evidence: "{q.evidenceQuote}"
                            </p>
                          )}
                        </ExplanationToggle>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              {activeIdx < tasks.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => Math.min(tasks.length - 1, i + 1))}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Next Question ({activeIdx + 2}/{tasks.length}) →
                </button>
              )}

              {!submitted && (
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={() => void handleSubmit()}
                  className="ml-auto rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Submit All {tasks.length} Questions
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
