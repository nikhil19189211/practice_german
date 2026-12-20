import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

interface ExplanationToggleProps {
  label?: string;
  hideLabel?: string;
  children: ReactNode;
  className?: string;
  enableShortcutKey?: boolean;
}

export function ExplanationToggle({
  label = "See Explanation",
  hideLabel = "Hide Explanation",
  children,
  className = "",
  enableShortcutKey = true,
}: ExplanationToggleProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!enableShortcutKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;
      if (e.key.toLowerCase() === "e" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableShortcutKey]);

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300/80 bg-white/85 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:text-indigo-300"
      >
        <Info className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
        <span>{open ? hideLabel : label}</span>
        {enableShortcutKey && (
          <kbd className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            E
          </kbd>
        )}
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="mt-2.5 rounded-xl border border-slate-200/90 bg-white/90 p-3 text-xs leading-relaxed text-slate-700 shadow-2xs dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-200">
          {children}
        </div>
      )}
    </div>
  );
}
