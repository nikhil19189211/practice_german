import { BookMarked, Flame, GraduationCap, LogIn, LogOut, Moon, Sun, Target, Trophy } from "lucide-react";
import { getRankTitle } from "../../shared/progression.ts";
import type { UserProfile } from "../../shared/types.ts";

interface TopNavProps {
  user: UserProfile;
  weakCount: number;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenVault: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onGoHome: () => void;
}

export function TopNav({
  user,
  weakCount,
  darkMode,
  onToggleDark,
  onOpenVault,
  onOpenAuth,
  onLogout,
  onGoHome,
}: TopNavProps) {
  const goalPct = Math.min(100, Math.round((user.dailyXpEarned / Math.max(1, user.dailyGoalXp)) * 100));
  const rank = getRankTitle(user.xp);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="font-heading text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              GoetheMeister
            </div>
            <div className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
              A1–C2 Step-by-Step Exam Studio
            </div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div
            className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
            title={`Longest streak: ${user.longestStreak} days`}
          >
            <Flame className="h-4 w-4 text-amber-500" />
            <span className="font-mono">{user.streakCount}d</span>
          </div>

          <div
            className="hidden items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 md:flex"
            title="Daily XP goal progress"
          >
            <Target className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-mono">
              {user.dailyXpEarned}/{user.dailyGoalXp} XP ({goalPct}%)
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300">
            <Trophy className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span className="font-mono">{user.xp} XP</span>
            <span className="hidden text-indigo-500 sm:inline">• {rank}</span>
          </div>

          <button
            type="button"
            onClick={onOpenVault}
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            title="Practice missed vocabulary & translations"
          >
            <BookMarked className="h-4 w-4 text-rose-500" />
            <span className="hidden sm:inline">Mistakes</span>
            {weakCount > 0 && (
              <span className="rounded-full bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                {weakCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user.isGuest ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In / Sync</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-semibold text-slate-700 dark:text-slate-300 lg:inline">
                {user.displayName}
              </span>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
