import type { RefObject } from "react";

const GERMAN_CHARS = ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"] as const;

interface GermanKeypadProps {
  inputRef: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}

export function GermanKeypad({ inputRef, value, onChange, disabled }: GermanKeypadProps) {
  const handleInsert = (char: string) => {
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
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="German special characters">
      <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
        Sonderzeichen:
      </span>
      {GERMAN_CHARS.map((char) => (
        <button
          key={char}
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => handleInsert(char)}
          className="min-w-8 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-sm font-semibold text-slate-800 shadow-xs transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-500 dark:hover:bg-slate-700"
        >
          {char}
        </button>
      ))}
    </div>
  );
}
