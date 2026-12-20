import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Headphones,
  Play,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  PASS_THRESHOLD,
  type DifficultyTier,
  type MissedItemInput,
  type TopicContent,
} from "../../shared/types.ts";
import {
  getSpeechCapabilities,
  playGermanDialogue,
  stopGermanSpeech,
  type DialoguePlaybackController,
} from "../utils/speech.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";

interface ListeningRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

export function ListeningRunner({
  topic,
  tier,
  onBack,
  onComplete,
}: ListeningRunnerProps) {
  const tasks = topic.listening?.[tier] ?? [];
  const caps = getSpeechCapabilities();

  const [activeIdx, setActiveIdx] = useState(0);
  const [focusedQIdx, setFocusedQIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const [playsByTask, setPlaysByTask] = useState<Record<string, number>>({});
  const [rate, setRate] = useState<0.8 | 1.0>(1.0);
  const [examMode, setExamMode] = useState(false);
  const [showTranscript, setShowTranscript] = useState(!caps.hasSynthesis);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const controllerRef = useRef<DialoguePlaybackController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.stop();
      stopGermanSpeech();
    };
  }, []);

  useEffect(() => {
    setFocusedQIdx(0);
  }, [activeIdx]);

  const task = tasks[activeIdx];
  const allQuestions = tasks.flatMap((t) => t.questions);
  const allAnswered =
    allQuestions.length > 0 &&
    allQuestions.every((q) => typeof selected[q.id] === "number");

  const switchClip = useCallback((idx: number) => {
    controllerRef.current?.stop();
    stopGermanSpeech();
    setIsPlaying(false);
    setActiveLineIdx(-1);
    setActiveIdx(idx);
  }, []);

  const playsUsed = task ? playsByTask[task.id] ?? 0 : 0;
  const replaysRemaining = task ? Math.max(0, task.maxReplays - playsUsed) : 0;
  const playBlocked = Boolean(task && examMode && replaysRemaining <= 0 && !submitted);

  const handleTogglePlay = useCallback(() => {
    if (!task) return;
    if (isPlaying) {
      controllerRef.current?.stop();
      setIsPlaying(false);
      setActiveLineIdx(-1);
      return;
    }
    if (playBlocked) return;

    setPlaysByTask((prev) => ({ ...prev, [task.id]: (prev[task.id] ?? 0) + 1 }));
    setIsPlaying(true);
    controllerRef.current = playGermanDialogue(task.dialogue, {
      rate,
      onLineStart: (idx) => setActiveLineIdx(idx),
      onComplete: () => {
        setIsPlaying(false);
        setActiveLineIdx(-1);
      },
    });
  }, [isPlaying, playBlocked, rate, task]);

  const handleSubmit = useCallback(async () => {
    controllerRef.current?.stop();
    setIsPlaying(false);
    setActiveLineIdx(-1);
    setShowTranscript(true);

    let correct = 0;
    const missed: MissedItemInput[] = [];
    for (const t of tasks) {
      for (const q of t.questions) {
        if (selected[q.id] === q.correctIndex) {
          correct += 1;
        } else {
          missed.push({
            itemKey: `${topic.id}:listening:${tier}:${q.id}`,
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
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (e.key.toLowerCase() === "l") {
        e.preventDefault();
        handleTogglePlay();
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        switchClip(Math.max(0, activeIdx - 1));
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        switchClip(Math.min(tasks.length - 1, activeIdx + 1));
        return;
      }

      if (!submitted) {
        const optIdx = ["1", "2", "3", "4"].indexOf(e.key);
        const qList = task.questions;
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
            switchClip(activeIdx + 1);
          } else if (allAnswered) {
            void handleSubmit();
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeIdx,
    allAnswered,
    focusedQIdx,
    handleSubmit,
    handleTogglePlay,
    selected,
    submitted,
    switchClip,
    task,
    tasks.length,
  ]);

  if (!task) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <button type="button" onClick={onBack} className="text-sm font-semibold underline">
          Back to Topic
        </button>
        <p className="mt-4 text-sm text-slate-500">No listening tasks found for this tier.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            controllerRef.current?.stop();
            onBack();
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Topic</span>
        </button>

        <span className="rounded-xl bg-slate-200 px-3 py-1.5 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
          Hören (Listening) • {tier.toUpperCase()} • {tasks.length} Clips • ≥ {PASS_THRESHOLD}%
        </span>
      </div>

      {/* Clip Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {tasks.map((t, idx) => {
            const answered = t.questions.every((q) => typeof selected[q.id] === "number");
            const isCurrent = idx === activeIdx;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchClip(idx)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  isCurrent
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : answered
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                <span>Clip {idx + 1} of {tasks.length}</span>
                {answered && <CheckCircle2 className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Shortcuts: L Play/Stop • 1–4 Answer • ←/→ Switch Clip • Enter Next/Submit
        </span>
      </div>

      {/* Audio Studio Card */}
      <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-slate-900 to-indigo-950 p-6 text-white shadow-md dark:border-indigo-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Headphones className="h-3.5 w-3.5" />
              <span>{task.formatLabel}</span>
            </div>
            <h1 className="mt-2.5 text-xl font-bold">{task.title}</h1>
            <p className="mt-1 text-xs text-indigo-200/90 sm:text-sm">{task.contextEn}</p>
          </div>

          <label className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={examMode}
              onChange={(e) => setExamMode(e.target.checked)}
              className="rounded accent-emerald-500"
            />
            <span>Goethe Replay Cap ({task.maxReplays}×)</span>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={playBlocked}
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPlaying ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            <span>
              {isPlaying
                ? "Stop Audio"
                : playBlocked
                  ? "Replay Limit Reached"
                  : playsUsed > 0
                    ? "Replay Audio"
                    : "Play German Audio"}
            </span>
            <kbd className="rounded bg-slate-950/15 px-1.5 py-0.5 font-mono text-[10px]">L</kbd>
          </button>

          <div className="flex rounded-xl bg-white/10 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRate(0.8)}
              className={`rounded-lg px-2.5 py-1.5 ${
                rate === 0.8 ? "bg-white text-slate-900" : "text-indigo-200"
              }`}
            >
              0.8× Slow
            </button>
            <button
              type="button"
              onClick={() => setRate(1.0)}
              className={`rounded-lg px-2.5 py-1.5 ${
                rate === 1.0 ? "bg-white text-slate-900" : "text-indigo-200"
              }`}
            >
              1.0× Exam
            </button>
          </div>

          <span className="font-mono text-xs text-indigo-200">
            Plays: {playsUsed}
            {examMode ? ` / ${task.maxReplays}` : ""}
          </span>

          <button
            type="button"
            onClick={() => setShowTranscript((s) => !s)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>{showTranscript ? "Hide Transcript" : "Show Transcript"}</span>
          </button>
        </div>

        {isPlaying && activeLineIdx >= 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-medium text-emerald-300">
            <Volume2 className="h-4 w-4 animate-pulse" />
            <span>
              Speaking ({activeLineIdx + 1}/{task.dialogue.length}):{" "}
              <strong>{task.dialogue[activeLineIdx]?.speaker}</strong>
            </span>
          </div>
        )}
      </div>

      {showTranscript && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Audio Transcript (DE / EN)
          </h2>
          <div className="mt-3 space-y-3">
            {task.dialogue.map((line, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-3 text-sm transition ${
                  activeLineIdx === idx
                    ? "border-indigo-400 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40"
                    : "border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50"
                }`}
              >
                <div className="text-xs font-bold text-indigo-700 dark:text-indigo-400">
                  {line.speaker}
                </div>
                <div className="mt-0.5 font-medium text-slate-900 dark:text-white">
                  {line.lineDe}
                </div>
                {submitted && (
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {line.lineEn}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Listening Questions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Clip {activeIdx + 1} Comprehension
        </h2>

        <div className="mt-4 space-y-5">
          {task.questions.map((q, qIdx) => {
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
                    : "border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/50"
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
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{q.prompt}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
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
                        className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${style}`}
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
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>{isCorrect ? "Richtig!" : "Falsch"}</span>
                    </div>
                    <ExplanationToggle enableShortcutKey={false} className="mt-2.5">
                      <p>{q.explanation}</p>
                    </ExplanationToggle>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          {activeIdx < tasks.length - 1 && (
            <button
              type="button"
              onClick={() => switchClip(Math.min(tasks.length - 1, activeIdx + 1))}
              className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Next Clip ({activeIdx + 2}/{tasks.length}) →
            </button>
          )}

          {!submitted && (
            <button
              type="button"
              disabled={!allAnswered}
              onClick={() => void handleSubmit()}
              className="ml-auto rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Submit All {tasks.length} Clips
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
