import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Keyboard } from "lucide-react";

export const GERMAN_CHARS = ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"] as const;

interface GermanKeypadProps {
  inputRef: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}

export function GermanKeypad({ inputRef, value, onChange, disabled }: GermanKeypadProps) {
  const [numberShortcuts, setNumberShortcuts] = useState(true);
  const pendingSelectionRef = useRef<number | null>(null);
  const latestRef = useRef({ value, onChange, disabled, numberShortcuts });
  latestRef.current = { value, onChange, disabled, numberShortcuts };

  useLayoutEffect(() => {
    const nextPos = pendingSelectionRef.current;
    if (nextPos === null) return;
    pendingSelectionRef.current = null;
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    const clamped = Math.min(nextPos, el.value.length);
    el.setSelectionRange(clamped, clamped);
  }, [inputRef, value]);

  const handleInsert = useCallback(
    (char: string) => {
      const { value: curVal, onChange: emitChange, disabled: isDisabled } = latestRef.current;
      if (isDisabled) return;
      const el = inputRef.current;
      if (!el) {
        emitChange(curVal + char);
        return;
      }
      const start = el.selectionStart ?? curVal.length;
      const end = el.selectionEnd ?? curVal.length;
      const next = curVal.slice(0, start) + char + curVal.slice(end);
      pendingSelectionRef.current = start + char.length;
      emitChange(next);
      // Also refocus synchronously in case React already matches or input was blurred
      el.focus();
    },
    [inputRef]
  );

  useEffect(() => {
    const el = inputRef.current;
    if (!el || disabled || !numberShortcuts) return;

    const onKeyDown = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const idx = ["1", "2", "3", "4", "5", "6", "7"].indexOf(e.key);
      if (idx !== -1) {
        e.preventDefault();
        handleInsert(GERMAN_CHARS[idx]);
      }
    };

    el.addEventListener("keydown", onKeyDown);
    return () => el.removeEventListener("keydown", onKeyDown);
  }, [disabled, handleInsert, inputRef, numberShortcuts]);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-1.5"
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
            onClick={() => handleInsert(char)}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-md border border-border bg-card px-1.5 font-mono text-sm font-semibold text-foreground transition-colors hover:border-accent-bar hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0 sm:w-auto sm:min-w-8 sm:px-2 sm:text-xs"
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
  );
}
