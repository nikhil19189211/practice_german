import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, PenTool, Volume2 } from "lucide-react";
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
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <button type="button" onClick={onBack} className="text-sm font-semibold underline">
          Back to Topic
        </button>
        <p className="mt-4 text-sm text-slate-500">No writing tasks found for this tier.</p>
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
    <div className="mx-auto max-w-5xl space-y-6">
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
          Schreiben (Writing) • {tier.toUpperCase()} • {tasks.length} Tasks • ≥ {PASS_THRESHOLD}%
        </span>
      </div>

      {/* Task Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {tasks.map((t, idx) => {
          const filled = (texts[t.id] ?? "").trim().length > 0;
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                isCurrent
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : filled
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              <span>Task {idx + 1} of {tasks.length}</span>
              {filled && <CheckCircle2 className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Prompt & Checklist */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <PenTool className="h-3.5 w-3.5" />
              <span>{task.formatLabel}</span>
            </div>
            <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              {task.scenarioEn}
            </h1>
            <p className="mt-2 whitespace-pre-line rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800 dark:bg-slate-950 dark:text-slate-200">
              {task.promptDe}
            </p>

            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Required Inhaltspunkte (Live Check)
              </div>
              <ul className="mt-2 space-y-2">
                {task.requiredPoints.map((pt) => {
                  const hit = liveEval.matchedPoints.includes(pt.labelEn);
                  return (
                    <li
                      key={pt.id}
                      className={`flex items-start gap-2 text-xs font-medium ${
                        hit
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {hit ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <span>{pt.labelEn}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">
                Helpful German Connectors:
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {task.targetConnectors.map((c) => {
                  const used = liveEval.connectorsFound.includes(c);
                  return (
                    <span
                      key={c}
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                        used
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {c}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Editor & Rubric Feedback */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                German Response
              </span>
              <span
                className={`font-mono text-xs font-bold ${
                  liveEval.wordCount >= task.minWords
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-500"
                }`}
              >
                {liveEval.wordCount} / {task.minWords}–{task.maxWords} words
              </span>
            </div>

            <textarea
              ref={textareaRef}
              rows={9}
              disabled={Boolean(rubricResults)}
              value={currentText}
              onChange={(e) =>
                setTexts((prev) => ({ ...prev, [task.id]: e.target.value }))
              }
              placeholder="Schreiben Sie hier Ihre deutsche Antwort..."
              className="w-full rounded-2xl border border-slate-300 bg-white p-4 text-sm leading-relaxed outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
              <GermanKeypad
                inputRef={textareaRef}
                disabled={Boolean(rubricResults)}
                value={currentText}
                onChange={(val) =>
                  setTexts((prev) => ({ ...prev, [task.id]: val }))
                }
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              {activeIdx < tasks.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => Math.min(tasks.length - 1, i + 1))}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Next Task ({activeIdx + 2}/{tasks.length}) →
                </button>
              )}

              {!rubricResults && (
                <button
                  type="button"
                  disabled={!allWritten}
                  onClick={() => void handleSubmit()}
                  className="ml-auto rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Evaluate All {tasks.length} Writing Tasks
                </button>
              )}
            </div>
          </div>

          {activeResult && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Task {activeIdx + 1} Rubric Score: {activeResult.score}%
              </h2>
              <ExplanationToggle
                key={task.id}
                label="See Explanation & Model Answer"
                hideLabel="Hide Explanation"
              >
                <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300 sm:text-sm">
                  {activeResult.feedback.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>

                <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                      Goethe Model Answer (Musterlösung)
                    </span>
                    <button
                      type="button"
                      onClick={() => void speakGermanText(task.modelAnswerDe)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-xs dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Listen</span>
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {task.modelAnswerDe}
                  </p>
                </div>
              </ExplanationToggle>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
