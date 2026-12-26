import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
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
}

type WordGroup = {
  charCount: number;
  items: Array<SlotToken | StaticToken>;
};

const STATIC_PUNCT_REGEX = /^[.,!?;:„“"()–—\-]$/;

function parseTargetIntoWordGroups(target: string): {
  groups: WordGroup[];
  expectedChars: string[];
} {
  const groups: WordGroup[] = [];
  const expectedChars: string[] = [];
  let currentItems: Array<SlotToken | StaticToken> = [];
  let currentChars = 0;

  for (const ch of target) {
    if (ch === " ") {
      if (currentItems.length > 0) {
        groups.push({ charCount: currentChars, items: currentItems });
        currentItems = [];
        currentChars = 0;
      }
      continue;
    }
    if (STATIC_PUNCT_REGEX.test(ch)) {
      currentItems.push({ kind: "static", text: ch });
      continue;
    }
    const slotIndex = expectedChars.length;
    expectedChars.push(ch);
    currentItems.push({ kind: "char", slotIndex, expected: ch });
    currentChars += 1;
  }
  if (currentItems.length > 0) {
    groups.push({ charCount: currentChars, items: currentItems });
  }

  return { groups, expectedChars };
}

function extractSlotChars(raw: string, maxLen: number): string[] {
  const result: string[] = [];
  for (const ch of raw) {
    if (ch === " " || STATIC_PUNCT_REGEX.test(ch)) continue;
    result.push(ch);
    if (result.length >= maxLen) break;
  }
  return result;
}

function assembleAnswer(groups: WordGroup[], chars: string[]): string {
  if (chars.length === 0 || chars.every((c) => !c)) return "";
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
  /** "box" for Vocab Active tiles, "dash" for underscore slots */
  variant: "box" | "dash";
  /** Resets slot state when question changes without unmounting the underlying input */
  resetKey?: string;
  /** Keeps input mounted & keyboard open on mobile after checking an answer */
  readOnly?: boolean;
  disabled?: boolean;
  /** Optional ref to the underlying single native input */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Optional evaluation result to color-code letters */
  checkedCorrect?: boolean | null;
  onChange: (assembledValue: string) => void;
  onSubmit?: () => void;
  onHintUsed?: () => void;
}

/**
 * Renders visual German letter boxes backed by a single continuous native <input>.
 * Keeping one DOM input eliminates mobile IME restart delays, async rAF focus races,
 * and dropped characters during fast mobile typing.
 */
export function GermanLetterSlots({
  target,
  variant,
  resetKey,
  readOnly = false,
  disabled = false,
  inputRef: externalInputRef,
  checkedCorrect = null,
  onChange,
  onSubmit,
  onHintUsed,
}: GermanLetterSlotsProps) {
  const { groups, expectedChars } = useMemo(
    () => parseTargetIntoWordGroups(target),
    [target]
  );

  const [rawValue, setRawValue] = useState("");
  const [cursorPos, setCursorPos] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const [numberShortcuts, setNumberShortcuts] = useState(true);
  const [revealedCount, setRevealedCount] = useState(0);

  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const activeInputRef = externalInputRef ?? internalInputRef;
  const composingRef = useRef(false);
  const pendingSelectionRef = useRef<number | null>(null);

  const chars = useMemo(
    () => extractSlotChars(rawValue, expectedChars.length),
    [rawValue, expectedChars.length]
  );

  const syncCursorFromDom = useCallback(() => {
    const el = activeInputRef.current;
    if (!el) return;
    setCursorPos(el.selectionStart ?? el.value.length);
  }, [activeInputRef]);

  // Reset cleanly on new item/round without unmounting <input>
  useEffect(() => {
    composingRef.current = false;
    pendingSelectionRef.current = null;
    setRawValue("");
    setCursorPos(0);
    setRevealedCount(0);
    onChange("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, resetKey]);

  // Focus input on initial mount (desktop/hardware convenience)
  useEffect(() => {
    if (!disabled && !readOnly) {
      activeInputRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const nextPos = pendingSelectionRef.current;
    if (nextPos === null) return;
    pendingSelectionRef.current = null;
    const el = activeInputRef.current;
    if (!el) return;
    const clamped = Math.min(nextPos, el.value.length);
    el.setSelectionRange(clamped, clamped);
    setCursorPos(clamped);
  }, [activeInputRef, rawValue]);

  const applyRawValue = useCallback(
    (nextRaw: string, nextCursor?: number) => {
      const cleaned = extractSlotChars(nextRaw, expectedChars.length);
      const normalized = cleaned.join("");
      if (nextCursor !== undefined) {
        pendingSelectionRef.current = Math.min(nextCursor, normalized.length);
        setCursorPos(Math.min(nextCursor, normalized.length));
      } else {
        setCursorPos(normalized.length);
      }
      setRawValue(normalized);
      onChange(assembleAnswer(groups, cleaned));
    },
    [expectedChars.length, groups, onChange]
  );

  const insertCharAtCursor = useCallback(
    (ch: string) => {
      if (disabled || readOnly) return;
      const el = activeInputRef.current;
      const current = rawValue;
      const start = el ? (el.selectionStart ?? current.length) : current.length;
      const end = el ? (el.selectionEnd ?? current.length) : current.length;

      let next: string;
      let nextPos: number;
      if (start === end && current.length >= expectedChars.length) {
        // Replace at current slot when full
        const replaceAt = Math.min(start, expectedChars.length - 1);
        next = current.slice(0, replaceAt) + ch + current.slice(replaceAt + 1);
        nextPos = Math.min(expectedChars.length, replaceAt + 1);
      } else {
        next = current.slice(0, start) + ch + current.slice(end);
        nextPos = start + ch.length;
      }

      applyRawValue(next, nextPos);
      el?.focus();
    },
    [activeInputRef, applyRawValue, disabled, expectedChars.length, rawValue, readOnly]
  );

  const handleRevealLetter = () => {
    if (disabled || readOnly) return;
    const currentChars = extractSlotChars(rawValue, expectedChars.length);
    let nextChars: string[];
    let revealIdx: number;

    if (currentChars.length < expectedChars.length) {
      revealIdx = currentChars.length;
      nextChars = [...currentChars, expectedChars[revealIdx]];
    } else {
      revealIdx = currentChars.findIndex((c, i) => c !== expectedChars[i]);
      if (revealIdx === -1) return;
      nextChars = [...currentChars];
      nextChars[revealIdx] = expectedChars[revealIdx];
    }

    const normalized = nextChars.join("");
    pendingSelectionRef.current = Math.min(revealIdx + 1, normalized.length);
    setRawValue(normalized);
    setCursorPos(Math.min(revealIdx + 1, normalized.length));
    setRevealedCount((n) => n + 1);
    onChange(assembleAnswer(groups, nextChars));
    onHintUsed?.();
    activeInputRef.current?.focus();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;
    const raw = e.target.value;

    // Never strip or truncate while mobile IME composition is active
    if (composingRef.current || (e.nativeEvent as InputEvent).isComposing) {
      setRawValue(raw);
      setCursorPos(e.target.selectionStart ?? raw.length);
      onChange(assembleAnswer(groups, extractSlotChars(raw, expectedChars.length)));
      return;
    }

    const rawCursor = e.target.selectionStart ?? raw.length;
    const beforeCursorFiltered = extractSlotChars(raw.slice(0, rawCursor), expectedChars.length);
    applyRawValue(raw, beforeCursorFiltered.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (composingRef.current || e.nativeEvent.isComposing || e.keyCode === 229) return;
      e.stopPropagation();
      onSubmit?.();
      return;
    }
    if (disabled || readOnly || composingRef.current || e.nativeEvent.isComposing || e.keyCode === 229) {
      return;
    }

    if (numberShortcuts && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const idx = ["1", "2", "3", "4", "5", "6", "7"].indexOf(e.key);
      if (idx !== -1) {
        e.preventDefault();
        insertCharAtCursor(GERMAN_CHARS[idx]);
      }
    }
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLInputElement>) => {
    const el = activeInputRef.current;
    if (!el || disabled || readOnly) return;
    if (typeof document.elementsFromPoint === "function") {
      const stack = document.elementsFromPoint(e.clientX, e.clientY);
      const slotEl = stack.find((node) => node instanceof HTMLElement && node.dataset.slotIdx !== undefined);
      if (slotEl instanceof HTMLElement && slotEl.dataset.slotIdx !== undefined) {
        const tappedIdx = Number(slotEl.dataset.slotIdx);
        if (!Number.isNaN(tappedIdx)) {
          const clamped = Math.min(tappedIdx, el.value.length);
          el.setSelectionRange(clamped, clamped);
          setCursorPos(clamped);
          return;
        }
      }
    }
    syncCursorFromDom();
  };

  const isDash = variant === "dash";
  const isEvaluated = checkedCorrect !== null;
  const activeSlotIdx =
    cursorPos >= expectedChars.length ? expectedChars.length - 1 : Math.max(0, cursorPos);

  return (
    <div className="space-y-3">
      {/* Visual Letter Boxes / Dash Slots backed by ONE single native <input> */}
      <div className="relative">
        <input
          ref={activeInputRef}
          type="text"
          inputMode="text"
          enterKeyHint={isEvaluated ? "next" : "done"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={disabled}
          readOnly={readOnly}
          aria-label={`Type German answer (${expectedChars.length} letters)`}
          value={rawValue}
          onFocus={() => {
            setIsFocused(true);
            syncCursorFromDom();
          }}
          onBlur={() => setIsFocused(false)}
          onSelect={syncCursorFromDom}
          onKeyUp={syncCursorFromDom}
          onClick={handleOverlayClick}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={(e) => {
            composingRef.current = false;
            const raw = e.currentTarget.value;
            const rawCursor = e.currentTarget.selectionStart ?? raw.length;
            const beforeLen = extractSlotChars(raw.slice(0, rawCursor), expectedChars.length).length;
            applyRawValue(raw, beforeLen);
          }}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          className="absolute inset-0 z-10 h-full w-full cursor-text border-0 bg-transparent text-base text-transparent caret-transparent opacity-0 outline-none select-none"
        />

        <div
          aria-hidden="true"
          className={`flex max-w-full flex-wrap items-center gap-y-2 ${
            isDash ? "gap-x-2.5 sm:gap-x-3" : "gap-x-3 sm:gap-x-4"
          }`}
        >
          {groups.map((group, gIdx) => (
            <div
              key={gIdx}
              className={`inline-flex max-w-full items-center ${
                group.charCount <= 10 ? "flex-nowrap" : "flex-wrap gap-y-1.5"
              } ${isDash ? "gap-0.5" : "gap-1"}`}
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
                const isSlotActive = !disabled && !readOnly && isFocused && activeSlotIdx === slotIndex;

                let colorCls = isDash
                  ? "border-b-2 border-t-0 border-x-0 rounded-none bg-transparent text-foreground border-border"
                  : "rounded-md border bg-card text-foreground border-border";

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
                } else if (isSlotActive) {
                  colorCls = isDash
                    ? "border-b-2 border-t-0 border-x-0 rounded-none bg-muted/60 text-foreground border-accent-bar"
                    : "rounded-md border bg-card text-foreground border-accent-bar ring-1 ring-ring";
                }

                return (
                  <span
                    key={`ch-${slotIndex}`}
                    data-slot-idx={slotIndex}
                    className={`inline-flex items-center justify-center px-0 font-mono font-semibold select-none ${
                      isDash
                        ? "h-10 w-7 text-base sm:h-8 sm:w-6 sm:text-sm"
                        : "h-11 w-8 text-base sm:h-9 sm:w-8"
                    } ${colorCls}`}
                  >
                    {val || (isSlotActive && !isEvaluated ? (
                      <span className="h-4 w-0.5 bg-accent-bar motion-safe:animate-pulse" />
                    ) : (
                      ""
                    ))}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Tipp (Reveal Letter) Helper */}
      {!disabled && !readOnly && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleRevealLetter}
            className="inline-flex min-h-10 items-center gap-1 rounded-md border border-amber-400/50 bg-warning-soft px-2.5 text-xs font-medium text-on-warning-soft transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Reveal Letter{revealedCount > 0 ? ` (${revealedCount})` : ""}</span>
          </button>
          <span className="font-mono text-[11px] text-muted-foreground">
            {chars.length}/{expectedChars.length} letters
          </span>
        </div>
      )}

      {/* Docked Umlaut Keypad & 1-7 Toggle (hidden during readOnly feedback so verdict + CTA stay above mobile keyboard) */}
      {!disabled && !readOnly && (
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
                title={`Insert ${char}${numberShortcuts ? ` (Key ${idx + 1})` : ""}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertCharAtCursor(char)}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-md border border-border bg-card px-1.5 font-mono text-sm font-semibold text-foreground transition-colors hover:border-accent-bar hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0 sm:w-auto sm:min-w-8 sm:px-2 sm:text-xs"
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
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setNumberShortcuts((v) => !v)}
            className={`hidden h-8 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex ${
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
      )}
    </div>
  );
}
