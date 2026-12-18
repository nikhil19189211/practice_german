import { useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, PenTool, Volume2 } from "lucide-react";
import { evaluateWriting, type RubricEvaluation } from "../../shared/grading.ts";
import { PASS_THRESHOLD, type DifficultyTier, type MissedItemInput, type TopicContent } from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { GermanKeypad } from "./GermanKeypad.tsx";

interface WritingRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

export function WritingRunner({ topic, tier, onBack, onComplete }: WritingRunnerProps) {
  const task = topic.writing[tier];
  const [text, setText] = useState("");
  const [rubricResult, setRubricResult] = useState<RubricEvaluation | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const liveEval = useMemo(() => evaluateWriting(text, task), [text, task]);

  const handleSubmit = async () => {
    const result = evaluateWriting(text, task);
    setRubricResult(result);
    const missed: MissedItemInput[] =
      result.score < PASS_THRESHOLD
        ? [
            {
              itemKey: `${topic.id}:writing:${tier}`,
              promptText: `${task.formatLabel}: ${task.scenarioEn}`,
              expectedAnswer: task.modelAnswerDe,
            },
          ]
        : [];
    await onComplete(result.score, missed);
  };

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
          Schreiben (Writing) • {tier.toUpperCase()} • ≥ {PASS_THRESHOLD}%
        </span>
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
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <GermanKeypad
                inputRef={textareaRef}
                disabled={Boolean(rubricResult)}
                value={text}
                onChange={setText}
              />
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
              rows={10}
              disabled={Boolean(rubricResult)}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Schreiben Sie hier Ihre deutsche Antwort..."
              className="w-full rounded-2xl border border-slate-300 bg-white p-4 text-sm leading-relaxed outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />

            {!rubricResult && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={text.trim().length === 0}
                  onClick={() => void handleSubmit()}
                  className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Evaluate Writing Rubric
                </button>
              </div>
            )}
          </div>

          {rubricResult && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Goethe Writing Rubric Feedback ({rubricResult.score}%)
              </h2>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300 sm:text-sm">
                {rubricResult.feedback.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
