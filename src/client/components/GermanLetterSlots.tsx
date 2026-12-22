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
    <div className="space-y-3">
      {/* Letter Boxes / Dash Slots */}
      <div
        className={`flex max-w-full flex-wrap items-center gap-y-2 ${
          isDash ? "gap-x-2.5 sm:gap-x-3" : "gap-x-3 sm:gap-x-4"
        }`}
      >
        {groups.map((group, gIdx) => (
          <div
            key={gIdx}
            className={`inline-flex max-w-full flex-wrap items-center ${
              isDash ? "gap-0.5" : "gap-1"
            }`}
          >
            {group.items.map((item, iIdx) => {
              if (item.kind === "static") {
                return (
                  <span
                    key={`st-${gIdx}-${iIdx}`}
                    className="px-0.5 font-mono text-sm font-semibold text-muted-foreground select-none sm:text-base"
                  >
                    {item.text}
                  </span>
                );
              }

              const { slotIndex, expected } = item;
              const val = chars[slotIndex] ?? "";
              const isFocused = !disabled && activeSlot === slotIndex;

              let colorCls = isDash
                ? "border-b-2 border-t-0 border-x-0 rounded-none bg-transparent text-foreground border-border focus:border-accent-bar"
                : "rounded-md border bg-card text-foreground border-border focus:border-accent-bar focus:ring-1 focus:ring-ring";

              if (isEvaluated) {
                if (checkedCorrect || val === expected) {
                  colorCls = isDash
                    ? "border-b-2 border-t-0 border-x-0 rounded-none bg-accent-soft text-on-accent-soft border-accent"
                    : "rounded-md border bg-accent-soft text-on-accent-soft border-accent";
                } else if (val && val.toLowerCase() === expected.toLowerCase()) {
                  colorCls = isDash
                    ? "border-b-2 border-t-0 border-x-0 rounded-none bg-warning-soft text-on-warning-soft border-amber-500"
                    : "rounded-md border bg-warning-soft text-on-warning-soft border-amber-500";
                } else {
                  colorCls = isDash
                    ? "border-b-2 border-t-0 border-x-0 rounded-none bg-destructive-soft text-on-destructive-soft border-destructive"
                    : "rounded-md border bg-destructive-soft text-on-destructive-soft border-destructive";
                }
              } else if (isFocused && isDash) {
                colorCls += " bg-muted/60";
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
                    isDash
                      ? "h-10 w-7 text-base sm:h-8 sm:w-6 sm:text-sm"
                      : "h-11 w-8 text-base sm:h-9 sm:w-8"
                  } text-center font-mono font-semibold outline-none transition ${colorCls}`}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Tipp (Reveal Letter) Helper */}
      {!disabled && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleRevealLetter}
            className="inline-flex min-h-10 items-center gap-1 rounded-md border border-amber-400/50 bg-warning-soft px-2.5 text-xs font-medium text-on-warning-soft transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Reveal Letter{revealedCount > 0 ? ` (${revealedCount})` : ""}</span>
          </button>
          <span className="font-mono text-[11px] text-muted-foreground">
            {expectedChars.length} letters
          </span>
        </div>
      )}

      {/* Docked Umlaut Keypad & 1-7 Toggle */}
      <div
        className="flex flex-wrap items-center justify-between gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-2"
        role="group"
        aria-label="German special characters"
      >
        <div className="grid w-full grid-cols-7 gap-1 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <span className="mr-1 hidden text-[11px] font-medium text-muted-foreground sm:inline">
            Umlaute:
          </span>
          {GERMAN_CHARS.map((char, idx) => (
            <button
              key={char}
              type="button"
              disabled={disabled}
              title={`Insert ${char}${numberShortcuts ? ` (Key ${idx + 1})` : ""}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertCharAt(activeSlot, char)}
              className="inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-md border border-border bg-card px-1.5 font-mono text-sm font-semibold text-foreground transition hover:border-accent-bar hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0 sm:w-auto sm:min-w-8 sm:px-2 sm:text-xs"
            >
              <span>{char}</span>
              {numberShortcuts && (
                <kbd className="hidden rounded bg-muted px-1 text-[10px] font-semibold text-muted-foreground md:inline-block">
                  {idx + 1}
                </kbd>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-pressed={numberShortcuts}
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setNumberShortcuts((v) => !v)}
          className={`hidden h-8 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex ${
            numberShortcuts
              ? "border-accent/40 bg-accent-soft text-on-accent-soft"
              : "border-border bg-card text-muted-foreground"
          }`}
          title="Toggle 1-7 number keys inserting ä, ö, ü, ß, Ä, Ö, Ü while typing"
        >
          <Keyboard className="h-3 w-3" aria-hidden="true" />
          <span>1–7: {numberShortcuts ? "ON" : "OFF"}</span>
        </button>
      </div>
    </div>
  );
}
