import { useCallback, useEffect, useState, type RefObject } from "react";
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

  const handleInsert = useCallback(
    (char: string) => {
      if (disabled) return;
      const el = inputRef.current;
      if (!el) {
        onChange(value + char);
        return;
      }
      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      const next = value.slice(0, start) + char + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + 1, start + 1);
      });
    },
    [disabled, inputRef, onChange, value]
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
      className="flex flex-wrap items-center justify-between gap-2"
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
            onClick={() => handleInsert(char)}
            className="inline-flex min-w-9 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-sm font-semibold text-slate-800 shadow-xs transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-500 dark:hover:bg-slate-700"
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
            ? "border-indigo-300 bg-indigo-100/70 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
            : "border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
        }`}
        title="Toggle 1-7 number keys inserting ä, ö, ü, ß, Ä, Ö, Ü while typing"
      >
        <Keyboard className="h-3 w-3" />
        <span>1–7 Keys: {numberShortcuts ? "ON" : "OFF"}</span>
      </button>
    </div>
  );
}
