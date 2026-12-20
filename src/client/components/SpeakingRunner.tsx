import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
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
  type MissedItemInput,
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

interface SpeakingRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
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
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const task = tasks[activeIdx];

  useEffect(() => {
    return () => {
      recognizerRef.current?.stop();
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      stopGermanSpeech();
    };
  }, []);

  const currentTranscript = task ? transcripts[task.id] ?? "" : "";
  const combinedText = `${currentTranscript} ${interim}`.trim();
  const liveEval = useMemo(
    () => (task ? evaluateSpeaking(combinedText, task) : null),
    [combinedText, task]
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
        <p className="mt-4 text-sm text-slate-500">No speaking tasks found for this tier.</p>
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
  };

  const startSpeaking = async () => {
    const taskId = task.id;
    setMicError(null);
    setIsRecording(true);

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
          setAudioUrls((prev) => ({ ...prev, [taskId]: url }));
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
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
      } catch {
        setMicError("Speech recognition could not start; use manual transcript input below.");
      }
    }
  };

  const allCompleted =
    tasks.length > 0 && tasks.every((t) => (transcripts[t.id] ?? "").trim().length > 0);

  const handleEvaluate = async () => {
    if (isRecording) stopSpeaking();
    const evalMap: Record<string, RubricEvaluation> = {};
    const missed: MissedItemInput[] = [];
    let scoreSum = 0;

    for (const t of tasks) {
      const textForTask =
        t.id === task.id ? combinedText : (transcripts[t.id] ?? "").trim();
      const res = evaluateSpeaking(textForTask, t);
      evalMap[t.id] = res;
      scoreSum += res.score;
      if (res.score < PASS_THRESHOLD) {
        missed.push({
          itemKey: `${topic.id}:speaking:${tier}:${t.id}`,
          promptText: `${t.formatLabel}: ${t.scenarioEn}`,
          expectedAnswer: t.modelTranscriptDe,
        });
      }
    }

    setResults(evalMap);
    const avgScore = Math.round(scoreSum / Math.max(1, tasks.length));
    await onComplete(avgScore, missed);
  };

  const activeResult = results?.[task.id] ?? null;
  const audioUrl = audioUrls[task.id] ?? null;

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
          Sprechen (Speaking) • {tier.toUpperCase()} • {tasks.length} Tasks • ≥ {PASS_THRESHOLD}%
        </span>
      </div>

      {/* Task Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {tasks.map((t, idx) => {
          const filled = (transcripts[t.id] ?? "").trim().length > 0;
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTask(idx)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                isCurrent
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : filled
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              <span>Part {idx + 1} of {tasks.length}</span>
              {filled && <CheckCircle2 className="h-3.5 w-3.5" />}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cue Cards & Examiner Question */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Mic className="h-3.5 w-3.5" />
              <span>{task.formatLabel}</span>
            </div>
            <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              {task.scenarioEn}
            </h1>
            <p className="mt-2 rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800 dark:bg-slate-950 dark:text-slate-200">
              {task.promptDe}
            </p>

            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Stichpunkte (Cue Cards)
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {task.cueCards.map((cue) => (
                  <span
                    key={cue}
                    className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200"
                  >
                    {cue}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Partner / Examiner Prompt:
                </span>
                <button
                  type="button"
                  onClick={() => void speakGermanText(task.partnerQuestionDe)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Hear</span>
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                "{task.partnerQuestionDe}"
              </p>
            </div>

            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Target Phrases Covered
              </div>
              <ul className="mt-2 space-y-1.5">
                {task.targetPhrases.map((tp) => {
                  const hit = liveEval.matchedPoints.includes(tp.labelEn);
                  return (
                    <li
                      key={tp.labelEn}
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
                      <span>{tp.labelEn}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* Recording Studio & Transcript Evaluator */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {!isRecording ? (
                  <button
                    type="button"
                    disabled={Boolean(results)}
                    onClick={() => void startSpeaking()}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
                  >
                    <Mic className="h-4 w-4" />
                    <span>Start German Recording</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    <Square className="h-4 w-4 fill-current" />
                    <span>Stop Recording</span>
                  </button>
                )}

                {!caps.hasRecognition && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MicOff className="h-3.5 w-3.5" />
                    <span>Live speech-to-text unavailable; type spoken text below.</span>
                  </span>
                )}
              </div>

              <span className="font-mono text-xs font-bold text-slate-500">
                {liveEval.wordCount} / {task.minWords}+ words
              </span>
            </div>

            {micError && (
              <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                {micError}
              </p>
            )}

            {audioUrl && (
              <div className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Play Back Your Recording:
                </div>
                <audio controls src={audioUrl} className="h-9 w-full" />
              </div>
            )}

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Spoken German Transcript (auto-captured via mic or editable directly):
                </label>
              </div>
              <textarea
                ref={textareaRef}
                rows={7}
                disabled={Boolean(results)}
                value={combinedText}
                onChange={(e) => {
                  setInterim("");
                  setTranscripts((prev) => ({ ...prev, [task.id]: e.target.value }));
                }}
                placeholder="Sprechen Sie auf Deutsch (oder geben Sie Ihren gesprochenen Text hier ein)..."
                className="w-full rounded-2xl border border-slate-300 bg-white p-4 text-sm leading-relaxed outline-none focus:border-indigo-500 disabled:opacity-80 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
                <GermanKeypad
                  inputRef={textareaRef}
                  disabled={Boolean(results)}
                  value={currentTranscript}
                  onChange={(val) =>
                    setTranscripts((prev) => ({ ...prev, [task.id]: val }))
                  }
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              {activeIdx < tasks.length - 1 && (
                <button
                  type="button"
                  onClick={() => switchTask(Math.min(tasks.length - 1, activeIdx + 1))}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Next Part ({activeIdx + 2}/{tasks.length}) →
                </button>
              )}

              {!results && (
                <button
                  type="button"
                  disabled={!allCompleted}
                  onClick={() => void handleEvaluate()}
                  className="ml-auto rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Evaluate All {tasks.length} Speaking Tasks
                </button>
              )}
            </div>
          </div>

          {activeResult && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Part {activeIdx + 1} Evaluation: {activeResult.score}%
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
                      Reference Speaking Model
                    </span>
                    <button
                      type="button"
                      onClick={() => void speakGermanText(task.modelTranscriptDe)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-xs dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Hear Model</span>
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {task.modelTranscriptDe}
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
