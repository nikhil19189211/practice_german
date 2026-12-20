import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Sparkles } from "lucide-react";
import { GERMAN_CHARS } from "./GermanKeypad.tsx";

interface SlotToken {
  kind: "char";
  slotIndex: number;
  expected: string;
}

interface StaticToken {
  kind: "static";
  text: string;
  isSpace: boolean;
}

type WordGroup = {
  items: Array<SlotToken | StaticToken>;
};

const STATIC_PUNCT_REGEX = /^[.,!?;:„“"()–—\-]$/;

function parseTargetIntoWordGroups(target: string): {
  groups: WordGroup[];
  expectedChars: string[];
} {
  const groups: WordGroup[] = [];
  const expectedChars: string[] = [];
  let currentGroup: WordGroup = { items: [] };

  for (const ch of target) {
    if (ch === " ") {
      if (currentGroup.items.length > 0) {
        groups.push(currentGroup);
        currentGroup = { items: [] };
      }
      continue;
    }
    if (STATIC_PUNCT_REGEX.test(ch)) {
      currentGroup.items.push({ kind: "static", text: ch, isSpace: false });
      continue;
    }
    const slotIndex = expectedChars.length;
    expectedChars.push(ch);
    currentGroup.items.push({ kind: "char", slotIndex, expected: ch });
  }
  if (currentGroup.items.length > 0) {
    groups.push(currentGroup);
  }

  return { groups, expectedChars };
}

function assembleAnswer(
  groups: WordGroup[],
  chars: string[]
): string {
  return groups
    .map((group) =>
      group.items
        .map((item) => {
          if (item.kind === "static") return item.text;
          return chars[item.slotIndex] || " ";
        })
        .join("")
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

interface GermanLetterSlotsProps {
  /** Exact target German string (e.g. "der Tisch" or "Ich wohne in München.") */
  target: string;
  /** "box" for Vocab Active tiles, "dash" for Sentence Translation underscore slots */
  variant: "box" | "dash";
  disabled?: boolean;
  /** Optional evaluation result to color-code letters */
  checkedCorrect?: boolean | null;
  onChange: (assembledValue: string) => void;
  onSubmit?: () => void;
  onHintUsed?: () => void;
}

export function GermanLetterSlots({
  target,
  variant,
  disabled = false,
  checkedCorrect = null,
  onChange,
  onSubmit,
  onHintUsed,
}: GermanLetterSlotsProps) {
  const { groups, expectedChars } = useMemo(
    () => parseTargetIntoWordGroups(target),
    [target]
  );

  const [chars, setChars] = useState<string[]>(() =>
    Array(expectedChars.length).fill("")
  );
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [numberShortcuts, setNumberShortcuts] = useState(true);
  const [revealedCount, setRevealedCount] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Reset slots whenever target changes
  useEffect(() => {
    const empty = Array(expectedChars.length).fill("");
    setChars(empty);
    setActiveSlot(0);
    setRevealedCount(0);
    onChange("");
    if (!disabled) {
      requestAnimationFrame(() => inputRefs.current[0]?.focus());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const focusSlot = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(expectedChars.length - 1, idx));
    setActiveSlot(clamped);
    requestAnimationFrame(() => {
      const el = inputRefs.current[clamped];
      el?.focus();
      el?.select();
    });
  }, [expectedChars.length]);

  const updateSlots = useCallback(
    (nextChars: string[]) => {
      setChars(nextChars);
      onChange(assembleAnswer(groups, nextChars));
    },
    [groups, onChange]
  );

  const insertCharAt = useCallback(
    (slotIdx: number, ch: string) => {
      if (disabled) return;
      const next = [...chars];
      next[slotIdx] = ch;
      updateSlots(next);
      if (slotIdx < expectedChars.length - 1) {
        focusSlot(slotIdx + 1);
      }
    },
    [chars, disabled, expectedChars.length, focusSlot, updateSlots]
  );

  const handleRevealLetter = () => {
    if (disabled) return;
    // Find first empty or mismatched slot
    let idx = chars.findIndex((c) => !c);
    if (idx === -1) {
      idx = chars.findIndex((c, i) => c !== expectedChars[i]);
    }
    if (idx === -1) return;

    const next = [...chars];
    next[idx] = expectedChars[idx];
    updateSlots(next);
    setRevealedCount((n) => n + 1);
    onHintUsed?.();

    const nextEmpty = next.findIndex((c, i) => i > idx && !c);
    if (nextEmpty !== -1) {
      focusSlot(nextEmpty);
    } else if (idx < expectedChars.length - 1) {
      focusSlot(idx + 1);
    }
  };

  const handleSlotChange = (slotIdx: number, raw: string) => {
    if (disabled) return;
    if (!raw) {
      const next = [...chars];
      next[slotIdx] = "";
      updateSlots(next);
      return;
    }

    // Extract typed/pasted characters excluding spaces & static punctuation
    const prevVal = chars[slotIdx] ?? "";
    let incoming = raw;
    if (prevVal && raw.length > 1 && raw.startsWith(prevVal)) {
      incoming = raw.slice(prevVal.length);
    } else if (prevVal && raw.length > 1 && raw.endsWith(prevVal)) {
      incoming = raw.slice(0, raw.length - prevVal.length);
    }

    const filtered = Array.from(incoming).filter(
      (c) => c !== " " && !STATIC_PUNCT_REGEX.test(c)
    );
    if (filtered.length === 0) return;

    const next = [...chars];
    let cursor = slotIdx;
    for (const c of filtered) {
      if (cursor >= expectedChars.length) break;
      next[cursor] = c;
      cursor += 1;
    }
    updateSlots(next);
    focusSlot(Math.min(expectedChars.length - 1, cursor));
  };

  const handlePaste = (slotIdx: number, pasted: string) => {
    if (disabled) return;
    const cleaned = Array.from(pasted).filter(
      (c) => c !== " " && !STATIC_PUNCT_REGEX.test(c)
    );
    if (cleaned.length === 0) return;

    const next = [...chars];
    let cursor = slotIdx;
    for (const c of cleaned) {
      if (cursor >= expectedChars.length) break;
      next[cursor] = c;
      cursor += 1;
    }
    updateSlots(next);
    focusSlot(Math.min(expectedChars.length - 1, cursor));
  };

  const handleKeyDown = (slotIdx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === "Enter") {
      e.preventDefault();
      onSubmit?.();
      return;
    }

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (slotIdx > 0) focusSlot(slotIdx - 1);
      return;
    }

    if (e.key === "ArrowRight") {
      e.preventDefault();
      if (slotIdx < expectedChars.length - 1) focusSlot(slotIdx + 1);
      return;
    }

    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...chars];
      if (next[slotIdx]) {
        next[slotIdx] = "";
        updateSlots(next);
      } else if (slotIdx > 0) {
        next[slotIdx - 1] = "";
        updateSlots(next);
        focusSlot(slotIdx - 1);
      }
      return;
    }

    if (e.key === "Delete") {
      e.preventDefault();
      const next = [...chars];
      next[slotIdx] = "";
      updateSlots(next);
      return;
    }

    if (numberShortcuts && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const idx = ["1", "2", "3", "4", "5", "6", "7"].indexOf(e.key);
      if (idx !== -1) {
        e.preventDefault();
        insertCharAt(slotIdx, GERMAN_CHARS[idx]);
      }
    }
  };

  const isDash = variant === "dash";
  const isEvaluated = checkedCorrect !== null;

  return (
    <div className="space-y-4">
      {/* Letter Boxes / Dash Slots */}
      <div
        className={`flex flex-wrap items-center gap-y-3 ${
          isDash ? "gap-x-4" : "gap-x-5"
        }`}
      >
        {groups.map((group, gIdx) => (
          <div
            key={gIdx}
            className={`inline-flex flex-wrap items-center ${
              isDash ? "gap-1" : "gap-1.5"
            }`}
          >
            {group.items.map((item, iIdx) => {
              if (item.kind === "static") {
                return (
                  <span
                    key={`st-${gIdx}-${iIdx}`}
                    className="px-0.5 font-mono text-lg font-bold text-slate-400 select-none dark:text-slate-500"
                  >
                    {item.text}
                  </span>
                );
              }

              const { slotIndex, expected } = item;
              const val = chars[slotIndex] ?? "";
              const isFocused = !disabled && activeSlot === slotIndex;

              let colorCls = isDash
                ? "border-b-2 border-t-0 border-x-0 rounded-none bg-transparent text-slate-900 border-slate-400 focus:border-indigo-600 dark:text-white dark:border-slate-600 dark:focus:border-indigo-400"
                : "rounded-xl border-2 bg-white text-slate-900 border-slate-300 shadow-2xs focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 dark:bg-slate-950 dark:text-white dark:border-slate-700 dark:focus:border-indigo-400";

              if (isEvaluated) {
                if (checkedCorrect || val === expected) {
                  colorCls = isDash
                    ? "border-b-2 border-t-0 border-x-0 rounded-none bg-emerald-50/70 text-emerald-800 border-emerald-500 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "rounded-xl border-2 bg-emerald-50 text-emerald-900 border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200";
                } else if (val && val.toLowerCase() === expected.toLowerCase()) {
                  colorCls = isDash
                    ? "border-b-2 border-t-0 border-x-0 rounded-none bg-amber-50/80 text-amber-800 border-amber-500 dark:bg-amber-950/30 dark:text-amber-300"
                    : "rounded-xl border-2 bg-amber-50 text-amber-900 border-amber-500 dark:bg-amber-950/40 dark:text-amber-200";
                } else {
                  colorCls = isDash
                    ? "border-b-2 border-t-0 border-x-0 rounded-none bg-rose-50/80 text-rose-800 border-rose-500 dark:bg-rose-950/30 dark:text-rose-300"
                    : "rounded-xl border-2 bg-rose-50 text-rose-900 border-rose-500 dark:bg-rose-950/40 dark:text-rose-200";
                }
              } else if (isFocused && isDash) {
                colorCls += " bg-indigo-50/60 dark:bg-indigo-950/30";
              }

              return (
                <input
                  key={`ch-${slotIndex}`}
                  ref={(el) => {
                    inputRefs.current[slotIndex] = el;
                  }}
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  disabled={disabled}
                  aria-label={`Letter ${slotIndex + 1} of ${expectedChars.length}`}
                  value={val}
                  onFocus={() => setActiveSlot(slotIndex)}
                  onChange={(e) => handleSlotChange(slotIndex, e.target.value)}
                  onPaste={(e) => {
                    e.preventDefault();
                    handlePaste(slotIndex, e.clipboardData.getData("text"));
                  }}
                  onKeyDown={(e) => handleKeyDown(slotIndex, e)}
                  className={`${
                    isDash ? "h-10 w-7 sm:w-8 text-lg" : "h-12 w-10 sm:w-11 text-xl"
                  } text-center font-mono font-bold outline-none transition ${colorCls}`}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Tipp (Reveal Letter) Helper */}
      {!disabled && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleRevealLetter}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/80 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/70"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>Tipp: Reveal Letter{revealedCount > 0 ? ` (${revealedCount})` : ""}</span>
          </button>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {expectedChars.length} letters
          </span>
        </div>
      )}

      {/* Docked Umlaut Keypad & 1-7 Toggle (positioned BELOW answer area) */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/70"
        role="group"
        aria-label="German special characters"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Sonderzeichen:
          </span>
          {GERMAN_CHARS.map((char, idx) => (
            <button
              key={char}
              type="button"
              disabled={disabled}
              title={`Insert ${char}${numberShortcuts ? ` (Key ${idx + 1})` : ""}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertCharAt(activeSlot, char)}
              className="inline-flex min-w-9 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-500 dark:hover:bg-slate-700"
            >
              <span>{char}</span>
              {numberShortcuts && (
                <kbd className="rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                  {idx + 1}
                </kbd>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setNumberShortcuts((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
            numberShortcuts
              ? "border-indigo-300 bg-indigo-100/80 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
              : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
          }`}
          title="Toggle 1-7 number keys inserting ä, ö, ü, ß, Ä, Ö, Ü while typing"
        >
          <Keyboard className="h-3 w-3" />
          <span>1–7 Keys: {numberShortcuts ? "ON" : "OFF"}</span>
        </button>
      </div>
    </div>
  );
}
