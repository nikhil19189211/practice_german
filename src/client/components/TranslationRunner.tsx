import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Lightbulb,
  ShieldCheck,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  computeGermanWordDiff,
  evaluateTranslation,
  type TranslationEvaluation,
} from "../../shared/grading.ts";
import { shuffleArray } from "../../shared/progression.ts";
import type {
  DifficultyTier,
  ModuleSubmissionInput,
  TopicContent,
  UnitQueueState,
} from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";
import { GermanSentenceInput } from "./GermanSentenceInput.tsx";
import { RunnerShell } from "./RunnerShell.tsx";

interface TranslationRunnerProps {
  topic: TopicContent;
  tier: DifficultyTier;
  learnedVocabIds: Set<string>;
  initialQueueState?: UnitQueueState;
  onBack: () => void;
  onGoToVocab?: () => void;
  onSaveProgress?: (state: {
    masteredIds: string[];
    totalCount: number;
    firstTryCorrectCount: number;
    attemptsCount: number;
    verifiedTranslation?: { itemId: string; answer: string };
  }) => Promise<void>;
  onComplete: (submission: ModuleSubmissionInput) => Promise<void>;
}

export function TranslationRunner({
  topic,
  tier,
  learnedVocabIds,
  initialQueueState,
  onBack,
  onGoToVocab,
  onSaveProgress,
  onComplete,
}: TranslationRunnerProps) {
  const tierItems = useMemo(
    () => topic.translations.filter((t) => t.tier === tier),
    [topic.translations, tier]
  );

  const [allowUnlearnedPractice, setAllowUnlearnedPractice] = useState(false);

  const { unlockedItems, gatedCount } = useMemo(() => {
    const allowed = tierItems.filter((item) => {
      if (!item.requiredVocabIds || item.requiredVocabIds.length === 0) return true;
      return item.requiredVocabIds.every((id) => learnedVocabIds.has(id));
    });
    return {
      unlockedItems: allowed,
      gatedCount: tierItems.length - allowed.length,
    };
  }, [tierItems, learnedVocabIds]);

  const activeItems = useMemo(() => {
    if (allowUnlearnedPractice || unlockedItems.length === 0) return tierItems;
    return unlockedItems;
  }, [allowUnlearnedPractice, tierItems, unlockedItems]);

  const itemMap = useMemo(
    () => new Map(activeItems.map((it) => [it.id, it])),
    [activeItems]
  );

  const initialMastered = useMemo(() => {
    const validIds = new Set(activeItems.map((e) => e.id));
    const saved = (initialQueueState?.masteredIds ?? []).filter((id) => validIds.has(id));
    if (saved.length >= activeItems.length) return [];
    return saved;
  }, [activeItems, initialQueueState]);

  const [masteredIds, setMasteredIds] = useState<string[]>(initialMastered);
  const [queue, setQueue] = useState<string[]>(() => {
    const masteredSet = new Set(initialMastered);
    return shuffleArray(
      activeItems.filter((it) => !masteredSet.has(it.id)).map((it) => it.id)
    );
  });

  // Re-sync queue if activeItems expands (e.g. user toggles Practice All Sentences)
  useEffect(() => {
    setQueue((prev) => {
      const masteredSet = new Set(masteredIds);
      const currentSet = new Set(prev);
      const missing = activeItems
        .filter((it) => !masteredSet.has(it.id) && !currentSet.has(it.id))
        .map((it) => it.id);
      return missing.length > 0 ? [...prev, ...shuffleArray(missing)] : prev;
    });
  }, [activeItems, masteredIds]);

  const [firstTryWrongIds, setFirstTryWrongIds] = useState<Set<string>>(() => new Set());
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState<number>(
    initialQueueState && initialMastered.length > 0
      ? initialQueueState.firstTryCorrectCount
      : 0
  );
  const [attemptsCount, setAttemptsCount] = useState<number>(
    initialQueueState && initialMastered.length > 0 ? initialQueueState.attemptsCount : 0
  );

  const [input, setInput] = useState("");
  const [firstAttemptAnswers, setFirstAttemptAnswers] = useState<Record<string, string>>({});
  const [finalAnswers, setFinalAnswers] = useState<Record<string, string>>({});
  const [lastPassingAnswer, setLastPassingAnswer] = useState<string | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [hintShown, setHintShown] = useState(false);
  const [evaluation, setEvaluation] = useState<TranslationEvaluation | null>(null);
  const [savingExit, setSavingExit] = useState(false);
  const sentenceInputRef = useRef<HTMLTextAreaElement | null>(null);

  const currentId = queue[0];
  const currentItem = currentId ? itemMap.get(currentId) : undefined;

  const wordDiff = useMemo(
    () => (evaluation ? computeGermanWordDiff(input, evaluation.matchedAnswer) : []),
    [evaluation, input]
  );

  const otherAcceptedAnswers = useMemo(() => {
    if (!evaluation?.isCorrect || !currentItem) return [];
    return currentItem.acceptedAnswers.filter((ans) => ans !== evaluation.matchedAnswer);
  }, [currentItem, evaluation]);

  const handleCheck = useCallback(() => {
    if (!currentItem || evaluation || !input.trim()) return;
    const res = evaluateTranslation(input, currentItem);
    setFirstAttemptAnswers((prev) =>
      prev[currentItem.id] !== undefined ? prev : { ...prev, [currentItem.id]: input }
    );
    if (res.isCorrect) {
      setFinalAnswers((prev) => ({ ...prev, [currentItem.id]: input }));
      setLastPassingAnswer(input);
    } else {
      setLastPassingAnswer(null);
    }
    setAttemptsCount((a) => a + 1);
    if (!res.isCorrect) {
      setFirstTryWrongIds((prev) => new Set(prev).add(currentItem.id));
    } else if (!firstTryWrongIds.has(currentItem.id)) {
      setFirstTryCorrectCount((c) => c + 1);
    }
    setEvaluation(res);
  }, [currentItem, evaluation, firstTryWrongIds, input]);

  const handleNext = useCallback(async () => {
    if (!currentItem || !evaluation) return;
    const rest = queue.slice(1);
    let nextMastered = masteredIds;
    let nextQueue: string[];

    if (evaluation.isCorrect) {
      nextMastered = masteredIds.includes(currentItem.id)
        ? masteredIds
        : [...masteredIds, currentItem.id];
      nextQueue = rest;
    } else {
      const insertAt = Math.min(4, rest.length);
      nextQueue = [...rest.slice(0, insertAt), currentItem.id, ...rest.slice(insertAt)];
    }

    // Keep mobile keyboard open synchronously inside the tap gesture
    if (nextQueue.length > 0 && sentenceInputRef.current) {
      sentenceInputRef.current.readOnly = false;
      sentenceInputRef.current.value = "";
      sentenceInputRef.current.focus();
    }

    setMasteredIds(nextMastered);
    setQueue(nextQueue);
    setInput("");
    setHintShown(false);
    setEvaluation(null);
    const verifiedTranslation =
      evaluation.isCorrect && lastPassingAnswer !== null
        ? { itemId: currentItem.id, answer: lastPassingAnswer }
        : undefined;
    setLastPassingAnswer(null);
    setRoundIdx((r) => r + 1);

    if (nextQueue.length === 0) {
      await onComplete({
        kind: "translation",
        itemIds: activeItems.map((it) => it.id),
        allowUnlearnedPractice,
        firstAttemptAnswers,
        finalAnswers,
      });
      return;
    }

    if (onSaveProgress && (attemptsCount % 3 === 0 || evaluation.isCorrect)) {
      void onSaveProgress({
        masteredIds: nextMastered,
        totalCount: activeItems.length,
        firstTryCorrectCount,
        attemptsCount,
        verifiedTranslation,
      });
    }
  }, [
    activeItems,
    allowUnlearnedPractice,
    attemptsCount,
    currentItem,
    evaluation,
    finalAnswers,
    firstAttemptAnswers,
    firstTryCorrectCount,
    lastPassingAnswer,
    masteredIds,
    onComplete,
    onSaveProgress,
    queue,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        ((target.tagName === "INPUT" && !(target as HTMLInputElement).readOnly) ||
          (target.tagName === "TEXTAREA" && !(target as HTMLTextAreaElement).readOnly) ||
          target.isContentEditable);

      if (e.altKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        setHintShown((v) => !v);
        return;
      }
      if (e.altKey) return;

      if (!isTyping && e.key.toLowerCase() === "h") {
        e.preventDefault();
        setHintShown((v) => !v);
        return;
      }
      if (!isTyping && e.key.toLowerCase() === "l" && evaluation) {
        e.preventDefault();
        void speakGermanText(evaluation.matchedAnswer);
        return;
      }
      if (e.key === "Enter" && !isTyping) {
        e.preventDefault();
        if (evaluation) {
          void handleNext();
        } else {
          handleCheck();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [evaluation, handleCheck, handleNext]);

  const handleSaveAndBack = async () => {
    setSavingExit(true);
    try {
      if (onSaveProgress) {
        await onSaveProgress({
          masteredIds,
          totalCount: activeItems.length,
          firstTryCorrectCount,
          attemptsCount,
        });
      }
      onBack();
    } finally {
      setSavingExit(false);
    }
  };

  const progressPct = Math.round(
    (masteredIds.length / Math.max(1, activeItems.length)) * 100
  );

  return (
    <RunnerShell
      maxWidth="4xl"
      onBack={handleSaveAndBack}
      backLabel={savingExit ? "Saving..." : "Save & Back"}
      backDisabled={savingExit}
      badgeText={`Translation (EN → DE) • ${tier.toUpperCase()}`}
    >
      {/* Learned-Vocab Notice when opening Translation before finishing Vocab */}
      {unlockedItems.length === 0 && tierItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-amber-400/50 bg-warning-soft p-3 text-xs text-on-warning-soft">
          <div>
            <strong>Vocab Not Learned Yet:</strong> Sentences use words from{" "}
            <strong>{topic.titleDe}</strong> not in your Learned Vocab list yet.
          </div>
          {onGoToVocab && (
            <button
              type="button"
              onClick={onGoToVocab}
              className="min-h-9 rounded-md bg-amber-600 px-3 text-xs font-medium text-white hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
            >
              Go to Vocab
            </button>
          )}
        </div>
      )}

      {/* Mastery Queue Progress */}
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Mastered: <strong className="font-mono text-on-accent-soft">{masteredIds.length}</strong> / {activeItems.length}
          </span>
          <span>
            Queue: <strong className="font-mono text-foreground">{queue.length}</strong>
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Translation mastery progress"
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
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 text-on-accent-soft">
            <ShieldCheck className="h-3.5 w-3.5 text-accent-bar" aria-hidden="true" />
            {unlockedItems.length > 0 && !allowUnlearnedPractice
              ? "Learned vocabulary & cumulative grammar"
              : "Full sentence pool"}
          </span>
          {gatedCount > 0 && unlockedItems.length > 0 && (
            <button
              type="button"
              onClick={() => setAllowUnlearnedPractice((v) => !v)}
              className="inline-flex min-h-9 items-center font-medium text-on-warning-soft underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
            >
              {allowUnlearnedPractice
                ? `Filter to learned vocab (${unlockedItems.length})`
                : `Unlock ${gatedCount} more`}
            </button>
          )}
        </div>
      </div>

      {currentItem && (
        <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
              {currentItem.keyGrammarPoint}
            </span>
            <button
              type="button"
              onClick={() => setHintShown((v) => !v)}
              className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-on-warning-soft hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{hintShown ? "Hide Hint" : "Hint"}</span>
              <kbd className="hidden rounded bg-warning-soft px-1 text-[10px] font-semibold text-on-warning-soft md:inline-block">
                Alt+H
              </kbd>
            </button>
          </div>

          <h2 className="mt-2.5 font-heading text-sm font-semibold text-foreground sm:text-base">
            {currentItem.english}
          </h2>

          <div className="mt-3.5">
            <GermanSentenceInput
              resetKey={`${currentItem.id}-${roundIdx}`}
              textareaRef={sentenceInputRef}
              describedById="translation-verdict"
              target={currentItem.acceptedAnswers[0] ?? ""}
              value={input}
              readOnly={Boolean(evaluation)}
              checkedCorrect={evaluation ? evaluation.isCorrect : null}
              onChange={setInput}
              onSubmit={() => {
                if (evaluation) {
                  void handleNext();
                } else if (input.trim()) {
                  handleCheck();
                }
              }}
            />
          </div>

          {hintShown && !evaluation && (
            <p className="mt-2.5 rounded-md border border-amber-400/40 bg-warning-soft px-2.5 py-1.5 text-xs text-on-warning-soft">
              <strong>Hint:</strong> {currentItem.grammarHint}
            </p>
          )}

          {evaluation && (
            <div
              id="translation-verdict"
              aria-live="polite"
              className={`mt-3 rounded-md border p-3 ${
                evaluation.isCorrect
                  ? "border-accent/50 bg-accent-soft text-on-accent-soft"
                  : "border-destructive/50 bg-destructive-soft text-on-destructive-soft"
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-start gap-2">
                  {evaluation.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-bar" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive dark:text-rose-400" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold sm:text-sm">
                        {evaluation.isCorrect ? "Right!" : "Wrong"}
                      </span>
                      {!evaluation.isCorrect && (
                        <span className="rounded border border-current/25 bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                          {evaluation.issueType === "capitalization"
                            ? "Capitalization"
                            : evaluation.issueType === "umlaut"
                              ? "Umlaut / ß"
                              : "Check Wording"}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-foreground sm:text-sm">
                      {evaluation.matchedAnswer}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => speakGermanText(evaluation.matchedAnswer)}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hear</span>
                  <kbd className="hidden rounded bg-muted px-1 text-[10px] font-semibold text-muted-foreground md:inline-block">
                    L
                  </kbd>
                </button>
              </div>

              {!evaluation.isCorrect && wordDiff.length > 0 && (
                <div className="mt-2.5 rounded border border-border bg-card p-2">
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Word Comparison
                  </div>
                  <div className="flex flex-wrap items-center gap-1 font-sans text-xs">
                    {wordDiff.map((part, idx) => {
                      if (part.kind === "match") {
                        return (
                          <span
                            key={idx}
                            className="rounded border border-accent/30 bg-accent-soft px-1.5 py-0.5 font-medium text-on-accent-soft"
                          >
                            {part.text}
                          </span>
                        );
                      }
                      if (part.kind === "near") {
                        return (
                          <span
                            key={idx}
                            className="rounded border border-amber-400/60 bg-warning-soft px-1.5 py-0.5 font-medium text-on-warning-soft"
                          >
                            <span className="line-through opacity-75">{part.userText}</span>
                            {" → "}
                            <span className="font-semibold">{part.expectedText}</span>
                          </span>
                        );
                      }
                      if (part.kind === "wrong") {
                        return (
                          <del
                            key={idx}
                            className="rounded border border-destructive/40 bg-destructive-soft px-1.5 py-0.5 text-on-destructive-soft"
                          >
                            {part.text}
                          </del>
                        );
                      }
                      return (
                        <span
                          key={idx}
                          className="rounded border border-dashed border-border bg-muted px-1.5 py-0.5 font-medium text-foreground"
                        >
                          + {part.text}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {otherAcceptedAnswers.length > 0 && (
                <p className="mt-2 text-[11px] opacity-90">
                  <strong>Also accepted:</strong> {otherAcceptedAnswers.join(" • ")}
                </p>
              )}

              <ExplanationToggle
                key={`${currentItem.id}-${attemptsCount}`}
                defaultOpen={!evaluation.isCorrect}
                className="mt-2"
              >
                <p>
                  {evaluation.isCorrect
                    ? evaluation.diagnostic
                    : `${evaluation.diagnostic} This sentence will return later in your queue.`}
                </p>
              </ExplanationToggle>
            </div>
          )}

          {/* Action bar placed directly beneath verdict so Check/Next stay accessible */}
          <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="hidden text-[11px] text-muted-foreground md:inline">
              Shortcuts: 1–7 ä/ö/ü/ß/Ä/Ö/Ü • Enter Check/Next • Alt+H Hint • E Explanation
            </span>

            {!evaluation ? (
              <button
                type="button"
                disabled={!input.trim()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleCheck}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-on-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:ml-auto sm:h-9 sm:min-h-0 sm:w-auto"
              >
                <span>Check Translation</span>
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
                  {queue.length === 1 && evaluation.isCorrect
                    ? "Finish Translation Tier"
                    : "Next Sentence →"}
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
