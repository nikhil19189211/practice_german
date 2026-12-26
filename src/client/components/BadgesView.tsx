import { ArrowLeft, Award, CheckCircle2, Download, Lock } from "lucide-react";
import type { UserProgressSnapshot } from "../../shared/types.ts";
import { exportBackupSnapshot } from "../utils/backup.ts";

interface BadgesViewProps {
  snapshot: UserProgressSnapshot;
  onBack: () => void;
}

/** Dedicated mobile/full view displaying earned and locked achievements. */
export function BadgesView({ snapshot, onBack }: BadgesViewProps) {
  const earned = snapshot.achievements.filter((a) => Boolean(a.unlockedAt));
  const locked = snapshot.achievements.filter((a) => !a.unlockedAt);
  const total = snapshot.achievements.length;
  const pct = total > 0 ? Math.round((earned.length / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Path</span>
        </button>
      </div>

      {/* Summary */}
      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <h1 className="font-heading text-base font-semibold text-foreground sm:text-lg">
              Badges & Achievements
            </h1>
          </div>
          <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
            {earned.length}/{total}
          </span>
        </div>

        <p className="mt-0.5 text-xs text-muted-foreground">
          {pct}% unlocked • {snapshot.user.xp.toLocaleString()} total XP • {snapshot.user.longestStreak}d best streak
        </p>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full w-full origin-left rounded-full bg-amber-500 transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
      </div>

      {/* Earned */}
      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <h2 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Earned ({earned.length})
        </h2>
        {earned.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Complete a module or hit your daily goal to earn your first badge.
          </p>
        ) : (
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {earned.map((badge) => (
              <div
                key={badge.id}
                className="flex items-start gap-2.5 rounded-md border border-amber-400/50 bg-warning-soft p-2.5 text-on-warning-soft"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{badge.title}</div>
                  <div className="mt-0.5 text-[11px] opacity-85">{badge.description}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Locked */}
      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <h2 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Up Next ({locked.length})
        </h2>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {locked.map((badge) => (
            <div
              key={badge.id}
              className="flex items-start gap-2.5 rounded-md border border-border bg-muted/40 p-2.5 text-muted-foreground"
            >
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground">{badge.title}</div>
                <div className="mt-0.5 text-[11px]">{badge.description}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* JSON Export Backup */}
      <div className="rounded-lg border border-border bg-card p-3.5">
        <button
          type="button"
          onClick={() => exportBackupSnapshot(snapshot)}
          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted/50 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export JSON Progress Backup</span>
        </button>
      </div>
    </div>
  );
}
