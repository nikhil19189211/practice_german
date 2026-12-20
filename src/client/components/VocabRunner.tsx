import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  HelpCircle,
  ListChecks,
  Volume2,
  XCircle,
} from "lucide-react";
import { evaluateActiveVocab } from "../../shared/grading.ts";
import type {
  MissedItemInput,
  TopicContent,
  UnitQueueState,
  VocabEntry,
  VocabMode,
} from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { ExplanationToggle } from "./ExplanationToggle.tsx";
import { GermanLetterSlots } from "./GermanLetterSlots.tsx";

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
    newlyMasteredId?: string;
  }) => Promise<void>;
  onComplete: (
    score: number,
    missedItems: MissedItemInput[],
    masteredVocabIds: string[]
  ) => Promise<void>;
}

interface PassiveQuestion {
  prompt: string;
  hint?: string;
  options: string[];
  correctOption: string;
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
    return allEntries.filter((e) => !masteredSet.has(e.id)).map((e) => e.id);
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
  const [roundIdx, setRoundIdx] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    expected: string;
    diagnostic: string;
  } | null>(null);
  const [showWordLists, setShowWordLists] = useState(false);
  const [savingExit, setSavingExit] = useState(false);

  const currentId = queue[0];
  const currentMeta = currentId ? entryMap.get(currentId) : undefined;
  const currentEntry = currentMeta?.entry;

  const passiveQ = useMemo(() => {
    if (!currentEntry || mode !== "passive") return null;
    return buildPassiveQuestion(currentEntry, allEntries, currentMeta?.index ?? 0);
  }, [allEntries, currentEntry, currentMeta?.index, mode]);

  const handleCheck = useCallback(() => {
    if (!currentEntry || feedback) return;

    if (mode === "passive" && passiveQ) {
      if (!selectedOption) return;
      const isCorrect = selectedOption === passiveQ.correctOption;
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

    setLearnedIds(nextLearned);
    setQueue(nextQueue);
    setSelectedOption("");
    setTypedInput("");
    setFeedback(null);
    setRoundIdx((r) => r + 1);

    if (nextQueue.length === 0) {
      const missed: MissedItemInput[] = Array.from(firstTryWrongIds).map((id) => {
        const item = entryMap.get(id)?.entry;
        const expected = item
          ? item.article
            ? `${item.article} ${item.word}`
            : item.word
          : id;
        return {
          itemKey: `${topic.id}:vocab:${mode}:${id}`,
          promptText: item ? `${item.english} (${mode})` : id,
          expectedAnswer: expected,
        };
      });
      const accuracy = Math.round(
        (firstTryCorrectCount / Math.max(1, allEntries.length)) * 100
      );
      if (onSaveProgress) {
        await onSaveProgress({
          masteredIds: nextLearned,
          totalCount: allEntries.length,
          firstTryCorrectCount,
          attemptsCount,
          newlyMasteredId: feedback.isCorrect ? currentEntry.id : undefined,
        });
      }
      await onComplete(accuracy, missed, nextLearned);
      return;
    }

    if (onSaveProgress && (feedback.isCorrect || attemptsCount % 4 === 0)) {
      void onSaveProgress({
        masteredIds: nextLearned,
        totalCount: allEntries.length,
        firstTryCorrectCount,
        attemptsCount,
        newlyMasteredId: feedback.isCorrect ? currentEntry.id : undefined,
      });
    }
  }, [
    allEntries.length,
    attemptsCount,
    currentEntry,
    entryMap,
    feedback,
    firstTryCorrectCount,
    firstTryWrongIds,
    learnedIds,
    mode,
    onComplete,
    onSaveProgress,
    queue,
    topic.id,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWordLists((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>
              {showWordLists
                ? "Hide Word Lists"
                : `Learned (${learnedEntries.length}) / Not Learned (${notLearnedEntries.length})`}
            </span>
          </button>

          <span className="rounded-xl bg-slate-200 px-3 py-1.5 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            Wortschatz • {mode === "active" ? "ACTIVE (Type w/ Article)" : "PASSIVE (MCQ)"}
          </span>
        </div>
      </div>

      {/* Mastery Progress Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>
            Learned: <strong className="text-emerald-600 dark:text-emerald-400">{learnedIds.length}</strong> / {allEntries.length} words
          </span>
          <span>
            Remaining in queue: <strong className="text-amber-600 dark:text-amber-400">{queue.length}</strong>
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {showWordLists && (
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Learned Vocab ({learnedEntries.length})
            </h3>
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1 text-xs">
              {learnedEntries.length === 0 ? (
                <p className="text-slate-400">No words mastered in this session yet.</p>
              ) : (
                learnedEntries.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 dark:bg-emerald-950/30"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {e.article ? `${e.article} ${e.word}` : e.word}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">{e.english}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Not Learned Queue ({notLearnedEntries.length})
            </h3>
            <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1 text-xs">
              {notLearnedEntries.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-lg bg-slate-100 px-2.5 py-1.5 dark:bg-slate-800/70"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {e.english}
                  </span>
                  <span className="text-[11px] text-slate-500">{e.partOfSpeech}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {currentEntry && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                {topic.level} • {topic.titleDe}
              </span>
              <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                {currentEntry.partOfSpeech}
                {currentEntry.plural ? ` • Plural: ${currentEntry.plural}` : ""}
              </span>
            </div>

            {mode === "passive" && passiveQ && (
              <button
                type="button"
                onClick={() => speakGermanText(passiveQ.speakText)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen</span>
                <kbd className="rounded bg-white px-1 text-[10px] font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                  L
                </kbd>
              </button>
            )}
          </div>

          {mode === "passive" && passiveQ ? (
            <div className="mt-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {passiveQ.prompt}
              </h2>
              {passiveQ.hint && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{passiveQ.hint}</span>
                </p>
              )}

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {passiveQ.options.map((opt, idx) => {
                  const chosen = selectedOption === opt;
                  let cls =
                    "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200";
                  if (feedback) {
                    if (opt === passiveQ.correctOption) {
                      cls =
                        "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
                    } else if (chosen) {
                      cls =
                        "border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200";
                    }
                  } else if (chosen) {
                    cls =
                      "border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-100";
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setSelectedOption(opt)}
                      className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${cls}`}
                    >
                      <kbd className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-500 shadow-2xs dark:bg-slate-800 dark:text-slate-300">
                        {idx + 1}
                      </kbd>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                {currentEntry.english}
              </h2>

              <GermanLetterSlots
                key={`${currentEntry.id}-${roundIdx}`}
                variant="box"
                target={
                  currentEntry.article
                    ? `${currentEntry.article} ${currentEntry.word}`
                    : currentEntry.word
                }
                disabled={Boolean(feedback)}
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
              className={`mt-5 rounded-2xl border p-4 ${
                feedback.isCorrect
                  ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                  : "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  )}
                  <div>
                    <p className="text-sm font-bold">
                      {feedback.isCorrect ? "Right!" : "Wrong"} — {feedback.expected}
                    </p>
                    <ExplanationToggle
                      key={`${currentEntry.id}-${attemptsCount}`}
                      className="mt-2.5"
                    >
                      <p>{feedback.diagnostic}</p>
                      <p className="mt-1.5 opacity-90">
                        <strong>Example:</strong> {currentEntry.exampleDe}{" "}
                        <span className="opacity-75">({currentEntry.exampleEn})</span>
                      </p>
                    </ExplanationToggle>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    speakGermanText(
                      currentEntry.article
                        ? `${currentEntry.article} ${currentEntry.word}`
                        : currentEntry.word
                    )
                  }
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
                onClick={handleCheck}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Eye className="h-4 w-4" />
                <span>Check Answer</span>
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
                  {queue.length === 1 && feedback.isCorrect
                    ? "Finish Vocab Section"
                    : "Next Question →"}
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
