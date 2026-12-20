import type { ReactNode } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

interface RunnerShellProps {
  maxWidth?: "4xl" | "5xl" | "6xl";
  onBack: () => void;
  backLabel?: string;
  backDisabled?: boolean;
  badgeText: string;
  rightSlot?: ReactNode;
  children: ReactNode;
}

const MAX_WIDTH_MAP: Record<NonNullable<RunnerShellProps["maxWidth"]>, string> = {
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
};

/**
 * Compact minimal layout frame shared across all 6 exercise runners.
 */
export function RunnerShell({
  maxWidth = "4xl",
  onBack,
  backLabel = "Back to Topic",
  backDisabled = false,
  badgeText,
  rightSlot,
  children,
}: RunnerShellProps) {
  return (
    <div className={`mx-auto ${MAX_WIDTH_MAP[maxWidth]} space-y-3.5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          disabled={backDisabled}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {rightSlot}
          <span className="rounded-md border border-border bg-muted px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground">
            {badgeText}
          </span>
        </div>
      </div>

      {children}
    </div>
  );
}

export interface TaskSwitcherItem {
  id: string;
  label: string;
  done: boolean;
}

interface TaskSwitcherProps {
  items: TaskSwitcherItem[];
  activeIdx: number;
  onSelect: (idx: number) => void;
  shortcutHint?: string;
}

/**
 * Compact horizontal-scrolling task/clip/part selector.
 */
export function TaskSwitcher({
  items,
  activeIdx,
  onSelect,
  shortcutHint,
}: TaskSwitcherProps) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
        {items.map((item, idx) => {
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onSelect(idx)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0 ${
                isCurrent
                  ? "border-primary bg-primary text-on-primary"
                  : item.done
                    ? "border-accent/40 bg-accent-soft text-on-accent-soft"
                    : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              <span>{item.label}</span>
              {item.done && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {shortcutHint && (
        <span className="hidden text-[11px] text-muted-foreground md:inline">
          {shortcutHint}
        </span>
      )}
    </div>
  );
}
