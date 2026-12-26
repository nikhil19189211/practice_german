import { useEffect } from "react";
import { ArrowRight, Award, CheckCircle2, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { PASS_THRESHOLD, type AchievementBadge } from "../../shared/types.ts";

interface ScoreResultCardProps {
  score: number;
  passed: boolean;
  xpEarned: number;
  newlyEarnedBadges: AchievementBadge[];
  title: string;
  subtitle?: string;
  canContinueNext: boolean;
  onRetry: () => void;
  onContinueNext: () => void;
  onBackToTopic: () => void;
  submitError?: string | null;
  loading?: boolean;
}

export function ScoreResultCard({
  score,
  passed,
  xpEarned,
  newlyEarnedBadges,
  title,
  subtitle,
  canContinueNext,
  onRetry,
  onContinueNext,
  onBackToTopic,
  submitError,
  loading = false,
}: ScoreResultCardProps) {
  useEffect(() => {
    if (loading || !passed) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let cancelled = false;
    let resetFn: (() => void) | undefined;
    void import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      resetFn = () => confetti.reset();
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.65 },
        disableForReducedMotion: true,
      });
    });

    return () => {
      cancelled = true;
      resetFn?.();
    };
  }, [loading, passed]);

  if (loading) {
    return (
      <div
        aria-live="polite"
        className="rounded-lg border border-border bg-card p-4 transition"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-accent-bar">
              <Sparkles className="h-5 w-5 animate-pulse" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-heading text-base font-semibold text-foreground">{title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Grading answers & claiming XP reward...
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start rounded-md border border-border bg-muted px-3 py-1.5 sm:self-auto">
            <span className="font-mono text-xs font-medium text-muted-foreground">Saving...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      className={`rounded-lg border p-4 transition ${
        passed
          ? "border-accent/40 bg-accent-soft"
          : "border-amber-400/50 bg-warning-soft"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
              passed ? "bg-accent text-on-accent" : "bg-amber-600 text-white"
            }`}
          >
            {passed ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <XCircle className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-base font-semibold text-foreground">{title}</h3>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ${
                  passed ? "bg-card text-on-accent-soft" : "bg-card text-on-warning-soft"
                }`}
              >
                {score}% / {PASS_THRESHOLD}% min
              </span>
            </div>
            <p className="mt-0.5 text-xs text-foreground/85">
              {subtitle ??
                (passed
                  ? "Geschafft! 85% mastery gate cleared."
                  : `Scored ${score}%. No XP for failed attempts — reach ${PASS_THRESHOLD}% to earn XP and unlock next stage.`)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start rounded-md border border-border bg-card px-3 py-1.5 sm:self-auto">
          <Sparkles className="h-4 w-4 text-accent-bar" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold text-foreground">
            +{xpEarned} XP
          </span>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-3 rounded-md border border-destructive/30 bg-destructive-soft px-3 py-2 text-xs text-on-destructive-soft"
        >
          {submitError}
        </div>
      )}

      {newlyEarnedBadges.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {newlyEarnedBadges.map((badge) => (
            <div
              key={badge.id}
              className="flex items-center gap-1.5 rounded-md border border-amber-400/50 bg-card px-2.5 py-1 text-[11px] font-medium text-on-warning-soft"
            >
              <Award className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>Badge: {badge.title}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {passed && canContinueNext && (
          <button
            type="button"
            onClick={onContinueNext}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3.5 text-xs font-medium text-on-accent transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto"
          >
            <span>Continue Next</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onRetry}
          className={`inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md px-3.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto ${
            passed
              ? "border border-border bg-card text-foreground hover:bg-muted"
              : "bg-primary text-on-primary hover:opacity-90"
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{passed ? "Practice Again" : "Retry (≥85%)"}</span>
        </button>
        <button
          type="button"
          onClick={onBackToTopic}
          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto"
        >
          Back to Topic
        </button>
      </div>
    </div>
  );
}
