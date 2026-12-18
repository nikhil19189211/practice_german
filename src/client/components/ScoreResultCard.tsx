import { useEffect } from "react";
import confetti from "canvas-confetti";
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
}: ScoreResultCardProps) {
  useEffect(() => {
    if (!passed) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    confetti({
      particleCount: 70,
      spread: 65,
      origin: { y: 0.65 },
    });
  }, [passed]);

  return (
    <div
      className={`rounded-2xl border p-6 shadow-sm transition ${
        passed
          ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30"
          : "border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
              passed
                ? "bg-emerald-600 text-white"
                : "bg-amber-500 text-white"
            }`}
          >
            {passed ? <CheckCircle2 className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h3>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                  passed
                    ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-300"
                    : "bg-amber-600/15 text-amber-800 dark:text-amber-300"
                }`}
              >
                {score}% / {PASS_THRESHOLD}% min
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {subtitle ??
                (passed
                  ? "Geschafft! You cleared the 85% Goethe mastery gate and unlocked the next step."
                  : `You scored ${score}%. Reach at least ${PASS_THRESHOLD}% to unlock the next stage.`)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 shadow-xs dark:border-indigo-900/60 dark:bg-slate-900">
          <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">XP Earned</div>
            <div className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">
              +{xpEarned} XP
            </div>
          </div>
        </div>
      </div>

      {submitError && (
        <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          {submitError}
        </div>
      )}

      {newlyEarnedBadges.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {newlyEarnedBadges.map((badge) => (
            <div
              key={badge.id}
              className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-100/80 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
            >
              <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Badge Unlocked: {badge.title}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        {passed && canContinueNext && (
          <button
            type="button"
            onClick={onContinueNext}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <span>Continue to Next Step</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onRetry}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            passed
              ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              : "bg-indigo-600 text-white hover:bg-indigo-700"
          }`}
        >
          <RotateCcw className="h-4 w-4" />
          <span>{passed ? "Practice Again" : "Retry to Pass (≥85%)"}</span>
        </button>
        <button
          type="button"
          onClick={onBackToTopic}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Back to Topic Overview
        </button>
      </div>
    </div>
  );
}
