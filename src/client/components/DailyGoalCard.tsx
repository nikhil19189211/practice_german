import { Download, Flame, Target } from "lucide-react";
import type { UserProfile } from "../../shared/types.ts";

interface DailyGoalCardProps {
  user: UserProfile;
  onUpdateGoal: (goal: number) => Promise<void>;
  onExportBackup?: () => void;
  showStreak?: boolean;
}

/** Displays and updates the user's daily XP goal target. */
export function DailyGoalCard({
  user,
  onUpdateGoal,
  onExportBackup,
  showStreak = false,
}: DailyGoalCardProps) {
  const pct =
    user.dailyGoalXp > 0
      ? Math.min(100, Math.round((user.dailyXpEarned / user.dailyGoalXp) * 100))
      : 0;

  return (
    <div className="rounded-lg border border-border bg-card p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5 text-accent-bar" aria-hidden="true" />
          <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Daily XP Goal
          </h3>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold">
          {showStreak && (
            <span className="inline-flex items-center gap-0.5 text-foreground">
              <Flame className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              {user.streakCount}d
            </span>
          )}
          <span className="text-on-accent-soft">
            {user.dailyXpEarned}/{user.dailyGoalXp} ({pct}%)
          </span>
        </div>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full w-full origin-left rounded-full bg-accent-bar transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>

      <div className="mt-2.5 flex gap-1.5">
        {[100, 150, 250].map((goal) => (
          <button
            key={goal}
            type="button"
            disabled={user.isGuest}
            onClick={() => void onUpdateGoal(goal)}
            className={`min-h-10 flex-1 rounded-md border font-mono text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0 ${
              user.dailyGoalXp === goal
                ? "border-accent bg-accent-soft text-on-accent-soft"
                : "border-border text-muted-foreground hover:bg-muted disabled:opacity-50"
            }`}
          >
            {goal} XP
          </button>
        ))}
      </div>

      {user.isGuest && (
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          Sign in to customize and sync your daily XP target.
        </p>
      )}

      {onExportBackup && (
        <button
          type="button"
          onClick={onExportBackup}
          className="mt-2.5 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted/50 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export JSON Backup</span>
        </button>
      )}
    </div>
  );
}
