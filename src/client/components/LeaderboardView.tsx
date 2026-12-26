import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Flame,
  Globe,
  Medal,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  FriendRequestsResponse,
  FriendSearchResult,
  LeaderboardPeriod,
  LeaderboardResponse,
  LeaderboardScope,
  UserProfile,
} from "../../shared/types.ts";
import {
  cancelFriendRequestApi,
  fetchFriendRequestsApi,
  fetchLeaderboardApi,
  removeFriendApi,
  respondFriendRequestApi,
  searchFriendsApi,
  sendFriendRequestApi,
} from "../utils/api.ts";
import { DailyGoalCard } from "./DailyGoalCard.tsx";

interface LeaderboardViewProps {
  user: UserProfile;
  onBack: () => void;
  onOpenAuth: (reason: string) => void;
  onSyncSnapshot?: () => void;
  onUpdateGoal?: (goal: number) => Promise<void>;
}

const PERIOD_LABELS: Record<LeaderboardPeriod, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

export function LeaderboardView({
  user,
  onBack,
  onOpenAuth,
  onSyncSnapshot,
  onUpdateGoal,
}: LeaderboardViewProps) {
  const [scope, setScope] = useState<LeaderboardScope>("global");
  const [period, setPeriod] = useState<LeaderboardPeriod>("weekly");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FriendSearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);

  const [requests, setRequests] = useState<FriendRequestsResponse>({
    incoming: [],
    outgoing: [],
  });
  const [friendBusy, setFriendBusy] = useState(false);
  const [friendMsg, setFriendMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const searchSeqRef = useRef(0);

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

  const loadRequests = useCallback(async () => {
    if (user.isGuest) {
      setRequests({ incoming: [], outgoing: [] });
      return;
    }
    try {
      const res = await fetchFriendRequestsApi();
      setRequests(res);
    } catch {
      // Non-blocking
    }
  }, [user.isGuest]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const runSearch = useCallback(
    async (query: string) => {
      if (user.isGuest) return;
      const trimmed = query.trim();
      const seq = ++searchSeqRef.current;
      if (trimmed.length < 2) {
        setSearchResults(null);
        setSearching(false);
        return;
      }
      setSearching(true);
      try {
        const res = await searchFriendsApi(trimmed);
        if (seq === searchSeqRef.current) {
          setSearchResults(res.results);
        }
      } catch (err) {
        if (seq === searchSeqRef.current) {
          setFriendMsg({
            ok: false,
            text: err instanceof Error ? err.message : "Search failed.",
          });
        }
      } finally {
        if (seq === searchSeqRef.current) {
          setSearching(false);
        }
      }
    },
    [user.isGuest]
  );

  // Debounced live search as user types >= 2 chars
  useEffect(() => {
    if (user.isGuest) return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      void runSearch(trimmed);
    }, 250);
    return () => clearTimeout(timer);
  }, [runSearch, searchQuery, user.isGuest]);

  const refreshAll = async () => {
    await Promise.all([
      loadBoard(),
      loadRequests(),
      searchQuery.trim().length >= 2 ? runSearch(searchQuery) : Promise.resolve(),
    ]);
    onSyncSnapshot?.();
  };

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

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (user.isGuest) {
      onOpenAuth("Sign in or create a free account to search users and send friend requests.");
      return;
    }
    await runSearch(searchQuery);
  };

  const handleSendRequest = async (username: string) => {
    setFriendBusy(true);
    setFriendMsg(null);
    try {
      const res = await sendFriendRequestApi(username);
      setFriendMsg({
        ok: true,
        text:
          res.status === "accepted"
            ? `Mutual request accepted! ${res.friend.displayName} (${res.friend.username}) is now your friend.`
            : `Friend request sent to ${res.friend.displayName} (${res.friend.username}).`,
      });
      await refreshAll();
    } catch (err) {
      setFriendMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not send friend request.",
      });
    } finally {
      setFriendBusy(false);
    }
  };

  const handleRespond = async (
    requesterUserId: string,
    name: string,
    action: "accept" | "decline"
  ) => {
    setFriendBusy(true);
    setFriendMsg(null);
    try {
      await respondFriendRequestApi(requesterUserId, action);
      setFriendMsg({
        ok: true,
        text:
          action === "accept"
            ? `Accepted ${name}. You now appear on each other's Friends leaderboard.`
            : `Declined request from ${name}.`,
      });
      await refreshAll();
    } catch (err) {
      setFriendMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not update request.",
      });
    } finally {
      setFriendBusy(false);
    }
  };

  const handleCancelRequest = async (targetUserId: string, name: string) => {
    setFriendBusy(true);
    setFriendMsg(null);
    try {
      await cancelFriendRequestApi(targetUserId);
      setFriendMsg({ ok: true, text: `Cancelled request to ${name}.` });
      await refreshAll();
    } catch (err) {
      setFriendMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not cancel request.",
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
      setFriendMsg({ ok: true, text: `Removed ${name} from both Friends lists.` });
      await refreshAll();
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

      {/* Mobile Daily XP Goal Card */}
      {onUpdateGoal && (
        <div className="sm:hidden">
          <DailyGoalCard user={user} onUpdateGoal={onUpdateGoal} showStreak />
        </div>
      )}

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
                : `Mutual Friends • ${PERIOD_LABELS[period]} XP (UTC)`}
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
                {requests.incoming.length > 0 && (
                  <span className="rounded bg-accent px-1 py-0.5 font-mono text-[10px] font-semibold text-on-accent">
                    {requests.incoming.length}
                  </span>
                )}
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

        {/* Search Users & Send Friend Request */}
        {!user.isGuest && (
          <div className="mt-3 space-y-2.5">
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="search-friend-username" className="sr-only">
                Search username to send friend request
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="search-friend-username"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search username (e.g. Anna or Anna#4829)"
                  className="min-h-11 w-full rounded-md border border-border bg-card pr-3 pl-8 font-mono text-base text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:min-h-0 sm:text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={searching || searchQuery.trim().length < 2}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{searching ? "Searching..." : "Search"}</span>
              </button>
            </form>

            {/* Search Results */}
            {searchResults !== null && (
              <div className="rounded-md border border-border bg-muted/35 p-2">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                  <span>Search Results ({searchResults.length})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchResults(null);
                    }}
                    className="text-[11px] underline hover:text-foreground"
                  >
                    Clear
                  </button>
                </div>
                {searchResults.length === 0 ? (
                  <p className="py-1.5 text-xs text-muted-foreground">
                    No users found matching "{searchQuery.trim()}".
                  </p>
                ) : (
                  <div className="divide-y divide-border overflow-hidden rounded border border-border bg-card">
                    {searchResults.map((r) => (
                      <div
                        key={r.userId}
                        className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0 leading-tight">
                          <div className="font-semibold text-foreground">{r.displayName}</div>
                          <div className="font-mono text-[10px] text-muted-foreground">
                            {r.username} • {r.totalXp.toLocaleString()} XP
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {r.relation === "none" && (
                            <button
                              type="button"
                              disabled={friendBusy}
                              onClick={() => void handleSendRequest(r.username)}
                              className="inline-flex min-h-10 items-center gap-1 rounded bg-primary px-3 text-[11px] font-medium text-on-primary transition hover:opacity-90 disabled:opacity-50 sm:h-7 sm:min-h-0 sm:px-2.5"
                            >
                              <UserPlus className="h-3 w-3" aria-hidden="true" />
                              <span>Send Request</span>
                            </button>
                          )}
                          {r.relation === "pending_sent" && (
                            <>
                              <span className="rounded bg-muted px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                                Requested
                              </span>
                              <button
                                type="button"
                                disabled={friendBusy}
                                onClick={() => void handleCancelRequest(r.userId, r.displayName)}
                                className="min-h-10 rounded border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:bg-muted sm:h-7 sm:min-h-0 sm:px-2"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                          {r.relation === "pending_received" && (
                            <>
                              <button
                                type="button"
                                disabled={friendBusy}
                                onClick={() =>
                                  void handleRespond(r.userId, r.displayName, "accept")
                                }
                                className="min-h-10 rounded bg-accent px-3 text-[11px] font-medium text-on-accent hover:opacity-90 sm:h-7 sm:min-h-0 sm:px-2.5"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={friendBusy}
                                onClick={() =>
                                  void handleRespond(r.userId, r.displayName, "decline")
                                }
                                className="min-h-10 rounded border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:bg-muted sm:h-7 sm:min-h-0 sm:px-2"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {r.relation === "friends" && (
                            <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-on-accent-soft">
                              Friends
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Incoming & Outgoing Pending Requests */}
            {(requests.incoming.length > 0 || requests.outgoing.length > 0) && (
              <div className="space-y-2 rounded-md border border-border bg-muted/35 p-2.5">
                {requests.incoming.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-on-accent-soft">
                      Incoming Friend Requests ({requests.incoming.length})
                    </div>
                    <div className="divide-y divide-border overflow-hidden rounded border border-border bg-card">
                      {requests.incoming.map((req) => (
                        <div
                          key={req.userId}
                          className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 text-xs"
                        >
                          <div className="min-w-0 leading-tight">
                            <div className="font-semibold text-foreground">{req.displayName}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {req.username} • {req.totalXp.toLocaleString()} XP
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={friendBusy}
                              onClick={() =>
                                void handleRespond(req.userId, req.displayName, "accept")
                              }
                              className="inline-flex min-h-10 items-center gap-1 rounded bg-accent px-3 text-[11px] font-medium text-on-accent hover:opacity-90 disabled:opacity-50 sm:h-7 sm:min-h-0 sm:px-2.5"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>Accept</span>
                            </button>
                            <button
                              type="button"
                              disabled={friendBusy}
                              onClick={() =>
                                void handleRespond(req.userId, req.displayName, "decline")
                              }
                              className="inline-flex min-h-10 items-center gap-1 rounded border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:bg-muted disabled:opacity-50 sm:h-7 sm:min-h-0 sm:px-2"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                              <span>Decline</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {requests.outgoing.length > 0 && (
                  <div>
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Sent Requests ({requests.outgoing.length})
                    </div>
                    <div className="divide-y divide-border overflow-hidden rounded border border-border bg-card">
                      {requests.outgoing.map((req) => (
                        <div
                          key={req.userId}
                          className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                        >
                          <div className="min-w-0 leading-tight">
                            <span className="font-medium text-foreground">{req.displayName}</span>{" "}
                            <span className="font-mono text-[10px] text-muted-foreground">
                              ({req.username})
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={friendBusy}
                            onClick={() => void handleCancelRequest(req.userId, req.displayName)}
                            className="min-h-10 rounded border border-border bg-card px-2.5 text-[11px] text-muted-foreground hover:text-foreground sm:h-6 sm:min-h-0 sm:px-2"
                          >
                            Cancel
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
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
              Registered accounts get a unique <span className="font-mono">Name#1234</span> username to send and accept friend requests.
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
                              <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-on-accent-soft">
                                YOU
                              </span>
                            )}
                            {scope === "global" && entry.isFriend && !entry.isCurrentUser && (
                              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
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
                            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded border border-border bg-card text-muted-foreground transition hover:border-destructive hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 sm:w-7 sm:min-w-0"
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
                Search a friend&apos;s username above to send a request. Once accepted, you both appear here.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
