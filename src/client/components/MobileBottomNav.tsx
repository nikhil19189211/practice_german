import { Award, BookMarked, Home, KeyRound, Lock, LogIn, Medal } from "lucide-react";

export type MobileNavTab = "path" | "leaderboard" | "badges" | "vault" | "password";

interface MobileBottomNavProps {
  activeTab: MobileNavTab;
  isGuest: boolean;
  weakCount: number;
  pendingFriendRequests: number;
  earnedBadgesCount: number;
  onSelectTab: (tab: MobileNavTab) => void;
}

/** Sticky 5-tab mobile bottom bar (<640px only), all tabs visible without scroll. */
export function MobileBottomNav({
  activeTab,
  isGuest,
  weakCount,
  pendingFriendRequests,
  earnedBadgesCount,
  onSelectTab,
}: MobileBottomNavProps) {
  const tabs: Array<{
    id: MobileNavTab;
    label: string;
    locked?: boolean;
    badgeCount?: number;
    badgeTone?: "accent" | "destructive" | "amber";
    icon: typeof Home;
  }> = [
    { id: "path", label: "Home", icon: Home },
    {
      id: "leaderboard",
      label: "Ranks",
      icon: Medal,
      locked: isGuest,
      badgeCount: !isGuest && pendingFriendRequests > 0 ? pendingFriendRequests : undefined,
      badgeTone: "accent",
    },
    {
      id: "badges",
      label: "Badges",
      icon: Award,
      locked: isGuest,
      badgeCount: !isGuest && earnedBadgesCount > 0 ? earnedBadgesCount : undefined,
      badgeTone: "amber",
    },
    {
      id: "vault",
      label: "Mistakes",
      icon: BookMarked,
      locked: isGuest,
      badgeCount: !isGuest && weakCount > 0 ? weakCount : undefined,
      badgeTone: "destructive",
    },
    {
      id: "password",
      label: isGuest ? "Account" : "Password",
      icon: isGuest ? LogIn : KeyRound,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      data-no-swipe="true"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card shadow-[0_-1px_0_var(--border-default)] sm:hidden"
    >
      <div className="grid w-full grid-cols-5 gap-0.5 px-1.5 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const badgeClass =
            tab.badgeTone === "destructive"
              ? "bg-destructive text-on-destructive"
              : tab.badgeTone === "amber"
                ? "bg-amber-500 text-slate-950"
                : "bg-accent text-on-accent";

          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onSelectTab(tab.id)}
              className={`inline-flex min-h-11 w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-md px-1 py-1 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isActive
                  ? "bg-accent-soft text-on-accent-soft"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {tab.locked && (
                  <Lock
                    className="absolute -right-2 -top-1 h-2.5 w-2.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                {tab.badgeCount !== undefined && (
                  <span
                    className={`absolute -right-2 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 font-mono text-[9px] font-semibold ${badgeClass}`}
                  >
                    {tab.badgeCount}
                  </span>
                )}
              </div>
              <span className="max-w-full truncate leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
