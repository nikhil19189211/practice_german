import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

interface ExplanationToggleProps {
  label?: string;
  hideLabel?: string;
  children: ReactNode;
  className?: string;
  enableShortcutKey?: boolean;
  defaultOpen?: boolean;
}

export function ExplanationToggle({
  label = "See Explanation",
  hideLabel = "Hide Explanation",
  children,
  className = "",
  enableShortcutKey = true,
  defaultOpen = false,
}: ExplanationToggleProps) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (defaultOpen) setOpen(true);
  }, [defaultOpen]);

  useEffect(() => {
    if (!enableShortcutKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        ((target.tagName === "INPUT" && !(target as HTMLInputElement).readOnly) ||
          (target.tagName === "TEXTAREA" && !(target as HTMLTextAreaElement).readOnly) ||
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
        className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
      >
        <Info className="h-3.5 w-3.5 text-accent-bar" aria-hidden="true" />
        <span>{open ? hideLabel : label}</span>
        {enableShortcutKey && (
          <kbd className="hidden rounded bg-muted px-1 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground md:inline-block">
            E
          </kbd>
        )}
        {open ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="mt-2 rounded-md border border-border bg-card p-3 text-xs leading-relaxed text-foreground">
          {children}
        </div>
      )}
    </div>
  );
}
