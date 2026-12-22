import { useCallback, useEffect, useState } from "react";
import { BookOpen, CheckCircle2, XCircle } from "lucide-react";
import {
  PASS_THRESHOLD,
  type DifficultyTier,
  type MissedItemInput,
  type TopicContent,
} from "../../shared/types.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";
import { RunnerShell, TaskSwitcher } from "./RunnerShell.tsx";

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
  const [mobilePane, setMobilePane] = useState<"passage" | "questions">("passage");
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
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6">
        <button type="button" onClick={onBack} className="text-sm font-semibold underline">
          Back to Topic
        </button>
        <p className="mt-4 text-sm text-muted-foreground">No reading tasks found for this tier.</p>
      </div>
    );
  }

  return (
    <RunnerShell
      maxWidth="6xl"
      onBack={onBack}
      badgeText={`Lesen (Reading) • ${tier.toUpperCase()} • ${tasks.length} Tasks • ≥ ${PASS_THRESHOLD}%`}
    >
      <TaskSwitcher
        items={tasks.map((t, idx) => ({
          id: t.id,
          label: `Question ${idx + 1} of ${tasks.length}`,
          done: t.questions.every((q) => typeof selected[q.id] === "number"),
        }))}
        activeIdx={activeIdx}
        onSelect={setActiveIdx}
        shortcutHint="Shortcuts: 1–4 Answer • ←/→ Switch Task • Enter Next/Submit"
      />

      {/* Mobile <1024px Passage/Questions Toggle */}
      <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted p-0.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("passage")}
          className={`min-h-10 rounded text-xs font-medium transition ${
            mobilePane === "passage" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
          }`}
        >
          1. Passage
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("questions")}
          className={`min-h-10 rounded text-xs font-medium transition ${
            mobilePane === "questions" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
          }`}
        >
          2. Questions ({activeTask.questions.length})
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Reading Passage */}
        <article
          className={`min-w-0 rounded-lg border border-border bg-card p-3.5 sm:p-4 lg:col-span-7 lg:block ${
            mobilePane === "passage" ? "block" : "hidden"
          }`}
        >
          <div className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
            <BookOpen className="h-3 w-3 text-accent-bar" aria-hidden="true" />
            <span>{activeTask.formatLabel}</span>
          </div>
          <h1 className="mt-2 font-heading text-base font-semibold text-foreground sm:text-lg">
            {activeTask.title}
          </h1>
          <div className="mt-2.5 max-w-[62ch] space-y-3 whitespace-pre-line text-[13px] leading-relaxed text-foreground sm:text-sm">
            {activeTask.passage}
          </div>

          <button
            type="button"
            onClick={() => setMobilePane("questions")}
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-on-primary lg:hidden"
          >
            Answer Questions →
          </button>
        </article>

        {/* Questions */}
        <div
          className={`min-w-0 space-y-3 lg:col-span-5 lg:block ${
            mobilePane === "questions" ? "block" : "hidden"
          }`}
        >
          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Task {activeIdx + 1} Comprehension
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Complete all {tasks.length} tasks, then submit.
            </p>

            <div className="mt-3 space-y-3">
              {activeTask.questions.map((q, qIdx) => {
                const userChoice = selected[q.id];
                const isCorrect = submitted && userChoice === q.correctIndex;
                const isFocused = !submitted && qIdx === focusedQIdx;

                return (
                  <fieldset
                    key={q.id}
                    onFocusCapture={() => setFocusedQIdx(qIdx)}
                    className={`rounded-md border p-3 transition ${
                      isFocused
                        ? "border-accent-bar bg-muted/30"
                        : "border-border bg-muted/20"
                    }`}
                  >
                    <legend className="sr-only">{q.prompt}</legend>
                    <div className="flex items-center justify-between text-[10px] font-medium text-muted-foreground">
                      <span className="font-mono">Item {qIdx + 1}</span>
                      {isFocused && (
                        <span className="hidden text-on-accent-soft md:inline">
                          Keys 1–4
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-foreground sm:text-sm">
                      {q.prompt}
                    </p>

                    <div className="mt-2 space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const chosen = userChoice === optIdx;
                        const correct = optIdx === q.correctIndex;

                        let style =
                          "border-border bg-card text-foreground hover:border-foreground/30";
                        if (!submitted && chosen) {
                          style =
                            "border-accent-bar bg-accent-soft/60 text-foreground ring-1 ring-accent-bar";
                        } else if (submitted && correct) {
                          style =
                            "border-accent bg-accent-soft text-on-accent-soft";
                        } else if (submitted && chosen && !correct) {
                          style =
                            "border-destructive bg-destructive-soft text-on-destructive-soft";
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            aria-pressed={chosen}
                            disabled={submitted}
                            onClick={() => {
                              setFocusedQIdx(qIdx);
                              setSelected((prev) => ({ ...prev, [q.id]: optIdx }));
                            }}
                            className={`flex min-h-10 w-full items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9 ${style}`}
                          >
                            {isFocused && (
                              <kbd className="hidden rounded bg-muted px-1 py-0.2 font-mono text-[10px] font-semibold text-muted-foreground md:inline-block">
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
                        aria-live="polite"
                        className={`mt-2.5 rounded-md p-2 text-xs ${
                          isCorrect
                            ? "bg-accent-soft text-on-accent-soft"
                            : "bg-destructive-soft text-on-destructive-soft"
                        }`}
                      >
                        <div className="flex items-center gap-1 font-semibold">
                          {isCorrect ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isCorrect ? "Richtig!" : "Falsch"}</span>
                        </div>
                        <ExplanationToggle enableShortcutKey={false} className="mt-2">
                          <p>{q.explanation}</p>
                          {q.evidenceQuote && (
                            <p className="mt-1 italic opacity-85">
                              Text evidence: "{q.evidenceQuote}"
                            </p>
                          )}
                        </ExplanationToggle>
                      </div>
                    )}
                  </fieldset>
                );
              })}
            </div>

            <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              {activeIdx < tasks.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => Math.min(tasks.length - 1, i + 1))}
                  className="min-h-10 w-full rounded-md border border-border bg-muted px-3 text-xs font-medium text-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto"
                >
                  Next ({activeIdx + 2}/{tasks.length}) →
                </button>
              )}

              {!submitted && (
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={() => void handleSubmit()}
                  className="min-h-10 w-full rounded-md bg-primary px-4 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:ml-auto sm:h-9 sm:min-h-0 sm:w-auto"
                >
                  Submit All {tasks.length} Tasks
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </RunnerShell>
  );
}
