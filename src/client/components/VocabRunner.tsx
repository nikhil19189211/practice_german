import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  HelpCircle,
  ListChecks,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { evaluateActiveVocab } from "../../shared/grading.ts";
import { shuffleArray } from "../../shared/progression.ts";
import type {
  ModuleSubmissionInput,
  TopicContent,
  UnitQueueState,
  VocabAnswerInput,
  VocabAnswerVariant,
  VocabEntry,
  VocabMode,
} from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";
import { GermanLetterSlots } from "./GermanLetterSlots.tsx";
import { RunnerShell } from "./RunnerShell.tsx";

interface VocabRunnerProps {
  topic: TopicContent;
  mode: VocabMode;
  initialQueueState?: UnitQueueState;
  onBack: () => void;
  onSaveProgress?: (state: {
    masteredIds: string[];
    totalCount: number;
    firstTryCorrectCount: number;
    attemptsCount: number;
    newlyMasteredVocab?: { vocabId: string; answer: string; variant?: VocabAnswerVariant };
  }) => Promise<void>;
  onComplete: (submission: ModuleSubmissionInput) => Promise<void>;
}

interface PassiveQuestion {
  prompt: string;
  hint?: string;
  options: string[];
  correctOption: string;
  variant: VocabAnswerVariant;
  speakText: string;
}

function buildDeterministicDistractors(
  target: VocabEntry,
  all: VocabEntry[],
  pickText: (v: VocabEntry) => string,
  seedIdx: number
): string[] {
  const targetText = pickText(target);
  const pool = all
    .filter((v) => v.id !== target.id)
    .map(pickText)
    .filter((txt, idx, arr) => txt !== targetText && arr.indexOf(txt) === idx);

  const chosen: string[] = [];
  for (let i = 0; i < Math.min(3, pool.length); i++) {
    chosen.push(pool[(seedIdx + i * 3) % pool.length]);
  }
  const combined = [...chosen, targetText];
  const shift = (seedIdx * 3 + 1) % combined.length;
  return [...combined.slice(shift), ...combined.slice(0, shift)];
}

function buildPassiveQuestion(
  entry: VocabEntry,
  all: VocabEntry[],
  idx: number
): PassiveQuestion {
  const formatDe = (v: VocabEntry) => (v.article ? `${v.article} ${v.word}` : v.word);
  if (entry.partOfSpeech === "Nomen" && entry.article && idx % 3 === 2) {
    return {
      prompt: `Select the correct article (der / die / das) for "${entry.word}" (${entry.english}):`,
      hint: entry.plural ? `Plural: ${entry.plural}` : "Nomen",
      options: ["der", "die", "das"],
      correctOption: entry.article,
      variant: "article",
      speakText: formatDe(entry),
    };
  }

  const deToEn = idx % 2 === 0;
  const options = buildDeterministicDistractors(
    entry,
    all,
    (v) => (deToEn ? v.english : formatDe(v)),
    idx
  );
  return {
    prompt: deToEn
      ? `What is the English meaning of "${formatDe(entry)}"?`
      : `Choose the German match for "${entry.english}":`,
    hint: entry.partOfSpeech,
    options,
    correctOption: deToEn ? entry.english : formatDe(entry),
    variant: deToEn ? "en" : "de",
    speakText: formatDe(entry),
  };
}

export function VocabRunner({
  topic,
  mode,
  initialQueueState,
  onBack,
  onSaveProgress,
  onComplete,
}: VocabRunnerProps) {
  const allEntries = topic.vocab;
  const entryMap = useMemo(
    () => new Map(allEntries.map((e, i) => [e.id, { entry: e, index: i }])),
    [allEntries]
  );

  const initialMastered = useMemo(() => {
    const validIds = new Set(allEntries.map((e) => e.id));
    const saved = (initialQueueState?.masteredIds ?? []).filter((id) => validIds.has(id));
    if (saved.length >= allEntries.length) return [];
    return saved;
  }, [allEntries, initialQueueState]);

  const [learnedIds, setLearnedIds] = useState<string[]>(initialMastered);
  const [queue, setQueue] = useState<string[]>(() => {
    const masteredSet = new Set(initialMastered);
    return shuffleArray(
      allEntries.filter((e) => !masteredSet.has(e.id)).map((e) => e.id)
    );
  });
  const [firstTryWrongIds, setFirstTryWrongIds] = useState<Set<string>>(() => new Set());
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState<number>(
    initialQueueState && initialMastered.length > 0
      ? initialQueueState.firstTryCorrectCount
      : 0
  );
  const [attemptsCount, setAttemptsCount] = useState<number>(
    initialQueueState && initialMastered.length > 0 ? initialQueueState.attemptsCount : 0
  );

  const [selectedOption, setSelectedOption] = useState<string>("");
  const [typedInput, setTypedInput] = useState<string>("");
  const [firstAttemptAnswers, setFirstAttemptAnswers] = useState<Record<string, VocabAnswerInput>>(
    {}
  );
  const [finalAnswers, setFinalAnswers] = useState<Record<string, VocabAnswerInput>>({});
  const [lastSubmittedAnswer, setLastSubmittedAnswer] = useState<VocabAnswerInput | null>(null);
  const [roundIdx, setRoundIdx] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    expected: string;
    diagnostic: string;
  } | null>(null);
  const [showWordLists, setShowWordLists] = useState(false);
  const [savingExit, setSavingExit] = useState(false);
  const slotInputRef = useRef<HTMLInputElement | null>(null);

  const currentId = queue[0];
  const currentMeta = currentId ? entryMap.get(currentId) : undefined;
  const currentEntry = currentMeta?.entry;

  const passiveQ = useMemo(() => {
    if (!currentEntry || mode !== "passive") return null;
    return buildPassiveQuestion(
      currentEntry,
      allEntries,
      (currentMeta?.index ?? 0) + roundIdx
    );
  }, [allEntries, currentEntry, currentMeta?.index, mode, roundIdx]);

  const handleCheck = useCallback(() => {
    if (!currentEntry || feedback) return;

    if (mode === "passive" && passiveQ) {
      if (!selectedOption) return;
      const isCorrect = selectedOption === passiveQ.correctOption;
      const answerRec: VocabAnswerInput = { answer: selectedOption, variant: passiveQ.variant };
      setFirstAttemptAnswers((prev) => (prev[currentEntry.id] ? prev : { ...prev, [currentEntry.id]: answerRec }));
      if (isCorrect) {
        setFinalAnswers((prev) => ({ ...prev, [currentEntry.id]: answerRec }));
      }
      setLastSubmittedAnswer(answerRec);
      const formatDe = currentEntry.article
        ? `${currentEntry.article} ${currentEntry.word}`
        : currentEntry.word;
      setAttemptsCount((a) => a + 1);
      if (!isCorrect) {
        setFirstTryWrongIds((prev) => new Set(prev).add(currentEntry.id));
      } else if (!firstTryWrongIds.has(currentEntry.id)) {
        setFirstTryCorrectCount((c) => c + 1);
      }
      setFeedback({
        isCorrect,
        expected: `${formatDe} — ${currentEntry.english}`,
        diagnostic: isCorrect
          ? "Richtig! Moved to your Learned Vocab list."
          : `Correct answer: "${passiveQ.correctOption}" (${formatDe} = ${currentEntry.english}). It will stay in Not Learned and return shortly.`,
      });
      return;
    }

    if (!typedInput.trim()) return;
    const evalRes = evaluateActiveVocab(typedInput, currentEntry);
    const activeRec: VocabAnswerInput = { answer: typedInput };
    setFirstAttemptAnswers((prev) => (prev[currentEntry.id] ? prev : { ...prev, [currentEntry.id]: activeRec }));
    if (evalRes.isCorrect) {
      setFinalAnswers((prev) => ({ ...prev, [currentEntry.id]: activeRec }));
    }
    setLastSubmittedAnswer(activeRec);
    setAttemptsCount((a) => a + 1);
    if (!evalRes.isCorrect) {
      setFirstTryWrongIds((prev) => new Set(prev).add(currentEntry.id));
    } else if (!firstTryWrongIds.has(currentEntry.id)) {
      setFirstTryCorrectCount((c) => c + 1);
    }
    setFeedback({
      isCorrect: evalRes.isCorrect,
      expected: `${evalRes.expected} — ${currentEntry.english}`,
      diagnostic: evalRes.isCorrect
        ? "Richtig! Moved to your Learned Vocab list."
        : `${evalRes.diagnostic} It stays in Not Learned and will be asked again shortly.`,
    });
  }, [currentEntry, feedback, firstTryWrongIds, mode, passiveQ, selectedOption, typedInput]);

  const handleNext = useCallback(async () => {
    if (!currentEntry || !feedback) return;

    const rest = queue.slice(1);
    let nextLearned = learnedIds;
    let nextQueue: string[];

    if (feedback.isCorrect) {
      nextLearned = learnedIds.includes(currentEntry.id)
        ? learnedIds
        : [...learnedIds, currentEntry.id];
      nextQueue = rest;
    } else {
      const insertAt = Math.min(4, rest.length);
      nextQueue = [...rest.slice(0, insertAt), currentEntry.id, ...rest.slice(insertAt)];
    }

    // Keep mobile keyboard open synchronously inside the tap gesture before React re-renders
    if (mode === "active" && nextQueue.length > 0 && slotInputRef.current) {
      slotInputRef.current.readOnly = false;
      slotInputRef.current.value = "";
      slotInputRef.current.focus();
    }

    setLearnedIds(nextLearned);
    setQueue(nextQueue);
    setSelectedOption("");
    setTypedInput("");
    setFeedback(null);
    const masteredVocab =
      feedback.isCorrect && lastSubmittedAnswer
        ? { vocabId: currentEntry.id, answer: lastSubmittedAnswer.answer, variant: lastSubmittedAnswer.variant }
        : undefined;
    setLastSubmittedAnswer(null);
    setRoundIdx((r) => r + 1);

    if (nextQueue.length === 0) {
      await onComplete({
        kind: "vocab",
        firstAttemptAnswers,
        finalAnswers,
      });
      return;
    }

    if (onSaveProgress && (feedback.isCorrect || attemptsCount % 4 === 0)) {
      void onSaveProgress({
        masteredIds: nextLearned,
        totalCount: allEntries.length,
        firstTryCorrectCount,
        attemptsCount,
        newlyMasteredVocab: masteredVocab,
      });
    }
  }, [
    allEntries.length,
    attemptsCount,
    currentEntry,
    feedback,
    finalAnswers,
    firstAttemptAnswers,
    firstTryCorrectCount,
    lastSubmittedAnswer,
    learnedIds,
    mode,
    onComplete,
    onSaveProgress,
    queue,
  ]);

  useEffect(() => {
    if (!showWordLists) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowWordLists(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [showWordLists]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        ((target.tagName === "INPUT" && !(target as HTMLInputElement).readOnly) ||
          (target.tagName === "TEXTAREA" && !(target as HTMLTextAreaElement).readOnly) ||
          target.isContentEditable);

      if (mode === "passive" && passiveQ && !feedback && !isTyping) {
        const numIdx = ["1", "2", "3", "4"].indexOf(e.key);
        if (numIdx !== -1 && passiveQ.options[numIdx] !== undefined) {
          e.preventDefault();
          setSelectedOption(passiveQ.options[numIdx]);
          return;
        }
      }

      if (!isTyping && e.key.toLowerCase() === "l" && currentEntry) {
        e.preventDefault();
        const text =
          mode === "passive" && passiveQ
            ? passiveQ.speakText
            : currentEntry.article
              ? `${currentEntry.article} ${currentEntry.word}`
              : currentEntry.word;
        void speakGermanText(text);
        return;
      }

      if (e.key === "Enter" && !isTyping) {
        e.preventDefault();
        if (feedback) {
          void handleNext();
        } else {
          handleCheck();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentEntry, feedback, handleCheck, handleNext, mode, passiveQ]);

  const handleSaveAndBack = async () => {
    setSavingExit(true);
    try {
      if (onSaveProgress) {
        await onSaveProgress({
          masteredIds: learnedIds,
          totalCount: allEntries.length,
          firstTryCorrectCount,
          attemptsCount,
        });
      }
      onBack();
    } finally {
      setSavingExit(false);
    }
  };

  const learnedSet = new Set(learnedIds);
  const learnedEntries = allEntries.filter((e) => learnedSet.has(e.id));
  const notLearnedEntries = allEntries.filter((e) => !learnedSet.has(e.id));
  const progressPct = Math.round(
    (learnedIds.length / Math.max(1, allEntries.length)) * 100
  );

  return (
    <RunnerShell
      maxWidth="4xl"
      onBack={handleSaveAndBack}
      backLabel={savingExit ? "Saving..." : "Save & Back"}
      backDisabled={savingExit}
      badgeText={`Wortschatz • ${mode === "active" ? "ACTIVE" : "PASSIVE"}`}
      rightSlot={
        <button
          type="button"
          onClick={() => setShowWordLists((v) => !v)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
        >
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {learnedEntries.length} / {allEntries.length}
          </span>
        </button>
      }
    >
      {/* Mastery Progress Bar */}
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Learned: <strong className="font-mono text-on-accent-soft">{learnedIds.length}</strong> / {allEntries.length}
          </span>
          <span>
            Queue: <strong className="font-mono text-foreground">{queue.length}</strong>
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Vocabulary mastery progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full w-full origin-left rounded-full bg-accent-bar transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
      </div>

      {/* Modal/Drawer for Word Lists so active card never shifts */}
      {showWordLists && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Session Vocabulary Lists"
          onClick={() => setShowWordLists(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-t-lg border border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-sm sm:rounded-lg sm:pb-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h3 className="font-heading text-sm font-semibold text-foreground">
                Session Word Status
              </h3>
              <button
                type="button"
                onClick={() => setShowWordLists(false)}
                aria-label="Close word lists"
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 sm:w-7 sm:min-w-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-on-accent-soft">
                  Learned ({learnedEntries.length})
                </h4>
                <div className="mt-1.5 max-h-56 space-y-1 overflow-y-auto pr-1 text-xs">
                  {learnedEntries.length === 0 ? (
                    <p className="text-muted-foreground">No words mastered in this session yet.</p>
                  ) : (
                    learnedEntries.map((e) => (
                      <div
                        key={e.id}
                        className="flex items-center justify-between rounded bg-accent-soft px-2 py-1"
                      >
                        <span className="font-medium text-on-accent-soft">
                          {e.article ? `${e.article} ${e.word}` : e.word}
                        </span>
                        <span className="text-on-accent-soft/85">{e.english}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-on-warning-soft">
                  Queue ({notLearnedEntries.length})
                </h4>
                <div className="mt-1.5 max-h-56 space-y-1 overflow-y-auto pr-1 text-xs">
                  {notLearnedEntries.map((e) => (
                    <div
                      key={e.id}
                      className="flex items-center justify-between rounded bg-muted px-2 py-1"
                    >
                      <span className="font-medium text-foreground">{e.english}</span>
                      <span className="text-[11px] text-muted-foreground">{e.partOfSpeech}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {currentEntry && (
        <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                {topic.level} • {topic.titleDe}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {currentEntry.partOfSpeech}
                {currentEntry.plural ? ` • Pl: ${currentEntry.plural}` : ""}
              </span>
            </div>

            {mode === "passive" && passiveQ && (
              <button
                type="button"
                onClick={() => speakGermanText(passiveQ.speakText)}
                className="inline-flex min-h-10 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Listen</span>
                <kbd className="hidden rounded bg-muted px-1 text-[10px] font-semibold text-muted-foreground md:inline-block">
                  L
                </kbd>
              </button>
            )}
          </div>

          {mode === "passive" && passiveQ ? (
            <div className="mt-3.5">
              <h2 className="font-heading text-sm font-semibold text-foreground sm:text-base">
                {passiveQ.prompt}
              </h2>
              {passiveQ.hint && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <HelpCircle className="h-3 w-3" aria-hidden="true" />
                  <span>{passiveQ.hint}</span>
                </p>
              )}

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {passiveQ.options.map((opt, idx) => {
                  const chosen = selectedOption === opt;
                  let cls =
                    "border-border bg-card text-foreground hover:border-foreground/30 hover:bg-muted/40";
                  if (feedback) {
                    if (opt === passiveQ.correctOption) {
                      cls = "border-accent bg-accent-soft text-on-accent-soft";
                    } else if (chosen) {
                      cls = "border-destructive bg-destructive-soft text-on-destructive-soft";
                    }
                  } else if (chosen) {
                    cls = "border-accent-bar bg-accent-soft/60 text-foreground ring-1 ring-accent-bar";
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setSelectedOption(opt)}
                      className={`flex min-h-10 items-center gap-2 rounded-md border px-3 py-2 text-left text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9 sm:text-sm ${cls}`}
                    >
                      <kbd className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground md:inline-block">
                        {idx + 1}
                      </kbd>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-3.5 space-y-3.5">
              <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">
                {currentEntry.english}
              </h2>

              <GermanLetterSlots
                resetKey={`${currentEntry.id}-${roundIdx}`}
                variant="box"
                inputRef={slotInputRef}
                target={
                  currentEntry.article
                    ? `${currentEntry.article} ${currentEntry.word}`
                    : currentEntry.word
                }
                readOnly={Boolean(feedback)}
                checkedCorrect={feedback ? feedback.isCorrect : null}
                onChange={setTypedInput}
                onSubmit={() => {
                  if (feedback) {
                    void handleNext();
                  } else if (typedInput.trim()) {
                    handleCheck();
                  }
                }}
              />
            </div>
          )}

          {feedback && (
            <div
              aria-live="polite"
              className={`mt-3 rounded-md border p-3 ${
                feedback.isCorrect
                  ? "border-accent/50 bg-accent-soft text-on-accent-soft"
                  : "border-destructive/50 bg-destructive-soft text-on-destructive-soft"
              }`}
            >
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-2">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-bar" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive dark:text-rose-400" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-xs font-semibold sm:text-sm">
                      {feedback.isCorrect ? "Right!" : "Wrong"} — {feedback.expected}
                    </p>
                    <ExplanationToggle
                      key={`${currentEntry.id}-${attemptsCount}`}
                      defaultOpen={!feedback.isCorrect}
                      className="mt-2"
                    >
                      <p>{feedback.diagnostic}</p>
                      <p className="mt-1 opacity-90">
                        <strong>Example:</strong> {currentEntry.exampleDe}{" "}
                        <span className="opacity-75">({currentEntry.exampleEn})</span>
                      </p>
                    </ExplanationToggle>
                  </div>
                </div>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    speakGermanText(
                      currentEntry.article
                        ? `${currentEntry.article} ${currentEntry.word}`
                        : currentEntry.word
                    )
                  }
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 self-start rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hear</span>
                  <kbd className="hidden rounded bg-muted px-1 text-[10px] font-semibold text-muted-foreground md:inline-block">
                    L
                  </kbd>
                </button>
              </div>
            </div>
          )}

          {/* Action bar placed directly beneath feedback so verdict & CTA stay visible */}
          <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="hidden text-[11px] text-muted-foreground md:inline">
              {mode === "passive"
                ? "Shortcuts: 1–4 Select • Enter Check/Next • L Listen • E Explanation"
                : "Shortcuts: 1–7 ä/ö/ü/ß/Ä/Ö/Ü • Enter Check/Next • E Explanation"}
            </span>

            {!feedback ? (
              <button
                type="button"
                disabled={
                  mode === "passive" ? !selectedOption : typedInput.trim().length === 0
                }
                onMouseDown={(e) => {
                  if (mode === "active") e.preventDefault();
                }}
                onClick={handleCheck}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-on-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:ml-auto sm:h-9 sm:min-h-0 sm:w-auto"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Check Answer</span>
                <kbd className="hidden rounded bg-white/15 px-1 font-mono text-[10px] md:inline-block">
                  ↵
                </kbd>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleNext()}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-4 text-xs font-medium text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:ml-auto sm:h-9 sm:min-h-0 sm:w-auto"
              >
                <span>
                  {queue.length === 1 && feedback.isCorrect
                    ? "Finish Vocab Section"
                    : "Next Question →"}
                </span>
                <kbd className="hidden rounded bg-white/15 px-1 font-mono text-[10px] md:inline-block">
                  ↵
                </kbd>
              </button>
            )}
          </div>
        </div>
      )}
    </RunnerShell>
  );
}
