import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Flame,
  Globe,
  Medal,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  LeaderboardPeriod,
  LeaderboardResponse,
  LeaderboardScope,
  UserProfile,
} from "../../shared/types.ts";
import { addFriendApi, fetchLeaderboardApi, removeFriendApi } from "../utils/api.ts";

interface LeaderboardViewProps {
  user: UserProfile;
  onBack: () => void;
  onOpenAuth: (reason: string) => void;
}

const PERIOD_LABELS: Record<LeaderboardPeriod, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

export function LeaderboardView({ user, onBack, onOpenAuth }: LeaderboardViewProps) {
  const [scope, setScope] = useState<LeaderboardScope>("global");
  const [period, setPeriod] = useState<LeaderboardPeriod>("weekly");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [friendUsername, setFriendUsername] = useState("");
  const [friendBusy, setFriendBusy] = useState(false);
  const [friendMsg, setFriendMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadBoard = useCallback(async () => {
    if (scope === "friends" && user.isGuest) {
      setData(null);
      setLoading(false);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchLeaderboardApi(scope, period);
      setData(res);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load leaderboard.");
    } finally {
      setLoading(false);
    }
  }, [period, scope, user.isGuest]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const handleCopyUsername = async () => {
    if (!user.username) return;
    try {
      await navigator.clipboard.writeText(user.username);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleAddFriend = async (e: FormEvent) => {
    e.preventDefault();
    if (user.isGuest) {
      onOpenAuth("Sign in or create a free account to add friends by username.");
      return;
    }
    const trimmed = friendUsername.trim();
    if (!trimmed) return;

    setFriendBusy(true);
    setFriendMsg(null);
    try {
      const res = await addFriendApi(trimmed);
      setFriendMsg({
        ok: true,
        text: `Added ${res.friend.displayName} (${res.friend.username}) to your Friends list.`,
      });
      setFriendUsername("");
      await loadBoard();
    } catch (err) {
      setFriendMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not add friend.",
      });
    } finally {
      setFriendBusy(false);
    }
  };

  const handleRemoveFriend = async (friendUserId: string, name: string) => {
    setFriendBusy(true);
    setFriendMsg(null);
    try {
      await removeFriendApi(friendUserId);
      setFriendMsg({ ok: true, text: `Removed ${name} from Friends.` });
      await loadBoard();
    } catch (err) {
      setFriendMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not remove friend.",
      });
    } finally {
      setFriendBusy(false);
    }
  };

  const entries = data?.entries ?? [];
  const myEntry = data?.myEntry ?? null;
  const myInEntries = myEntry ? entries.some((e) => e.userId === myEntry.userId) : false;

  return (
    <div className="mx-auto max-w-4xl space-y-3.5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Path</span>
        </button>

        {!user.isGuest && user.username && (
          <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1">
            <div className="leading-tight">
              <div className="text-xs font-semibold text-foreground">{user.displayName}</div>
              <div className="font-mono text-[10px] text-muted-foreground">{user.username}</div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyUsername()}
              aria-label="Copy your username"
              title="Copy username to share with friends"
              className="inline-flex h-7 items-center gap-1 rounded border border-border bg-muted px-2 font-mono text-[10px] font-medium text-foreground transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-accent-bar" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Main Leaderboard Card */}
      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <Medal className="h-4 w-4 text-accent-bar" aria-hidden="true" />
              <h1 className="font-heading text-base font-semibold text-foreground sm:text-lg">
                Leaderboard
              </h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {scope === "global"
                ? `Top learners by ${PERIOD_LABELS[period].toLowerCase()} XP (UTC)`
                : `Your Friends circle • ${PERIOD_LABELS[period]} XP (UTC)`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Global / Friends Toggle */}
            <div
              className="inline-flex rounded-md border border-border bg-muted p-0.5"
              role="group"
              aria-label="Leaderboard scope"
            >
              <button
                type="button"
                aria-pressed={scope === "global"}
                onClick={() => setScope("global")}
                className={`inline-flex min-h-9 items-center gap-1 rounded px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 ${
                  scope === "global"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Global</span>
              </button>
              <button
                type="button"
                aria-pressed={scope === "friends"}
                onClick={() => setScope("friends")}
                className={`inline-flex min-h-9 items-center gap-1 rounded px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 ${
                  scope === "friends"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Friends</span>
              </button>
            </div>

            {/* Daily / Weekly / Monthly Selector */}
            <div
              className="inline-flex rounded-md border border-border bg-muted p-0.5"
              role="group"
              aria-label="Leaderboard period"
            >
              {(["daily", "weekly", "monthly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={period === p}
                  onClick={() => setPeriod(p)}
                  className={`min-h-9 rounded px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 ${
                    period === p
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {PERIOD_LABELS[p]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Add Friend by Username */}
        {!user.isGuest && (
          <form onSubmit={handleAddFriend} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="add-friend-username" className="sr-only">
              Add friend by username
            </label>
            <input
              id="add-friend-username"
              type="text"
              value={friendUsername}
              onChange={(e) => setFriendUsername(e.target.value)}
              placeholder="Add friend by username (e.g. Anna#4829)"
              className="min-h-10 flex-1 rounded-md border border-border bg-card px-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:min-h-0"
            />
            <button
              type="submit"
              disabled={friendBusy || !friendUsername.trim()}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{friendBusy ? "Adding..." : "Add Friend"}</span>
            </button>
          </form>
        )}

        {friendMsg && (
          <p
            aria-live="polite"
            className={`mt-2 text-xs font-medium ${
              friendMsg.ok ? "text-on-accent-soft" : "text-on-destructive-soft"
            }`}
          >
            {friendMsg.text}
          </p>
        )}

        {/* Guest Prompt */}
        {user.isGuest && scope === "friends" ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 p-6 text-center">
            <Users className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <h2 className="mt-2 font-heading text-sm font-semibold text-foreground">
              Sign in to add friends
            </h2>
            <p className="mt-0.5 max-w-sm text-xs text-muted-foreground">
              Registered accounts get a unique <span className="font-mono">Name#1234</span> username to compete on Friends leaderboards.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenAuth("Create a free account to get your username and add friends.")
              }
              className="mt-3 min-h-9 rounded-md bg-accent px-3.5 text-xs font-medium text-on-accent hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Create Account / Sign In
            </button>
          </div>
        ) : loading ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            Loading {PERIOD_LABELS[period].toLowerCase()} rankings...
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="mt-3 rounded-md border border-destructive/30 bg-destructive-soft p-3 text-xs text-on-destructive-soft"
          >
            {loadError}
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {/* My Rank Summary if signed in */}
            {myEntry && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent/35 bg-accent-soft/60 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-on-accent-soft">
                    Your Rank: #{myEntry.rank}
                  </span>
                  <span className="text-muted-foreground">•</span>
                  <span className="font-medium text-foreground">
                    {myEntry.displayName}{" "}
                    <span className="font-mono text-[11px] text-muted-foreground">
                      ({myEntry.username})
                    </span>
                  </span>
                </div>
                <div className="font-mono font-semibold text-on-accent-soft">
                  +{myEntry.periodXp} XP ({PERIOD_LABELS[period]})
                </div>
              </div>
            )}

            {entries.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center text-xs text-muted-foreground">
                No learners ranked yet for this period. Complete any module to earn XP!
              </div>
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                {entries.map((entry) => {
                  const medalCls =
                    entry.rank === 1
                      ? "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                      : entry.rank === 2
                        ? "bg-slate-200 text-slate-900 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                        : entry.rank === 3
                          ? "bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800"
                          : "bg-muted text-muted-foreground border-border";

                  return (
                    <div
                      key={entry.userId}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 text-xs ${
                        entry.isCurrentUser ? "bg-accent-soft/35" : "bg-card"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border font-mono text-[11px] font-semibold ${medalCls}`}
                        >
                          {entry.rank}
                        </span>
                        <div className="min-w-0 leading-tight">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-foreground">
                              {entry.displayName}
                            </span>
                            {entry.isCurrentUser && (
                              <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.2 font-mono text-[10px] font-semibold text-on-accent-soft">
                                YOU
                              </span>
                            )}
                            {scope === "global" && entry.isFriend && !entry.isCurrentUser && (
                              <span className="shrink-0 rounded bg-muted px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground">
                                FRIEND
                              </span>
                            )}
                          </div>
                          <div className="truncate font-mono text-[10px] text-muted-foreground">
                            {entry.username}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className="hidden items-center gap-1 font-mono text-[11px] text-muted-foreground sm:inline-flex"
                          title="Current streak"
                        >
                          <Flame className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                          {entry.streakCount}d
                        </span>
                        <div className="text-right leading-tight">
                          <div className="font-mono text-xs font-semibold text-foreground">
                            {entry.periodXp.toLocaleString()} XP
                          </div>
                          <div className="font-mono text-[10px] text-muted-foreground">
                            {entry.totalXp.toLocaleString()} total
                          </div>
                        </div>
                        {scope === "friends" && entry.isFriend && !entry.isCurrentUser && (
                          <button
                            type="button"
                            disabled={friendBusy}
                            onClick={() => void handleRemoveFriend(entry.userId, entry.displayName)}
                            aria-label={`Remove ${entry.displayName}`}
                            title="Remove friend"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-border bg-card text-muted-foreground transition hover:border-destructive hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {!myInEntries && myEntry && (
                  <div className="flex items-center justify-between gap-2.5 bg-accent-soft/35 px-3 py-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded border border-accent/40 bg-accent-soft px-1.5 font-mono text-[11px] font-semibold text-on-accent-soft">
                        {myEntry.rank}
                      </span>
                      <div className="min-w-0 leading-tight">
                        <div className="font-semibold text-foreground">{myEntry.displayName}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">
                          {myEntry.username}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-xs font-semibold text-foreground">
                      {myEntry.periodXp.toLocaleString()} XP
                    </div>
                  </div>
                )}
              </div>
            )}

            {scope === "friends" && entries.length <= 1 && !user.isGuest && (
              <p className="pt-1 text-center text-[11px] text-muted-foreground">
                Share your username (<span className="font-mono font-medium text-foreground">{user.username}</span>) or enter a friend&apos;s username above to compare rankings.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
