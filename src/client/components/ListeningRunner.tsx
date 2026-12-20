import { useCallback, useEffect, useRef, useState } from "react";
import {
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
import { RunnerShell, TaskSwitcher } from "./RunnerShell.tsx";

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
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6">
        <button type="button" onClick={onBack} className="text-sm font-semibold underline">
          Back to Topic
        </button>
        <p className="mt-4 text-sm text-muted-foreground">No listening tasks found for this tier.</p>
      </div>
    );
  }

  return (
    <RunnerShell
      maxWidth="4xl"
      onBack={() => {
        controllerRef.current?.stop();
        onBack();
      }}
      badgeText={`Hören (Listening) • ${tier.toUpperCase()} • ${tasks.length} Clips • ≥ ${PASS_THRESHOLD}%`}
    >
      <TaskSwitcher
        items={tasks.map((t, idx) => ({
          id: t.id,
          label: `Clip ${idx + 1} of ${tasks.length}`,
          done: t.questions.every((q) => typeof selected[q.id] === "number"),
        }))}
        activeIdx={activeIdx}
        onSelect={switchClip}
        shortcutHint="Shortcuts: L Play/Stop • 1–4 Answer • ←/→ Switch Clip • Enter Next/Submit"
      />

      {/* Audio Studio Card */}
      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
              <Headphones className="h-3 w-3 text-accent-bar" aria-hidden="true" />
              <span>{task.formatLabel}</span>
            </div>
            <h1 className="mt-1.5 font-heading text-base font-semibold text-foreground sm:text-lg">
              {task.title}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">{task.contextEn}</p>
          </div>

          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-muted/50 px-2.5 text-xs font-medium text-foreground sm:h-8 sm:min-h-0">
            <input
              type="checkbox"
              checked={examMode}
              onChange={(e) => setExamMode(e.target.checked)}
              className="rounded accent-accent-bar"
            />
            <span>Replay Cap ({task.maxReplays}×)</span>
          </label>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={playBlocked}
            onClick={handleTogglePlay}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3.5 text-xs font-medium text-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:h-9 sm:min-h-0 sm:w-auto"
          >
            {isPlaying ? (
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            )}
            <span>
              {isPlaying
                ? "Stop"
                : playBlocked
                  ? "Limit Reached"
                  : playsUsed > 0
                    ? "Replay"
                    : "Play Audio"}
            </span>
            <kbd className="hidden rounded bg-white/15 px-1 font-mono text-[10px] md:inline-block">
              L
            </kbd>
          </button>

          <div className="flex rounded-md border border-border bg-muted p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setRate(0.8)}
              className={`min-h-8 rounded px-2 text-[11px] transition sm:h-7 sm:min-h-0 ${
                rate === 0.8 ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
              }`}
            >
              0.8×
            </button>
            <button
              type="button"
              onClick={() => setRate(1.0)}
              className={`min-h-8 rounded px-2 text-[11px] transition sm:h-7 sm:min-h-0 ${
                rate === 1.0 ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
              }`}
            >
              1.0×
            </button>
          </div>

          <span className="font-mono text-[11px] text-muted-foreground">
            Plays: {playsUsed}
            {examMode ? `/${task.maxReplays}` : ""}
          </span>

          <button
            type="button"
            onClick={() => setShowTranscript((s) => !s)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:ml-auto sm:h-8 sm:min-h-0"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showTranscript ? "Hide Transcript" : "Transcript"}</span>
          </button>
        </div>

        {isPlaying && activeLineIdx >= 0 && (
          <div
            aria-live="polite"
            className="mt-3 flex items-center gap-2 rounded-md border border-accent/30 bg-accent-soft px-3 py-1.5 text-xs font-medium text-on-accent-soft"
          >
            <Volume2 className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
            <span>
              Speaking ({activeLineIdx + 1}/{task.dialogue.length}):{" "}
              <strong>{task.dialogue[activeLineIdx]?.speaker}</strong>
            </span>
          </div>
        )}
      </div>

      {showTranscript && (
        <div className="rounded-lg border border-border bg-card p-3.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Transcript (DE / EN)
          </h2>
          <div className="mt-2 space-y-2">
            {task.dialogue.map((line, idx) => (
              <div
                key={idx}
                className={`rounded-md border p-2.5 text-xs transition ${
                  activeLineIdx === idx
                    ? "border-accent-bar bg-accent-soft/50"
                    : "border-border bg-muted/30"
                }`}
              >
                <div className="font-semibold text-on-accent-soft">{line.speaker}</div>
                <div className="mt-0.5 text-foreground">{line.lineDe}</div>
                {submitted && (
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{line.lineEn}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Listening Questions */}
      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <h2 className="font-heading text-sm font-semibold text-foreground">
          Clip {activeIdx + 1} Comprehension
        </h2>

        <div className="mt-3 space-y-3">
          {task.questions.map((q, qIdx) => {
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
                    <span className="hidden text-on-accent-soft md:inline">Keys 1–4</span>
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold text-foreground sm:text-sm">{q.prompt}</p>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const chosen = userChoice === optIdx;
                    const correct = optIdx === q.correctIndex;

                    let style =
                      "border-border bg-card text-foreground hover:border-foreground/30";
                    if (!submitted && chosen) {
                      style =
                        "border-accent-bar bg-accent-soft/60 text-foreground ring-1 ring-accent-bar";
                    } else if (submitted && correct) {
                      style = "border-accent bg-accent-soft text-on-accent-soft";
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
                        className={`flex min-h-10 items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9 ${style}`}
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
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{isCorrect ? "Richtig!" : "Falsch"}</span>
                    </div>
                    <ExplanationToggle enableShortcutKey={false} className="mt-2">
                      <p>{q.explanation}</p>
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
              onClick={() => switchClip(Math.min(tasks.length - 1, activeIdx + 1))}
              className="min-h-10 w-full rounded-md border border-border bg-muted px-3 text-xs font-medium text-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto"
            >
              Next Clip ({activeIdx + 2}/{tasks.length}) →
            </button>
          )}

          {!submitted && (
            <button
              type="button"
              disabled={!allAnswered}
              onClick={() => void handleSubmit()}
              className="min-h-10 w-full rounded-md bg-primary px-4 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:ml-auto sm:h-9 sm:min-h-0 sm:w-auto"
            >
              Submit All {tasks.length} Clips
            </button>
          )}
        </div>
      </div>
    </RunnerShell>
  );
}
