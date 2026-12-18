import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, Mic, MicOff, Square, Volume2 } from "lucide-react";
import { evaluateSpeaking, type RubricEvaluation } from "../../shared/grading.ts";
import { PASS_THRESHOLD, type DifficultyTier, type MissedItemInput, type TopicContent } from "../../shared/types.ts";
import {
  createGermanSpeechRecognizer,
  getSpeechCapabilities,
  speakGermanText,
  stopGermanSpeech,
} from "../utils/speech.ts";
import { GermanKeypad } from "./GermanKeypad.tsx";

interface SpeakingRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  onBack: () => void;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
}

export function SpeakingRunner({ topic, tier, onBack, onComplete }: SpeakingRunnerProps) {
  const task = topic.speaking[tier];
  const caps = getSpeechCapabilities();

  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [result, setResult] = useState<RubricEvaluation | null>(null);

  const recognizerRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const combinedText = `${transcript} ${interim}`.trim();
  const liveEval = useMemo(() => evaluateSpeaking(combinedText, task), [combinedText, task]);

  const startSpeaking = async () => {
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
          setAudioUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      } catch {
        setMicError("Microphone permission unavailable; type or dictate your German response below.");
      }
    }

    const rec = createGermanSpeechRecognizer({
      onTranscript: (finalText, interimText) => {
        setTranscript(finalText);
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

  const stopSpeaking = () => {
    setIsRecording(false);
    recognizerRef.current?.stop();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleEvaluate = async () => {
    if (isRecording) stopSpeaking();
    const evalRes = evaluateSpeaking(combinedText, task);
    setResult(evalRes);
    const missed: MissedItemInput[] =
      evalRes.score < PASS_THRESHOLD
        ? [
            {
              itemKey: `${topic.id}:speaking:${tier}`,
              promptText: `${task.formatLabel}: ${task.scenarioEn}`,
              expectedAnswer: task.modelTranscriptDe,
            },
          ]
        : [];
    await onComplete(evalRes.score, missed);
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
          Sprechen (Speaking) • {tier.toUpperCase()} • ≥ {PASS_THRESHOLD}%
        </span>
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
                    disabled={Boolean(result)}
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
              <GermanKeypad
                inputRef={textareaRef}
                disabled={Boolean(result)}
                value={transcript}
                onChange={setTranscript}
              />
              <textarea
                ref={textareaRef}
                rows={7}
                disabled={Boolean(result)}
                value={combinedText}
                onChange={(e) => {
                  setInterim("");
                  setTranscript(e.target.value);
                }}
                placeholder="Sprechen Sie auf Deutsch (oder geben Sie Ihren gesprochenen Text hier ein)..."
                className="mt-2.5 w-full rounded-2xl border border-slate-300 bg-white p-4 text-sm leading-relaxed outline-none focus:border-indigo-500 disabled:opacity-80 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            {!result && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={combinedText.length === 0}
                  onClick={() => void handleEvaluate()}
                  className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Evaluate Speaking Response
                </button>
              </div>
            )}
          </div>

          {result && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Goethe Speaking Evaluation ({result.score}%)
              </h2>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300 sm:text-sm">
                {result.feedback.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
