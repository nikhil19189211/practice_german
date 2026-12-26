import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Mic,
  MicOff,
  Square,
  Volume2,
} from "lucide-react";
import { evaluateSpeaking, type RubricEvaluation } from "../../shared/grading.ts";
import {
  PASS_THRESHOLD,
  type DifficultyTier,
  type ModuleSubmissionInput,
  type TopicContent,
} from "../../shared/types.ts";
import {
  createGermanSpeechRecognizer,
  getSpeechCapabilities,
  speakGermanText,
  stopGermanSpeech,
} from "../utils/speech.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";
import { GermanKeypad } from "./GermanKeypad.tsx";
import { RunnerShell, TaskSwitcher } from "./RunnerShell.tsx";

interface SpeakingRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (submission: ModuleSubmissionInput) => Promise<void>;
}

export function SpeakingRunner({
  topic,
  tier,
  onBack,
  onComplete,
}: SpeakingRunnerProps) {
  const tasks = topic.speaking?.[tier] ?? [];
  const caps = getSpeechCapabilities();

  const [activeIdx, setActiveIdx] = useState(0);
  const [mobilePane, setMobilePane] = useState<"prompt" | "recorder">("prompt");
  const [transcripts, setTranscripts] = useState<Record<string, string>>({});
  const [interim, setInterim] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [micError, setMicError] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, RubricEvaluation> | null>(null);

  const recognizerRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioUrlsRef = useRef<Record<string, string>>({});
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const task = tasks[activeIdx];

  useEffect(() => {
    audioUrlsRef.current = audioUrls;
  }, [audioUrls]);

  useEffect(() => {
    return () => {
      recognizerRef.current?.stop();
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      Object.values(audioUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
      stopGermanSpeech();
    };
  }, []);

  const currentTranscript = task ? transcripts[task.id] ?? "" : "";
  const combinedText = `${currentTranscript} ${interim}`.trim();
  const deferredText = useDeferredValue(combinedText);
  const liveEval = useMemo(
    () => (task ? evaluateSpeaking(deferredText, task) : null),
    [deferredText, task]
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
        <p className="mt-4 text-sm text-muted-foreground">No speaking tasks found for this tier.</p>
      </div>
    );
  }

  const stopSpeaking = () => {
    setIsRecording(false);
    recognizerRef.current?.stop();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const switchTask = (idx: number) => {
    if (isRecording) stopSpeaking();
    setInterim("");
    setActiveIdx(idx);
    setMobilePane("prompt");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const startSpeaking = async () => {
    const taskId = task.id;
    setMicError(null);
    let startedAny = false;

    if (caps.hasMediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        chunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          const url = URL.createObjectURL(blob);
          setAudioUrls((prev) => {
            if (prev[taskId]) URL.revokeObjectURL(prev[taskId]);
            return { ...prev, [taskId]: url };
          });
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        startedAny = true;
      } catch {
        setMicError(
          "Microphone permission unavailable; type or dictate your German response below."
        );
      }
    }

    const rec = createGermanSpeechRecognizer({
      onTranscript: (finalText, interimText) => {
        setTranscripts((prev) => ({ ...prev, [taskId]: finalText }));
        setInterim(interimText);
      },
      onError: (msg) => setMicError(msg),
      onEnd: () => {
        setInterim("");
      },
    });
    if (rec) {
      recognizerRef.current = rec;
      try {
        rec.start();
        startedAny = true;
      } catch {
        setMicError("Speech recognition could not start; use manual transcript input below.");
      }
    }

    setIsRecording(startedAny);
  };

  const allCompleted =
    tasks.length > 0 &&
    tasks.every((t) => {
      const text = t.id === task.id ? combinedText : (transcripts[t.id] ?? "").trim();
      return text.length > 0;
    });

  const handleEvaluate = async () => {
    if (isRecording) stopSpeaking();
    const evalMap: Record<string, RubricEvaluation> = {};
    const responses: Record<string, string> = {};

    for (const t of tasks) {
      const textForTask =
        t.id === task.id ? combinedText : (transcripts[t.id] ?? "").trim();
      responses[t.id] = textForTask;
      evalMap[t.id] = evaluateSpeaking(textForTask, t);
    }

    setResults(evalMap);
    await onComplete({ kind: "rubric", responses });
  };

  const activeResult = results?.[task.id] ?? null;
  const audioUrl = audioUrls[task.id] ?? null;

  return (
    <RunnerShell
      maxWidth="5xl"
      onBack={onBack}
      badgeText={`Sprechen (Speaking) • ${tier.toUpperCase()} • ${tasks.length} Tasks • ≥ ${PASS_THRESHOLD}%`}
    >
      <TaskSwitcher
        items={tasks.map((t, idx) => ({
          id: t.id,
          label: `Part ${idx + 1} of ${tasks.length}`,
          done: (transcripts[t.id] ?? "").trim().length > 0,
        }))}
        activeIdx={activeIdx}
        onSelect={switchTask}
      />

      {/* Mobile <1024px Cue Cards / Recorder Toggle */}
      <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted p-0.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("prompt")}
          className={`min-h-10 rounded text-xs font-medium transition ${
            mobilePane === "prompt" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
          }`}
        >
          1. Cue Cards
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("recorder")}
          className={`min-h-10 rounded text-xs font-medium transition ${
            mobilePane === "recorder" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
          }`}
        >
          2. Record
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Cue Cards & Examiner Question */}
        <div
          className={`min-w-0 space-y-3 lg:col-span-5 lg:block ${
            mobilePane === "prompt" ? "block" : "hidden"
          }`}
        >
          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
            <div className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
              <Mic className="h-3 w-3 text-accent-bar" aria-hidden="true" />
              <span>{task.formatLabel}</span>
            </div>
            <h1 className="mt-2 font-heading text-sm font-semibold text-foreground sm:text-base">
              {task.scenarioEn}
            </h1>
            <p className="mt-2 rounded-md bg-muted/60 p-2.5 text-xs leading-relaxed text-foreground sm:text-[13px]">
              {task.promptDe}
            </p>

            <div className="mt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Stichpunkte
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {task.cueCards.map((cue) => (
                  <span
                    key={cue}
                    className="rounded-md border border-border bg-muted/60 px-2 py-1 text-xs font-medium text-foreground"
                  >
                    {cue}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-3 rounded-md border border-border bg-muted/40 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-foreground">
                  Examiner Prompt:
                </span>
                <button
                  type="button"
                  onClick={() => void speakGermanText(task.partnerQuestionDe)}
                  className="inline-flex min-h-8 items-center gap-1 rounded border border-border bg-card px-2 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0"
                >
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                  <span>Hear</span>
                </button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                "{task.partnerQuestionDe}"
              </p>
            </div>

            <div className="mt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Target Phrases
              </div>
              <ul className="mt-1.5 space-y-1">
                {task.targetPhrases.map((tp) => {
                  const hit = liveEval.matchedPoints.includes(tp.labelEn);
                  return (
                    <li
                      key={tp.labelEn}
                      className={`flex items-start gap-1.5 text-xs ${
                        hit ? "font-medium text-on-accent-soft" : "text-muted-foreground"
                      }`}
                    >
                      {hit ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-bar" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{tp.labelEn}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setMobilePane("recorder")}
              className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-md bg-primary px-3 text-xs font-medium text-on-primary lg:hidden"
            >
              Open Recorder →
            </button>
          </div>
        </div>

        {/* Recording Studio & Transcript Evaluator */}
        <div
          className={`min-w-0 space-y-3 lg:col-span-7 lg:block ${
            mobilePane === "recorder" ? "block" : "hidden"
          }`}
        >
          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {!isRecording ? (
                  <button
                    type="button"
                    disabled={Boolean(results)}
                    onClick={() => void startSpeaking()}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-destructive px-3 text-xs font-medium text-on-destructive transition hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:h-9 sm:min-h-0"
                  >
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                )}

                {!caps.hasRecognition && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <MicOff className="h-3 w-3" aria-hidden="true" />
                    <span>Speech-to-text unavailable; type below.</span>
                  </span>
                )}
              </div>

              <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                {liveEval.wordCount} / {task.minWords}+ words
              </span>
            </div>

            {micError && (
              <p role="alert" className="mt-2 text-xs font-medium text-on-warning-soft">
                {micError}
              </p>
            )}

            {audioUrl && (
              <div className="mt-2.5 rounded-md border border-border bg-muted/40 p-2.5">
                <div className="mb-1 text-[11px] font-medium text-muted-foreground">
                  Recording Playback:
                </div>
                <audio controls src={audioUrl} className="h-8 w-full" />
              </div>
            )}

            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="speaking-transcript"
                  className="text-xs font-medium text-foreground"
                >
                  Spoken German Transcript
                </label>
              </div>
              <textarea
                id="speaking-transcript"
                ref={textareaRef}
                rows={4}
                disabled={Boolean(results)}
                value={combinedText}
                onChange={(e) => {
                  setInterim("");
                  setTranscripts((prev) => ({ ...prev, [task.id]: e.target.value }));
                }}
                placeholder="Sprechen Sie auf Deutsch (oder geben Sie Ihren Text ein)..."
                className="min-h-24 w-full rounded-md border border-border bg-card p-3 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-80 sm:min-h-36 sm:text-sm"
              />
              <div className="mt-2.5 rounded-md border border-border bg-muted/50 px-2.5 py-2">
                <GermanKeypad
                  inputRef={textareaRef}
                  disabled={Boolean(results)}
                  value={combinedText}
                  onChange={(val) => {
                    setInterim("");
                    setTranscripts((prev) => ({ ...prev, [task.id]: val }));
                  }}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              {activeIdx < tasks.length - 1 && (
                <button
                  type="button"
                  onClick={() => switchTask(Math.min(tasks.length - 1, activeIdx + 1))}
                  className="min-h-10 w-full rounded-md border border-border bg-muted px-3 text-xs font-medium text-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto"
                >
                  Next Part ({activeIdx + 2}/{tasks.length}) →
                </button>
              )}

              {!results && (
                <button
                  type="button"
                  disabled={!allCompleted}
                  onClick={() => void handleEvaluate()}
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
                Part {activeIdx + 1} Evaluation: {activeResult.score}%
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
                      Reference Speaking Model
                    </span>
                    <button
                      type="button"
                      onClick={() => void speakGermanText(task.modelTranscriptDe)}
                      className="inline-flex min-h-8 items-center gap-1 rounded border border-border bg-card px-2 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hear</span>
                    </button>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-foreground sm:text-[13px]">
                    {task.modelTranscriptDe}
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
