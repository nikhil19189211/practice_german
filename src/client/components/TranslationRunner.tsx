import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  ShieldCheck,
  Volume2,
  XCircle,
} from "lucide-react";
import { evaluateTranslation, type TranslationEvaluation } from "../../shared/grading.ts";
import type {
  DifficultyTier,
  MissedItemInput,
  TopicContent,
  UnitQueueState,
} from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";
import { GermanLetterSlots } from "./GermanLetterSlots.tsx";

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
  }) => Promise<void>;
  onComplete: (score: number, missedItems: MissedItemInput[]) => Promise<void>;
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
    return activeItems.filter((it) => !masteredSet.has(it.id)).map((it) => it.id);
  });

  // Re-sync queue if activeItems expands (e.g. user toggles Practice All Sentences)
  useEffect(() => {
    setQueue((prev) => {
      const masteredSet = new Set(masteredIds);
      const currentSet = new Set(prev);
      const missing = activeItems
        .filter((it) => !masteredSet.has(it.id) && !currentSet.has(it.id))
        .map((it) => it.id);
      return missing.length > 0 ? [...prev, ...missing] : prev;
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
  const [roundIdx, setRoundIdx] = useState(0);
  const [hintShown, setHintShown] = useState(false);
  const [evaluation, setEvaluation] = useState<TranslationEvaluation | null>(null);
  const [savingExit, setSavingExit] = useState(false);

  const currentId = queue[0];
  const currentItem = currentId ? itemMap.get(currentId) : undefined;

  const handleCheck = useCallback(() => {
    if (!currentItem || evaluation || !input.trim()) return;
    const res = evaluateTranslation(input, currentItem);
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

    setMasteredIds(nextMastered);
    setQueue(nextQueue);
    setInput("");
    setHintShown(false);
    setEvaluation(null);
    setRoundIdx((r) => r + 1);

    if (nextQueue.length === 0) {
      const missed: MissedItemInput[] = Array.from(firstTryWrongIds).map((id) => {
        const it = itemMap.get(id);
        return {
          itemKey: `${topic.id}:translation:${tier}:${id}`,
          promptText: it ? `Translate: "${it.english}"` : id,
          expectedAnswer: it?.acceptedAnswers[0] ?? "",
        };
      });
      const accuracy = Math.round(
        (firstTryCorrectCount / Math.max(1, activeItems.length)) * 100
      );
      if (onSaveProgress) {
        await onSaveProgress({
          masteredIds: nextMastered,
          totalCount: activeItems.length,
          firstTryCorrectCount,
          attemptsCount,
        });
      }
      await onComplete(accuracy, missed);
      return;
    }

    if (onSaveProgress && (attemptsCount % 3 === 0 || evaluation.isCorrect)) {
      void onSaveProgress({
        masteredIds: nextMastered,
        totalCount: activeItems.length,
        firstTryCorrectCount,
        attemptsCount,
      });
    }
  }, [
    activeItems.length,
    attemptsCount,
    currentItem,
    evaluation,
    firstTryCorrectCount,
    firstTryWrongIds,
    itemMap,
    masteredIds,
    onComplete,
    onSaveProgress,
    queue,
    tier,
    topic.id,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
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
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleSaveAndBack}
          disabled={savingExit}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{savingExit ? "Saving..." : "Save & Back"}</span>
        </button>

        <span className="rounded-xl bg-slate-200 px-3 py-1.5 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
          Sentence Translation (EN → DE) • {tier.toUpperCase()}
        </span>
      </div>

      {/* Learned-Vocab Notice when opening Translation before finishing Vocab */}
      {unlockedItems.length === 0 && tierItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <div>
            <strong>Vocab Not Learned Yet:</strong> Sentences in this section use words from{" "}
            <strong>{topic.titleDe}</strong> that are not in your Learned Vocab list yet. You can
            complete Vocab first or preview all {tierItems.length} sentences now.
          </div>
          {onGoToVocab && (
            <button
              type="button"
              onClick={onGoToVocab}
              className="rounded-xl bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700"
            >
              Go to Vocab First
            </button>
          )}
        </div>
      )}

      {/* Mastery Queue Progress */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>
            Mastered: <strong className="text-emerald-600 dark:text-emerald-400">{masteredIds.length}</strong> / {activeItems.length} sentences
          </span>
          <span>
            Remaining in queue: <strong className="text-amber-600 dark:text-amber-400">{queue.length}</strong>
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            {unlockedItems.length > 0 && !allowUnlearnedPractice
              ? "Using your learned vocabulary & cumulative grammar concepts"
              : "Practicing full sentence pool"}
          </span>
          {gatedCount > 0 && unlockedItems.length > 0 && (
            <button
              type="button"
              onClick={() => setAllowUnlearnedPractice((v) => !v)}
              className="font-semibold text-amber-700 underline dark:text-amber-400"
            >
              {allowUnlearnedPractice
                ? `Filter to learned vocab only (${unlockedItems.length})`
                : `${gatedCount} more available after Vocab — Unlock all anyway`}
            </button>
          )}
        </div>
      </div>

      {currentItem && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-md bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
              {currentItem.keyGrammarPoint}
            </span>
            <button
              type="button"
              onClick={() => setHintShown((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>{hintShown ? "Hide Grammar Hint" : "Grammar Hint"}</span>
              <kbd className="rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Alt+H
              </kbd>
            </button>
          </div>

          <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
            {currentItem.english}
          </h2>

          <div className="mt-5">
            <GermanLetterSlots
              key={`${currentItem.id}-${roundIdx}`}
              variant="dash"
              target={currentItem.acceptedAnswers[0] ?? ""}
              disabled={Boolean(evaluation)}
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

          {hintShown && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <strong>Grammar Hint:</strong> {currentItem.grammarHint}
            </p>
          )}

          {evaluation && (
            <div
              className={`mt-5 rounded-2xl border p-4 ${
                evaluation.isCorrect
                  ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                  : "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {evaluation.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  )}
                  <div>
                    <p className="text-sm font-bold">
                      {evaluation.isCorrect ? "Right!" : "Wrong"} — {evaluation.matchedAnswer}
                    </p>
                    <ExplanationToggle
                      key={`${currentItem.id}-${attemptsCount}`}
                      className="mt-2.5"
                    >
                      <p>
                        {evaluation.isCorrect
                          ? evaluation.diagnostic
                          : `${evaluation.diagnostic} This sentence will return later in your queue.`}
                      </p>
                    </ExplanationToggle>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => speakGermanText(evaluation.matchedAnswer)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Hear</span>
                  <kbd className="rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    L
                  </kbd>
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Shortcuts: 1–7 ä/ö/ü/ß/Ä/Ö/Ü • Enter Check/Next • Alt+H Hint • E Explanation
            </span>

            {!evaluation ? (
              <button
                type="button"
                disabled={!input.trim()}
                onClick={handleCheck}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Check Translation</span>
                <kbd className="rounded bg-indigo-500 px-1.5 py-0.5 font-mono text-[10px] text-indigo-100">
                  ↵
                </kbd>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleNext()}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <span>
                  {queue.length === 1 && evaluation.isCorrect
                    ? "Finish Translation Tier"
                    : "Next Sentence →"}
                </span>
                <kbd className="rounded bg-emerald-500 px-1.5 py-0.5 font-mono text-[10px] text-emerald-50">
                  ↵
                </kbd>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
