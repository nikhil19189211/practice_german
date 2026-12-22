import { useEffect, useMemo, useState } from "react";
import { getTopicById } from "../shared/curriculumManifest.ts";
import {
  buildProgressMap,
  getNextRecommendedStep,
  getStagesForModule,
  getUnlockBlockerMessage,
  isFirstConceptOfAnyLevel,
  isMasteryQueueModule,
  MODULE_LABELS,
  STAGE_LABELS,
} from "../shared/progression.ts";
import type {
  CefrLevel,
  DifficultyTier,
  MissedItemInput,
  ModuleStage,
  ModuleType,
  SubmitOutcome,
  TopicContent,
  UserProgressSnapshot,
  VocabMode,
} from "../shared/types.ts";
import { AuthModal, type AuthModalMode } from "./components/AuthModal.tsx";
import { CefrPathMap } from "./components/CefrPathMap.tsx";
import { LeaderboardView } from "./components/LeaderboardView.tsx";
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
  recordVocabMasteryApi,
  resolveWeakItemApi,
  saveQueueStateApi,
  submitModuleScore,
  updateDailyGoalApi,
} from "./utils/api.ts";
import { loadUnitContent } from "./utils/curriculumLoader.ts";
import {
  loadGuestSnapshot,
  saveGuestQueueState,
  saveGuestSnapshot,
  saveGuestVocabMastery,
  submitGuestModuleScore,
} from "./utils/guestStore.ts";

type ViewState =
  | { kind: "path" }
  | { kind: "vault" }
  | { kind: "leaderboard" }
  | { kind: "topic"; level: CefrLevel; topicId: string }
  | {
      kind: "runner";
      level: CefrLevel;
      topicId: string;
      moduleType: ModuleType;
      tier: ModuleStage;
    };

function viewToHash(view: ViewState, level: CefrLevel): string {
  switch (view.kind) {
    case "path":
      return `#/${level}`;
    case "vault":
      return "#/vault";
    case "leaderboard":
      return "#/leaderboard";
    case "topic":
      return `#/${view.level}/${view.topicId}`;
    case "runner":
      return `#/${view.level}/${view.topicId}/${view.moduleType}/${view.tier}`;
  }
}

export function App() {
  const [snapshot, setSnapshot] = useState<UserProgressSnapshot>(() => loadGuestSnapshot());
  const [loadingSession, setLoadingSession] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>("A1");
  const [view, setView] = useState<ViewState>({ kind: "path" });
  const [loadedTopic, setLoadedTopic] = useState<TopicContent | null>(null);
  const [loadingTopic, setLoadingTopic] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("register");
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

  const navigate = (nextView: ViewState, nextLevel?: CefrLevel) => {
    const lvl = nextLevel ?? selectedLevel;
    if (nextLevel) setSelectedLevel(nextLevel);
    setView(nextView);
    if (typeof window !== "undefined") {
      window.history.pushState(
        { view: nextView, selectedLevel: lvl },
        "",
        viewToHash(nextView, lvl)
      );
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.history.state?.view) {
      window.history.replaceState(
        { view: { kind: "path" } satisfies ViewState, selectedLevel: "A1" as CefrLevel },
        "",
        viewToHash({ kind: "path" }, "A1")
      );
    }

    const onPopState = (e: PopStateEvent) => {
      const state = e.state as { view?: ViewState; selectedLevel?: CefrLevel } | null;
      const nextView: ViewState = state?.view ?? { kind: "path" };
      const nextLvl: CefrLevel = state?.selectedLevel ?? "A1";
      setLastOutcome(null);
      setSelectedLevel(nextLvl);

      if (nextView.kind === "topic" || nextView.kind === "runner") {
        setLoadingTopic(true);
        void loadUnitContent(nextView.level, nextView.topicId)
          .then((unit) => {
            setLoadedTopic(unit);
            setView(nextView);
          })
          .catch(() => {
            setView({ kind: "path" });
          })
          .finally(() => {
            setLoadingTopic(false);
          });
      } else {
        setView(nextView);
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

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

  const learnedVocabIds = useMemo(() => {
    return new Set(
      snapshot.learnedVocab
        .filter((v) => v.passiveLearned || v.activeLearned)
        .map((v) => v.vocabId)
    );
  }, [snapshot.learnedVocab]);

  const isGuestBlocked = (_level: CefrLevel, topicId: string) =>
    snapshot.user.isGuest && !isFirstConceptOfAnyLevel(topicId);

  const openTopic = async (level: CefrLevel, topicId: string) => {
    const map = buildProgressMap(snapshot.progress);
    const blocker = getUnlockBlockerMessage(map, level, topicId);
    if (blocker) return;

    if (isGuestBlocked(level, topicId)) {
      setAuthModalMode("register");
      setAuthReason("Sign in or create a free account to unlock Concept 2 and all Topics across A1–C2.");
      setAuthModalOpen(true);
      return;
    }

    setLoadingTopic(true);
    try {
      const unit = await loadUnitContent(level, topicId);
      setLoadedTopic(unit);
      setLastOutcome(null);
      navigate({ kind: "topic", level, topicId }, level);
    } finally {
      setLoadingTopic(false);
    }
  };

  const startRunner = async (
    level: CefrLevel,
    topicId: string,
    moduleType: ModuleType,
    tier: ModuleStage
  ) => {
    const map = buildProgressMap(snapshot.progress);
    const blocker = getUnlockBlockerMessage(map, level, topicId, moduleType, tier);
    if (blocker) return;

    if (isGuestBlocked(level, topicId)) {
      setAuthModalMode("register");
      setAuthReason("Sign in or create a free account to continue beyond A1 Concept 1.");
      setAuthModalOpen(true);
      return;
    }

    if (!loadedTopic || loadedTopic.id !== topicId) {
      setLoadingTopic(true);
      try {
        const unit = await loadUnitContent(level, topicId);
        setLoadedTopic(unit);
      } finally {
        setLoadingTopic(false);
      }
    }

    setLastOutcome(null);
    navigate({ kind: "runner", level, topicId, moduleType, tier }, level);
  };

  const handleContinueNext = async () => {
    const map = buildProgressMap(snapshot.progress);
    const next = getNextRecommendedStep(map, selectedLevel);
    if (isGuestBlocked(next.level, next.topicId)) {
      setAuthReason(
        "Awesome! You mastered Concept 1. Create a free account to save your progress and unlock all concepts and topics through C2."
      );
      setAuthModalOpen(true);
      return;
    }
    setSelectedLevel(next.level);
    await startRunner(next.level, next.topicId, next.moduleType, next.tier);
  };

  const handleSaveQueueProgress = async (params: {
    level: CefrLevel;
    unitId: string;
    moduleType: ModuleType;
    stage: ModuleStage;
    masteredIds: string[];
    totalCount: number;
    firstTryCorrectCount: number;
    attemptsCount: number;
    newlyMasteredVocabId?: string;
  }) => {
    if (snapshot.user.isGuest) {
      let nextSnap = saveGuestQueueState({
        unitId: params.unitId,
        moduleType: params.moduleType,
        stage: params.stage,
        masteredIds: params.masteredIds,
        totalCount: params.totalCount,
        firstTryCorrectCount: params.firstTryCorrectCount,
        attemptsCount: params.attemptsCount,
      });
      if (
        params.newlyMasteredVocabId &&
        params.moduleType === "vocab" &&
        (params.stage === "passive" || params.stage === "active")
      ) {
        nextSnap = saveGuestVocabMastery({
          vocabIds: [params.newlyMasteredVocabId],
          unitId: params.unitId,
          level: params.level,
          mode: params.stage,
        });
      }
      setSnapshot(nextSnap);
      return;
    }

    try {
      const res = await saveQueueStateApi({
        unitId: params.unitId,
        moduleType: params.moduleType,
        stage: params.stage,
        masteredIds: params.masteredIds,
        totalCount: params.totalCount,
        firstTryCorrectCount: params.firstTryCorrectCount,
        attemptsCount: params.attemptsCount,
      });
      let latest = res.snapshot;
      if (
        params.newlyMasteredVocabId &&
        params.moduleType === "vocab" &&
        (params.stage === "passive" || params.stage === "active")
      ) {
        const vocRes = await recordVocabMasteryApi({
          vocabIds: [params.newlyMasteredVocabId],
          unitId: params.unitId,
          level: params.level,
          mode: params.stage,
        });
        latest = vocRes.snapshot;
      }
      setSnapshot(latest);
    } catch {
      // Background checkpoint failure does not block current session
    }
  };

  const handleModuleComplete = async (
    level: CefrLevel,
    topicId: string,
    moduleType: ModuleType,
    tier: ModuleStage,
    score: number,
    missedItems: MissedItemInput[],
    masteredVocabIds?: string[]
  ) => {
    if (snapshot.user.isGuest) {
      const res = submitGuestModuleScore({
        level,
        topicId,
        moduleType,
        tier,
        score,
        missedItems,
        masteredVocabIds,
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
        masteredVocabIds,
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
          passed: isMasteryQueueModule(moduleType) ? true : score >= 85,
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
    navigate({ kind: "path" }, "A1");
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
    if (isGuestBlocked(next.level, next.topicId)) {
      return {
        hasNext: true,
        action: () => {
          setAuthModalMode("register");
          setAuthReason(
            "You completed A1 Concept 1! Create a free account to unlock the rest of A1 through C2."
          );
          setAuthModalOpen(true);
        },
      };
    }

    const stages = getStagesForModule(view.moduleType);
    const unit = getTopicById(view.topicId);
    const unitMods = unit?.modules ?? [];
    const sameModuleOrNext =
      stages.indexOf(view.tier) < stages.length - 1 ||
      unitMods.indexOf(view.moduleType) < unitMods.length - 1 ||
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

  const activeQueueState =
    view.kind === "runner"
      ? snapshot.queueStates.find(
          (q) =>
            q.unitId === view.topicId &&
            q.moduleType === view.moduleType &&
            q.stage === view.tier
        )
      : undefined;

  return (
    <div className="min-h-screen bg-canvas text-foreground">
      <TopNav
        user={snapshot.user}
        weakCount={snapshot.weakItems.length}
        pendingFriendRequests={snapshot.pendingFriendRequests ?? 0}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onOpenLeaderboard={() => navigate({ kind: "leaderboard" })}
        onOpenVault={() => navigate({ kind: "vault" })}
        onOpenAuth={() => {
          setAuthModalMode("register");
          setAuthReason(null);
          setAuthModalOpen(true);
        }}
        onOpenChangePassword={() => {
          setAuthModalMode("change");
          setAuthReason(null);
          setAuthModalOpen(true);
        }}
        onLogout={() => void handleLogout()}
        onGoHome={() => {
          setLastOutcome(null);
          navigate({ kind: "path" });
        }}
      />

      <main className="px-3 py-4 sm:px-5 sm:py-5">
        {loadingSession || loadingTopic ? (
          <div className="mx-auto max-w-6xl rounded-lg border border-border bg-card p-6 text-center text-xs font-medium text-muted-foreground">
            Loading Sprachwerk curriculum...
          </div>
        ) : view.kind === "path" ? (
          <CefrPathMap
            snapshot={snapshot}
            selectedLevel={selectedLevel}
            onSelectLevel={(lvl) => navigate({ kind: "path" }, lvl)}
            onOpenTopic={(lvl, tid) => void openTopic(lvl, tid)}
            onContinueNext={() => void handleContinueNext()}
            onOpenAuth={(reason) => {
              setAuthModalMode("register");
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
            onBack={() => navigate({ kind: "path" })}
          />
        ) : view.kind === "leaderboard" ? (
          <LeaderboardView
            user={snapshot.user}
            onBack={() => navigate({ kind: "path" })}
            onOpenAuth={(reason) => {
              setAuthModalMode("register");
              setAuthReason(reason);
              setAuthModalOpen(true);
            }}
            onSyncSnapshot={() => {
              void fetchSession().then((res) => {
                if (res.authenticated && res.snapshot) {
                  setSnapshot(res.snapshot);
                }
              });
            }}
          />
        ) : view.kind === "topic" && loadedTopic ? (
          <TopicHub
            topic={loadedTopic}
            progress={snapshot.progress}
            learnedVocab={snapshot.learnedVocab}
            onBack={() => navigate({ kind: "path" }, view.level)}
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
                  title={`${MODULE_LABELS[view.moduleType].de} (${STAGE_LABELS[view.tier].en})`}
                  subtitle={
                    isMasteryQueueModule(view.moduleType)
                      ? `Queue complete! First-attempt accuracy: ${lastOutcome.score}%. All items in this section are now mastered.`
                      : undefined
                  }
                  canContinueNext={getNextStepInTopicOrBeyond().hasNext}
                  submitError={lastOutcome.error}
                  onRetry={handleRetryRunner}
                  onContinueNext={getNextStepInTopicOrBeyond().action}
                  onBackToTopic={() =>
                    navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                  }
                />
              </div>
            )}

            {view.moduleType === "vocab" && !lastOutcome && (
              <VocabRunner
                key={`${view.topicId}-vocab-${view.tier}`}
                topic={loadedTopic}
                mode={view.tier as VocabMode}
                initialQueueState={activeQueueState}
                onBack={() =>
                  navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                }
                onSaveProgress={(state) =>
                  handleSaveQueueProgress({
                    level: view.level,
                    unitId: view.topicId,
                    moduleType: "vocab",
                    stage: view.tier,
                    masteredIds: state.masteredIds,
                    totalCount: state.totalCount,
                    firstTryCorrectCount: state.firstTryCorrectCount,
                    attemptsCount: state.attemptsCount,
                    newlyMasteredVocabId: state.newlyMasteredId,
                  })
                }
                onComplete={(score, missed, masteredVocabIds) =>
                  handleModuleComplete(
                    view.level,
                    view.topicId,
                    "vocab",
                    view.tier,
                    score,
                    missed,
                    masteredVocabIds
                  )
                }
              />
            )}
            {view.moduleType === "translation" && !lastOutcome && (
              <TranslationRunner
                key={`${view.topicId}-trans-${view.tier}`}
                topic={loadedTopic}
                tier={view.tier as DifficultyTier}
                learnedVocabIds={learnedVocabIds}
                initialQueueState={activeQueueState}
                onBack={() =>
                  navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                }
                onGoToVocab={() =>
                  void startRunner(view.level, view.topicId, "vocab", "passive")
                }
                onSaveProgress={(state) =>
                  handleSaveQueueProgress({
                    level: view.level,
                    unitId: view.topicId,
                    moduleType: "translation",
                    stage: view.tier,
                    masteredIds: state.masteredIds,
                    totalCount: state.totalCount,
                    firstTryCorrectCount: state.firstTryCorrectCount,
                    attemptsCount: state.attemptsCount,
                  })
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
                tier={view.tier as DifficultyTier}
                onBack={() =>
                  navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(
                    view.level,
                    view.topicId,
                    "reading",
                    view.tier,
                    score,
                    missed
                  )
                }
              />
            )}
            {view.moduleType === "listening" && (
              <ListeningRunner
                key={`${view.topicId}-listen-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier as DifficultyTier}
                onBack={() =>
                  navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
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
                tier={view.tier as DifficultyTier}
                onBack={() =>
                  navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                }
                onComplete={(score, missed) =>
                  handleModuleComplete(
                    view.level,
                    view.topicId,
                    "writing",
                    view.tier,
                    score,
                    missed
                  )
                }
              />
            )}
            {view.moduleType === "speaking" && (
              <SpeakingRunner
                key={`${view.topicId}-speak-${view.tier}-${lastOutcome ? "done" : "active"}`}
                topic={loadedTopic}
                tier={view.tier as DifficultyTier}
                onBack={() =>
                  navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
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
        initialMode={authModalMode}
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
