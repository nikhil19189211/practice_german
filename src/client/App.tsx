import { useEffect, useState } from "react";
import {
  buildProgressMap,
  getNextRecommendedStep,
  getUnlockBlockerMessage,
  MODULE_LABELS,
  TIER_LABELS,
} from "../shared/progression.ts";
import {
  MODULE_ORDER,
  TIER_ORDER,
  type CefrLevel,
  type DifficultyTier,
  type MissedItemInput,
  type ModuleType,
  type SubmitOutcome,
  type TopicContent,
  type UserProgressSnapshot,
} from "../shared/types.ts";
import { AuthModal } from "./components/AuthModal.tsx";
import { CefrPathMap } from "./components/CefrPathMap.tsx";
import { ListeningRunner } from "./components/ListeningRunner.tsx";
import { MistakesVault } from "./components/MistakesVault.tsx";
import { ReadingRunner } from "./components/ReadingRunner.tsx";
import { ScoreResultCard } from "./components/ScoreResultCard.tsx";
import { SpeakingRunner } from "./components/SpeakingRunner.tsx";
import { TopNav } from "./components/TopNav.tsx";
import { TopicHub } from "./components/TopicHub.tsx";
import { TranslationRunner } from "./components/TranslationRunner.tsx";
import { VocabRunner } from "./components/VocabRunner.tsx";
import { WritingRunner } from "./components/WritingRunner.tsx";
import {
  fetchSession,
  logoutUser,
  resolveWeakItemApi,
  submitModuleScore,
  updateDailyGoalApi,
} from "./utils/api.ts";
import { loadLevelTopics } from "./utils/curriculumLoader.ts";
import { loadGuestSnapshot, saveGuestSnapshot, submitGuestModuleScore } from "./utils/guestStore.ts";

type ViewState =
  | { kind: "path" }
  | { kind: "vault" }
  | { kind: "topic"; level: CefrLevel; topicId: string }
  | { kind: "runner"; level: CefrLevel; topicId: string; moduleType: ModuleType; tier: DifficultyTier };

export function App() {
  const [snapshot, setSnapshot] = useState<UserProgressSnapshot>(() => loadGuestSnapshot());
  const [loadingSession, setLoadingSession] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>("A1");
  const [view, setView] = useState<ViewState>({ kind: "path" });
  const [loadedTopic, setLoadedTopic] = useState<TopicContent | null>(null);
  const [loadingTopic, setLoadingTopic] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("gm_theme") === "dark";
  });

  const [lastOutcome, setLastOutcome] = useState<{
    outcome: SubmitOutcome;
    score: number;
    error: string | null;
    runKey: number;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem("gm_theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    void fetchSession()
      .then((res) => {
        if (!active) return;
        if (res.authenticated && res.snapshot) {
          setSnapshot(res.snapshot);
        } else {
          setSnapshot(loadGuestSnapshot());
        }
      })
      .catch(() => {
        if (active) setSnapshot(loadGuestSnapshot());
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openTopic = async (level: CefrLevel, topicId: string) => {
    const map = buildProgressMap(snapshot.progress);
    const blocker = getUnlockBlockerMessage(map, level, topicId);
    if (blocker) return;

    if (snapshot.user.isGuest && (level !== "A1" || topicId !== "a1-01")) {
      setAuthReason("Sign in or create a free account to continue beyond A1 Topic 1.");
      setAuthModalOpen(true);
      return;
    }

    setLoadingTopic(true);
    try {
      const topics = await loadLevelTopics(level);
      const found = topics.find((t) => t.id === topicId) ?? null;
      setLoadedTopic(found);
      setLastOutcome(null);
      setView({ kind: "topic", level, topicId });
    } finally {
      setLoadingTopic(false);
    }
  };

  const startRunner = async (
    level: CefrLevel,
    topicId: string,
    moduleType: ModuleType,
    tier: DifficultyTier
  ) => {
    const map = buildProgressMap(snapshot.progress);
    const blocker = getUnlockBlockerMessage(map, level, topicId, moduleType, tier);
    if (blocker) return;

    if (snapshot.user.isGuest && (level !== "A1" || topicId !== "a1-01")) {
      setAuthReason("Sign in or create a free account to continue beyond A1 Topic 1.");
      setAuthModalOpen(true);
      return;
    }

    if (!loadedTopic || loadedTopic.id !== topicId) {
      setLoadingTopic(true);
      try {
        const topics = await loadLevelTopics(level);
        setLoadedTopic(topics.find((t) => t.id === topicId) ?? null);
      } finally {
        setLoadingTopic(false);
      }
    }

    setLastOutcome(null);
    setView({ kind: "runner", level, topicId, moduleType, tier });
  };

  const handleContinueNext = async () => {
    const map = buildProgressMap(snapshot.progress);
    const next = getNextRecommendedStep(map);
    if (snapshot.user.isGuest && (next.level !== "A1" || next.topicId !== "a1-01")) {
      setAuthReason("Awesome! You mastered A1 Topic 1. Create a free account to save your progress and unlock Topic 2 through C2.");
      setAuthModalOpen(true);
      return;
    }
    setSelectedLevel(next.level);
    await startRunner(next.level, next.topicId, next.moduleType, next.tier);
  };

  const handleModuleComplete = async (
    level: CefrLevel,
    topicId: string,
    moduleType: ModuleType,
    tier: DifficultyTier,
    score: number,
    missedItems: MissedItemInput[]
  ) => {
    if (snapshot.user.isGuest) {
      const res = submitGuestModuleScore({
        level,
        topicId,
        moduleType,
        tier,
        score,
        missedItems,
      });
      if (!res.ok) {
        setLastOutcome((prev) => ({
          outcome: prev?.outcome ?? {
            snapshot,
            passed: false,
            xpEarned: 0,
            newlyEarnedBadges: [],
          },
          score,
          error: res.error,
          runKey: prev?.runKey ?? 1,
        }));
        return;
      }
      setSnapshot(res.data.snapshot);
      setLastOutcome({
        outcome: res.data,
        score,
        error: null,
        runKey: Date.now(),
      });
      return;
    }

    try {
      const outcome = await submitModuleScore({
        level,
        topicId,
        moduleType,
        tier,
        score,
        missedItems,
      });
      setSnapshot(outcome.snapshot);
      setLastOutcome({
        outcome,
        score,
        error: null,
        runKey: Date.now(),
      });
    } catch (err) {
      setLastOutcome({
        outcome: {
          snapshot,
          passed: score >= 85,
          xpEarned: 0,
          newlyEarnedBadges: [],
        },
        score,
        error: err instanceof Error ? err.message : "Failed to save score.",
        runKey: Date.now(),
      });
    }
  };

  const handleResolveWeakItem = async (itemKey: string) => {
    if (snapshot.user.isGuest) {
      const next: UserProgressSnapshot = {
        ...snapshot,
        weakItems: snapshot.weakItems.filter((w) => w.itemKey !== itemKey),
      };
      saveGuestSnapshot(next);
      setSnapshot(next);
      return;
    }
    const res = await resolveWeakItemApi(itemKey);
    setSnapshot(res.snapshot);
  };

  const handleLogout = async () => {
    await logoutUser();
    setSnapshot(loadGuestSnapshot());
    setView({ kind: "path" });
  };

  const handleRetryRunner = () => {
    if (view.kind !== "runner") return;
    setLastOutcome(null);
    setView({ ...view });
  };

  const getNextStepInTopicOrBeyond = (): {
    hasNext: boolean;
    action: () => void;
  } => {
    if (view.kind !== "runner") return { hasNext: false, action: () => {} };
    const map = buildProgressMap(snapshot.progress);
    const next = getNextRecommendedStep(map);
    if (snapshot.user.isGuest && (next.level !== "A1" || next.topicId !== "a1-01")) {
      return {
        hasNext: true,
        action: () => {
          setAuthReason("You completed A1 Topic 1! Create a free account to unlock A1 Topic 2 and continue up to C2.");
          setAuthModalOpen(true);
        },
      };
    }

    const sameModuleOrNext =
      TIER_ORDER.indexOf(view.tier) < TIER_ORDER.length - 1 ||
      MODULE_ORDER.indexOf(view.moduleType) < MODULE_ORDER.length - 1 ||
      next.topicId !== view.topicId ||
      next.level !== view.level;

    return {
      hasNext: sameModuleOrNext,
      action: () => {
        setSelectedLevel(next.level);
        void startRunner(next.level, next.topicId, next.moduleType, next.tier);
      },
    };
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav
        user={snapshot.user}
        weakCount={snapshot.weakItems.length}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onOpenVault={() => setView({ kind: "vault" })}
        onOpenAuth={() => {
          setAuthReason(null);
          setAuthModalOpen(true);
        }}
        onLogout={() => void handleLogout()}
        onGoHome={() => {
          setLastOutcome(null);
          setView({ kind: "path" });
        }}
      />

      <main className="px-4 py-6 sm:px-6 sm:py-8">
        {loadingSession || loadingTopic ? (
          <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Loading GoetheMeister curriculum...
          </div>
        ) : view.kind === "path" ? (
          <CefrPathMap
            snapshot={snapshot}
            selectedLevel={selectedLevel}
            onSelectLevel={setSelectedLevel}
            onOpenTopic={(lvl, tid) => void openTopic(lvl, tid)}
            onContinueNext={() => void handleContinueNext()}
            onOpenAuth={(reason) => {
              setAuthReason(reason);
              setAuthModalOpen(true);
            }}
            onUpdateGoal={async (goal) => {
              const res = await updateDailyGoalApi(goal);
              setSnapshot(res.snapshot);
            }}
          />
        ) : view.kind === "vault" ? (
          <MistakesVault
            weakItems={snapshot.weakItems}
            onResolve={handleResolveWeakItem}
            onBack={() => setView({ kind: "path" })}
          />
        ) : view.kind === "topic" && loadedTopic ? (
          <TopicHub
            topic={loadedTopic}
            progress={snapshot.progress}
            onBack={() => setView({ kind: "path" })}
            onStartModule={(mod, tier) =>
              void startRunner(view.level, view.topicId, mod, tier)
            }
          />
        ) : view.kind === "runner" && loadedTopic ? (
          <div className="space-y-6">
            {lastOutcome && (
              <div className="mx-auto max-w-4xl">
                <ScoreResultCard
                  score={lastOutcome.score}
                  passed={lastOutcome.outcome.passed}
                  xpEarned={lastOutcome.outcome.xpEarned}
                  newlyEarnedBadges={lastOutcome.outcome.newlyEarnedBadges}
                  title={`${MODULE_LABELS[view.moduleType].de} (${TIER_LABELS[view.tier].de})`}
                  canContinueNext={getNextStepInTopicOrBeyond().hasNext}
                  submitError={lastOutcome.error}
                  onRetry={handleRetryRunner}
                  onContinueNext={getNextStepInTopicOrBeyond().action}
                  onBackToTopic={() =>
                    setView({ kind: "topic", level: view.level, topicId: view.topicId })
                  }
                />
              </div>
            )}

            {view.moduleType === "vocab" && (
              <VocabRunner
                key={`${view.topicId}-vocab-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier}
                onBack={() =>
                  setView({ kind: "topic", level: view.level, topicId: view.topicId })
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(view.level, view.topicId, "vocab", view.tier, score, missed)
                }
              />
            )}
            {view.moduleType === "translation" && (
              <TranslationRunner
                key={`${view.topicId}-trans-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier}
                onBack={() =>
                  setView({ kind: "topic", level: view.level, topicId: view.topicId })
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(
                    view.level,
                    view.topicId,
                    "translation",
                    view.tier,
                    score,
                    missed
                  )
                }
              />
            )}
            {view.moduleType === "reading" && (
              <ReadingRunner
                key={`${view.topicId}-read-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier}
                onBack={() =>
                  setView({ kind: "topic", level: view.level, topicId: view.topicId })
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(view.level, view.topicId, "reading", view.tier, score, missed)
                }
              />
            )}
            {view.moduleType === "listening" && (
              <ListeningRunner
                key={`${view.topicId}-listen-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier}
                onBack={() =>
                  setView({ kind: "topic", level: view.level, topicId: view.topicId })
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(
                    view.level,
                    view.topicId,
                    "listening",
                    view.tier,
                    score,
                    missed
                  )
                }
              />
            )}
            {view.moduleType === "writing" && (
              <WritingRunner
                key={`${view.topicId}-write-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier}
                onBack={() =>
                  setView({ kind: "topic", level: view.level, topicId: view.topicId })
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(view.level, view.topicId, "writing", view.tier, score, missed)
                }
              />
            )}
            {view.moduleType === "speaking" && (
              <SpeakingRunner
                key={`${view.topicId}-speak-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier}
                onBack={() =>
                  setView({ kind: "topic", level: view.level, topicId: view.topicId })
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(
                    view.level,
                    view.topicId,
                    "speaking",
                    view.tier,
                    score,
                    missed
                  )
                }
              />
            )}
          </div>
        ) : null}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        guestProgress={snapshot.user.isGuest ? snapshot.progress : []}
        initialReason={authReason}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(nextSnap) => {
          setSnapshot(nextSnap);
          setLastOutcome(null);
        }}
      />
    </div>
  );
}
export default App;
