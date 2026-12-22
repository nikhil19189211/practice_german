import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Circle, PenTool, Volume2 } from "lucide-react";
import { evaluateWriting, type RubricEvaluation } from "../../shared/grading.ts";
import {
  PASS_THRESHOLD,
  type DifficultyTier,
  type MissedItemInput,
  type TopicContent,
} from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";
import { GermanKeypad } from "./GermanKeypad.tsx";
import { RunnerShell, TaskSwitcher } from "./RunnerShell.tsx";

interface WritingRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

export function WritingRunner({
  topic,
  tier,
  onBack,
  onComplete,
}: WritingRunnerProps) {
  const tasks = topic.writing?.[tier] ?? [];
  const [activeIdx, setActiveIdx] = useState(0);
  const [mobilePane, setMobilePane] = useState<"prompt" | "editor">("prompt");
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [rubricResults, setRubricResults] = useState<Record<string, RubricEvaluation> | null>(
    null
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const task = tasks[activeIdx];
  const currentText = task ? texts[task.id] ?? "" : "";
  const liveEval = useMemo(
    () => (task ? evaluateWriting(currentText, task) : null),
    [currentText, task]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (tasks.length <= 1) return;
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(tasks.length - 1, i + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tasks.length]);

  if (!task || !liveEval) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6">
        <button type="button" onClick={onBack} className="text-sm font-semibold underline">
          Back to Topic
        </button>
        <p className="mt-4 text-sm text-muted-foreground">No writing tasks found for this tier.</p>
      </div>
    );
  }

  const allWritten =
    tasks.length > 0 && tasks.every((t) => (texts[t.id] ?? "").trim().length > 0);

  const handleSubmit = async () => {
    const evalMap: Record<string, RubricEvaluation> = {};
    const missed: MissedItemInput[] = [];
    let scoreSum = 0;

    for (const t of tasks) {
      const res = evaluateWriting(texts[t.id] ?? "", t);
      evalMap[t.id] = res;
      scoreSum += res.score;
      if (res.score < PASS_THRESHOLD) {
        missed.push({
          itemKey: `${topic.id}:writing:${tier}:${t.id}`,
          promptText: `${t.formatLabel}: ${t.scenarioEn}`,
          expectedAnswer: t.modelAnswerDe,
        });
      }
    }

    setRubricResults(evalMap);
    const avgScore = Math.round(scoreSum / Math.max(1, tasks.length));
    await onComplete(avgScore, missed);
  };

  const activeResult = rubricResults?.[task.id] ?? null;

  return (
    <RunnerShell
      maxWidth="5xl"
      onBack={onBack}
      badgeText={`Schreiben (Writing) • ${tier.toUpperCase()} • ${tasks.length} Tasks • ≥ ${PASS_THRESHOLD}%`}
    >
      <TaskSwitcher
        items={tasks.map((t, idx) => ({
          id: t.id,
          label: `Task ${idx + 1} of ${tasks.length}`,
          done: (texts[t.id] ?? "").trim().length > 0,
        }))}
        activeIdx={activeIdx}
        onSelect={setActiveIdx}
      />

      {/* Mobile <1024px Prompt / Editor Toggle */}
      <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted p-0.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("prompt")}
          className={`min-h-10 rounded text-xs font-medium transition ${
            mobilePane === "prompt" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
          }`}
        >
          1. Prompt
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("editor")}
          className={`min-h-10 rounded text-xs font-medium transition ${
            mobilePane === "editor" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
          }`}
        >
          2. Write
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Prompt & Checklist */}
        <div
          className={`min-w-0 space-y-3 lg:col-span-5 lg:block ${
            mobilePane === "prompt" ? "block" : "hidden"
          }`}
        >
          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
            <div className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
              <PenTool className="h-3 w-3 text-accent-bar" aria-hidden="true" />
              <span>{task.formatLabel}</span>
            </div>
            <h1 className="mt-2 font-heading text-sm font-semibold text-foreground sm:text-base">
              {task.scenarioEn}
            </h1>
            <p className="mt-2 whitespace-pre-line rounded-md bg-muted/60 p-2.5 text-xs leading-relaxed text-foreground sm:text-[13px]">
              {task.promptDe}
            </p>

            <div className="mt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Inhaltspunkte (Live)
              </div>
              <ul className="mt-1.5 space-y-1.5">
                {task.requiredPoints.map((pt) => {
                  const hit = liveEval.matchedPoints.includes(pt.labelEn);
                  return (
                    <li
                      key={pt.id}
                      className={`flex items-start gap-1.5 text-xs ${
                        hit ? "font-medium text-on-accent-soft" : "text-muted-foreground"
                      }`}
                    >
                      {hit ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-bar" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{pt.labelEn}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-3 border-t border-border pt-2.5">
              <div className="text-[11px] font-medium text-muted-foreground">Connectors:</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {task.targetConnectors.map((c) => {
                  const used = liveEval.connectorsFound.includes(c);
                  return (
                    <span
                      key={c}
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-medium ${
                        used
                          ? "bg-accent-soft text-on-accent-soft"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c}
                    </span>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobilePane("editor")}
              className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-on-primary lg:hidden"
            >
              Write Response →
            </button>
          </div>
        </div>

        {/* Editor & Rubric Feedback */}
        <div
          className={`min-w-0 space-y-3 lg:col-span-7 lg:block ${
            mobilePane === "editor" ? "block" : "hidden"
          }`}
        >
          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="writing-response"
                className="text-xs font-medium text-foreground"
              >
                German Response
              </label>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  liveEval.wordCount >= task.minWords
                    ? "text-on-accent-soft"
                    : "text-muted-foreground"
                }`}
              >
                {liveEval.wordCount} / {task.minWords}–{task.maxWords} words
              </span>
            </div>

            <textarea
              id="writing-response"
              ref={textareaRef}
              rows={5}
              disabled={Boolean(rubricResults)}
              value={currentText}
              onChange={(e) =>
                setTexts((prev) => ({ ...prev, [task.id]: e.target.value }))
              }
              placeholder="Schreiben Sie hier Ihre deutsche Antwort..."
              className="min-h-28 w-full rounded-md border border-border bg-card p-3 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-80 sm:min-h-40 sm:text-sm"
            />

            <div className="mt-2.5 rounded-md border border-border bg-muted/50 px-2.5 py-2">
              <GermanKeypad
                inputRef={textareaRef}
                disabled={Boolean(rubricResults)}
                value={currentText}
                onChange={(val) =>
                  setTexts((prev) => ({ ...prev, [task.id]: val }))
                }
              />
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              {activeIdx < tasks.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => Math.min(tasks.length - 1, i + 1))}
                  className="min-h-10 w-full rounded-md border border-border bg-muted px-3 text-xs font-medium text-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto"
                >
                  Next ({activeIdx + 2}/{tasks.length}) →
                </button>
              )}

              {!rubricResults && (
                <button
                  type="button"
                  disabled={!allWritten}
                  onClick={() => void handleSubmit()}
                  className="min-h-10 w-full rounded-md bg-primary px-4 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:ml-auto sm:h-9 sm:min-h-0 sm:w-auto"
                >
                  Evaluate All {tasks.length} Tasks
                </button>
              )}
            </div>
          </div>

          {activeResult && (
            <div
              aria-live="polite"
              className="space-y-2.5 rounded-lg border border-border bg-card p-3.5"
            >
              <h2 className="font-heading text-sm font-semibold text-foreground">
                Task {activeIdx + 1} Score: {activeResult.score}%
              </h2>
              <ExplanationToggle
                key={task.id}
                label="See Explanation & Model"
                hideLabel="Hide Explanation"
              >
                <ul className="list-disc space-y-1 pl-4 text-xs text-foreground">
                  {activeResult.feedback.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>

                <div className="mt-3 rounded-md border border-border bg-muted/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Model Answer (Musterlösung)
                    </span>
                    <button
                      type="button"
                      onClick={() => void speakGermanText(task.modelAnswerDe)}
                      className="inline-flex min-h-8 items-center gap-1 rounded border border-border bg-card px-2 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Listen</span>
                    </button>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-foreground sm:text-[13px]">
                    {task.modelAnswerDe}
                  </p>
                </div>
              </ExplanationToggle>
            </div>
          )}
        </div>
      </div>
    </RunnerShell>
  );
}
