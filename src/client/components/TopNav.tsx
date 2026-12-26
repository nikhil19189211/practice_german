import { BookMarked, Flame, KeyRound, Lock, LogIn, LogOut, Medal, Moon, Sun, Target, Trophy } from "lucide-react";
import type { UserProfile } from "../../shared/types.ts";

interface TopNavProps {
  user: UserProfile;
  weakCount: number;
  pendingFriendRequests?: number;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenLeaderboard: () => void;
  onOpenVault: () => void;
  onOpenAuth: () => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  onGoHome: () => void;
}

function SprachwerkMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
      <rect x="3" y="14" width="4.5" height="7" rx="1" fill="currentColor" opacity="0.55" />
      <rect x="9.75" y="9" width="4.5" height="12" rx="1" fill="currentColor" opacity="0.8" />
      <rect x="16.5" y="3" width="4.5" height="18" rx="1" fill="currentColor" />
    </svg>
  );
}

export function TopNav({
  user,
  weakCount,
  pendingFriendRequests = 0,
  darkMode,
  onToggleDark,
  onOpenLeaderboard,
  onOpenVault,
  onOpenAuth,
  onOpenChangePassword,
  onLogout,
  onGoHome,
}: TopNavProps) {
  const goalPct = Math.min(100, Math.round((user.dailyXpEarned / Math.max(1, user.dailyGoalXp)) * 100));

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-5">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-md pr-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 sm:gap-2"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-on-primary">
            <SprachwerkMark />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-xs font-bold text-foreground sm:text-sm">
              Sprachwerk
            </span>
            <span className="hidden text-[11px] font-medium text-muted-foreground sm:inline">
              A1–C2 Exam Studio
            </span>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-2 sm:gap-1.5">
          <div
            className="hidden h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border bg-muted px-2 font-mono text-[11px] font-medium text-foreground sm:flex"
            title={`Streak: ${user.streakCount}d (Longest: ${user.longestStreak}d)`}
          >
            <Flame className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>{user.streakCount}d</span>
          </div>

          <div
            className="hidden h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border bg-muted px-2 font-mono text-[11px] font-medium text-foreground md:flex"
            title="Daily XP goal progress"
          >
            <Target className="h-3.5 w-3.5 shrink-0 text-accent-bar" aria-hidden="true" />
            <span>
              {user.dailyXpEarned}/{user.dailyGoalXp} ({goalPct}%)
            </span>
          </div>

          <div className="flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-foreground sm:px-2 sm:text-[11px]">
            <Trophy className="h-3 w-3 shrink-0 text-muted-foreground sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>
              {user.xp}
              <span className="hidden min-[380px]:inline"> XP</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label={`Leaderboard${pendingFriendRequests > 0 ? `, ${pendingFriendRequests} friend requests` : ""}`}
            title="Global & Friends Leaderboard"
            className="relative hidden h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
          >
            <Medal className="h-3.5 w-3.5 shrink-0 text-accent-bar" aria-hidden="true" />
            <span>Ranks</span>
            {user.isGuest && <Lock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />}
            {pendingFriendRequests > 0 && (
              <span className="rounded bg-accent px-1 py-0.5 font-mono text-[10px] font-semibold text-on-accent">
                {pendingFriendRequests}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenVault}
            aria-label={`Mistakes Vault${weakCount > 0 ? `, ${weakCount} items` : ""}`}
            className="relative hidden h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            title="Practice missed vocabulary & translations"
          >
            <BookMarked className="h-3.5 w-3.5 shrink-0 text-destructive dark:text-rose-400" aria-hidden="true" />
            <span>Mistakes</span>
            {user.isGuest && <Lock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />}
            {weakCount > 0 && (
              <span className="rounded bg-destructive px-1 py-0.5 font-mono text-[10px] font-semibold text-on-destructive">
                {weakCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:w-8"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" aria-hidden="true" /> : <Moon className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>

          {user.isGuest ? (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label="Sign In"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-xs font-medium text-on-primary transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:h-8 sm:w-auto sm:px-3"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="hidden flex-col text-right leading-tight sm:flex">
                <span className="text-xs font-semibold text-foreground">
                  {user.displayName}
                </span>
                {user.username && (
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {user.username}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenChangePassword}
                aria-label="Change password"
                title="Change password"
                className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:w-8"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {!user.isGuest && (
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 border-t border-border/60 px-2.5 py-1 text-[11px] sm:hidden">
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            <span className="truncate font-semibold text-foreground">{user.displayName}</span>
            {user.username && (
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                {user.username}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-0.5 text-foreground">
              <Flame className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              {user.streakCount}d
            </span>
            <span>
              {user.dailyXpEarned}/{user.dailyGoalXp} ({goalPct}%)
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
