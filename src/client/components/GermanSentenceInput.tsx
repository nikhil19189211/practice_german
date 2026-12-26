import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Sparkles } from "lucide-react";
import { GermanKeypad } from "./GermanKeypad.tsx";

interface GermanSentenceInputProps {
  /** Primary expected German translation (used for word-count & optional letter tips) */
  target: string;
  /** Resets text & tip state when sentence changes without unmounting the textarea */
  resetKey?: string;
  readOnly?: boolean;
  disabled?: boolean;
  checkedCorrect?: boolean | null;
  describedById?: string;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
  onSubmit?: () => void;
  onHintUsed?: () => void;
}

/**
 * Single auto-resizing German sentence editor for TranslationRunner.
 * Handles mobile IME composition safely, turns soft-keyboard Enter newlines into
 * submissions, and collapses hint/keypad rows during evaluation so feedback stays visible.
 */
export function GermanSentenceInput({
  target,
  resetKey,
  readOnly = false,
  disabled = false,
  checkedCorrect = null,
  describedById,
  textareaRef: externalRef,
  value,
  onChange,
  onSubmit,
  onHintUsed,
}: GermanSentenceInputProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const activeRef = externalRef ?? internalRef;
  const composingRef = useRef(false);
  const [revealedChars, setRevealedChars] = useState(0);

  const targetWords = useMemo(
    () => target.trim().split(/\s+/).filter(Boolean),
    [target]
  );

  const typedWords = useMemo(
    () => value.trim().split(/\s+/).filter(Boolean),
    [value]
  );

  useEffect(() => {
    composingRef.current = false;
    setRevealedChars(0);
  }, [target, resetKey]);

  // Focus on initial mount for desktop convenience
  useEffect(() => {
    if (!disabled && !readOnly) {
      activeRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-grow textarea height smoothly without extra scrollbars
  useLayoutEffect(() => {
    const el = activeRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(180, Math.max(52, el.scrollHeight))}px`;
  }, [activeRef, value]);

  const handleRevealHint = () => {
    if (disabled || readOnly || !target) return;
    const nextRevealed = Math.min(target.length, revealedChars + 1);
    setRevealedChars(nextRevealed);
    onHintUsed?.();

    // If current value is empty or a clean prefix of target, append next letter directly
    if (target.startsWith(value) && value.length < target.length) {
      let nextLen = value.length + 1;
      if (target[value.length] === " " && nextLen < target.length) {
        nextLen += 1;
      }
      onChange(target.slice(0, nextLen));
      setRevealedChars(Math.max(nextRevealed, nextLen));
    }
    activeRef.current?.focus();
  };

  const isEvaluated = checkedCorrect !== null;
  let borderCls =
    "border-border bg-card text-foreground focus:border-ring focus:ring-1 focus:ring-ring";
  if (isEvaluated) {
    borderCls = checkedCorrect
      ? "border-2 border-accent bg-accent-soft/50 text-foreground"
      : "border-2 border-destructive bg-destructive-soft/50 text-foreground";
  }

  return (
    <div className="space-y-2.5">
      <textarea
        ref={activeRef}
        rows={2}
        enterKeyHint={isEvaluated ? "next" : "send"}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="sentences"
        spellCheck={false}
        disabled={disabled}
        readOnly={readOnly}
        aria-label="Type your German translation"
        aria-invalid={checkedCorrect === false ? true : undefined}
        aria-describedby={isEvaluated && describedById ? describedById : undefined}
        placeholder="Type your German translation..."
        value={value}
        onCompositionStart={() => {
          composingRef.current = true;
        }}
        onCompositionEnd={(e) => {
          composingRef.current = false;
          if (disabled || readOnly) return;
          const cleaned = e.currentTarget.value.replace(/[\r\n]+/g, " ");
          if (cleaned !== value) {
            onChange(cleaned);
          }
        }}
        onChange={(e) => {
          if (disabled || readOnly) return;
          const nextVal = e.target.value;

          if (!composingRef.current && nextVal.includes("\n")) {
            const isSingleTrailingEnter =
              nextVal.length - value.length === 1 && nextVal.endsWith("\n");
            const cleaned = nextVal.replace(/[\r\n]+/g, isSingleTrailingEnter ? "" : " ");
            onChange(cleaned);
            if (isSingleTrailingEnter && cleaned.trim()) {
              onSubmit?.();
            }
            return;
          }

          onChange(nextVal);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (composingRef.current || e.nativeEvent.isComposing || e.keyCode === 229) {
              return;
            }
            e.stopPropagation();
            onSubmit?.();
          }
        }}
        className={`w-full resize-none rounded-md border px-3 py-2.5 font-sans text-base leading-relaxed outline-none transition-colors placeholder:text-muted-foreground sm:text-sm ${borderCls}`}
      />

      {/* Tip / Scaffold Strip + Docked Keypad (collapsed during evaluation so feedback stays above keyboard) */}
      {!disabled && !readOnly && (
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleRevealHint}
              className="inline-flex min-h-10 items-center gap-1 rounded-md border border-amber-400/50 bg-warning-soft px-2.5 text-xs font-medium text-on-warning-soft transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Reveal Letter{revealedChars > 0 ? ` (${revealedChars})` : ""}</span>
            </button>

            <span className="font-mono text-[11px] text-muted-foreground">
              {typedWords.length}/{targetWords.length} words
            </span>

            {revealedChars > 0 && (
              <span className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
                Starts: &ldquo;{target.slice(0, revealedChars)}&rdquo;
              </span>
            )}
          </div>

          <div className="rounded-md border border-border bg-muted/50 px-2.5 py-2">
            <GermanKeypad
              inputRef={activeRef}
              value={value}
              onChange={onChange}
            />
          </div>
        </>
      )}
    </div>
  );
}
