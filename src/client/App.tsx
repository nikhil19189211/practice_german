import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getTopicById } from "../shared/curriculumManifest.ts";
import { gradeModuleSubmission } from "../shared/grading.ts";
import {
  buildProgressMap,
  getNextRecommendedStep,
  getStagesForModule,
  getUnlockBlockerMessage,
  isGuestAllowedTopic,
  isMasteryQueueModule,
  MODULE_LABELS,
  STAGE_LABELS,
} from "../shared/progression.ts";
import {
  CEFR_LEVELS,
  MODULE_ORDER,
  type CefrLevel,
  type DifficultyTier,
  type ModuleStage,
  type ModuleSubmissionInput,
  type ModuleType,
  type SubmitOutcome,
  type TopicContent,
  type UserProgressSnapshot,
  type VocabAnswerVariant,
  type VocabMode,
} from "../shared/types.ts";
import type { AuthModalMode } from "./components/AuthModal.tsx";
import { CefrPathMap } from "./components/CefrPathMap.tsx";
import { MobileBottomNav, type MobileNavTab } from "./components/MobileBottomNav.tsx";
import { ScoreResultCard } from "./components/ScoreResultCard.tsx";
import { TopNav } from "./components/TopNav.tsx";
import { TopicHub } from "./components/TopicHub.tsx";
import {
  fetchSession,
  logoutUser,
  recordVocabMasteryApi,
  resolveWeakItemApi,
  saveQueueStateApi,
  setRegistrationEnabledApi,
  submitModuleScore,
  updateDailyGoalApi,
} from "./utils/api.ts";
import { clearUnitCache, loadUnitContent, prefetchUnitContent } from "./utils/curriculumLoader.ts";
import {
  loadGuestSnapshot,
  saveGuestQueueState,
  saveGuestSnapshot,
  saveGuestVocabMastery,
  submitGuestModuleScore,
} from "./utils/guestStore.ts";

const AuthModal = lazy(() =>
  import("./components/AuthModal.tsx").then((m) => ({ default: m.AuthModal }))
);
const BadgesView = lazy(() =>
  import("./components/BadgesView.tsx").then((m) => ({ default: m.BadgesView }))
);
const LeaderboardView = lazy(() =>
  import("./components/LeaderboardView.tsx").then((m) => ({ default: m.LeaderboardView }))
);
const MistakesVault = lazy(() =>
  import("./components/MistakesVault.tsx").then((m) => ({ default: m.MistakesVault }))
);
const VocabRunner = lazy(() =>
  import("./components/VocabRunner.tsx").then((m) => ({ default: m.VocabRunner }))
);
const TranslationRunner = lazy(() =>
  import("./components/TranslationRunner.tsx").then((m) => ({ default: m.TranslationRunner }))
);
const ReadingRunner = lazy(() =>
  import("./components/ReadingRunner.tsx").then((m) => ({ default: m.ReadingRunner }))
);
const ListeningRunner = lazy(() =>
  import("./components/ListeningRunner.tsx").then((m) => ({ default: m.ListeningRunner }))
);
const WritingRunner = lazy(() =>
  import("./components/WritingRunner.tsx").then((m) => ({ default: m.WritingRunner }))
);
const SpeakingRunner = lazy(() =>
  import("./components/SpeakingRunner.tsx").then((m) => ({ default: m.SpeakingRunner }))
);

type ViewState =
  | { kind: "path" }
  | { kind: "vault" }
  | { kind: "leaderboard" }
  | { kind: "badges" }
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
    case "badges":
      return "#/badges";
    case "topic":
      return `#/${view.level}/${view.topicId}`;
    case "runner":
      return `#/${view.level}/${view.topicId}/${view.moduleType}/${view.tier}`;
  }
}

function parseHashRoute(hash: string): { view: ViewState; level: CefrLevel } | null {
  const cleaned = hash.replace(/^#\/?/, "").trim();
  if (!cleaned) return null;
  const parts = cleaned.split("/").filter(Boolean);
  if (parts.length === 0) return null;

  if (parts[0] === "vault") return { view: { kind: "vault" }, level: "A1" };
  if (parts[0] === "leaderboard") return { view: { kind: "leaderboard" }, level: "A1" };
  if (parts[0] === "badges") return { view: { kind: "badges" }, level: "A1" };

  const lvlUpper = parts[0].toUpperCase() as CefrLevel;
  if (!CEFR_LEVELS.includes(lvlUpper)) return null;
  if (parts.length === 1) return { view: { kind: "path" }, level: lvlUpper };

  const topicId = parts[1];
  const unit = getTopicById(topicId);
  if (!unit || unit.level !== lvlUpper) return { view: { kind: "path" }, level: lvlUpper };
  if (parts.length === 2) {
    return { view: { kind: "topic", level: lvlUpper, topicId }, level: lvlUpper };
  }

  const mod = parts[2] as ModuleType;
  const tier = parts[3] as ModuleStage | undefined;
  if (!MODULE_ORDER.includes(mod) || !unit.modules.includes(mod) || !tier) {
    return { view: { kind: "topic", level: lvlUpper, topicId }, level: lvlUpper };
  }
  const validStages = getStagesForModule(mod);
  if (!validStages.includes(tier)) {
    return { view: { kind: "topic", level: lvlUpper, topicId }, level: lvlUpper };
  }

  return {
    view: { kind: "runner", level: lvlUpper, topicId, moduleType: mod, tier },
    level: lvlUpper,
  };
}

function ViewFallback() {
  return (
    <div className="mx-auto max-w-4xl rounded-lg border border-border bg-card p-6 text-center text-xs font-medium text-muted-foreground">
      Loading view...
    </div>
  );
}

export function App() {
  const [snapshot, setSnapshot] = useState<UserProgressSnapshot>(() => loadGuestSnapshot());
  const [loadingSession, setLoadingSession] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>("A1");
  const [view, setView] = useState<ViewState>({ kind: "path" });
  const [loadedTopic, setLoadedTopic] = useState<TopicContent | null>(null);
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [topicLoadError, setTopicLoadError] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("register");
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [submittingReward, setSubmittingReward] = useState(false);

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

  const userNavigatedRef = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem("gm_theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const navigate = useCallback(
    (nextView: ViewState, nextLevel?: CefrLevel) => {
      userNavigatedRef.current = true;
      const lvl = nextLevel ?? selectedLevel;
      if (nextLevel) setSelectedLevel(nextLevel);
      setTopicLoadError(null);
      setView(nextView);
      if (typeof window !== "undefined") {
        window.history.pushState(
          { view: nextView, selectedLevel: lvl },
          "",
          viewToHash(nextView, lvl)
        );
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    },
    [selectedLevel]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.history.state?.view) {
      window.history.replaceState(
        { view: { kind: "path" } satisfies ViewState, selectedLevel: "A1" as CefrLevel },
        "",
        window.location.hash || viewToHash({ kind: "path" }, "A1")
      );
    }

    const onPopState = (e: PopStateEvent) => {
      userNavigatedRef.current = true;
      const state = e.state as { view?: ViewState; selectedLevel?: CefrLevel } | null;
      const nextView: ViewState = state?.view ?? { kind: "path" };
      const nextLvl: CefrLevel = state?.selectedLevel ?? "A1";
      setLastOutcome(null);
      setTopicLoadError(null);
      setSelectedLevel(nextLvl);

      if (nextView.kind === "topic" || nextView.kind === "runner") {
        setLoadingTopic(true);
        void loadUnitContent(nextView.level, nextView.topicId)
          .then((unit) => {
            setLoadedTopic(unit);
            setView(nextView);
            window.scrollTo({ top: 0, behavior: "instant" });
          })
          .catch((err) => {
            setTopicLoadError(err instanceof Error ? err.message : "Failed to load unit.");
            setView({ kind: "path" });
          })
          .finally(() => {
            setLoadingTopic(false);
          });
      } else {
        setView(nextView);
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    const initialHash = typeof window !== "undefined" ? window.location.hash : "";

    void fetchSession()
      .then(async (res) => {
        if (!active) return;
        setRegistrationEnabled(res.registrationEnabled ?? true);
        const activeSnap =
          res.authenticated && res.snapshot ? res.snapshot : loadGuestSnapshot();
        setSnapshot(activeSnap);
        setIsAdmin(Boolean(res.authenticated && res.isAdmin));

        // Restore deep-linked hash route cleanly if unlocked and user hasn't navigated yet
        const parsed = parseHashRoute(initialHash);
        if (!parsed || userNavigatedRef.current || parsed.view.kind === "path") {
          if (parsed?.view.kind === "path" && !activeSnap.user.isGuest) {
            setSelectedLevel(parsed.level);
          }
          return;
        }

        const isGuest = Boolean(activeSnap.user.isGuest);
        if (
          isGuest &&
          (parsed.view.kind === "vault" ||
            parsed.view.kind === "badges" ||
            parsed.view.kind === "leaderboard")
        ) {
          return;
        }

        if (parsed.view.kind === "topic" || parsed.view.kind === "runner") {
          const map = buildProgressMap(activeSnap.progress);
          const blocker =
            parsed.view.kind === "topic"
              ? getUnlockBlockerMessage(map, parsed.view.level, parsed.view.topicId)
              : getUnlockBlockerMessage(
                  map,
                  parsed.view.level,
                  parsed.view.topicId,
                  parsed.view.moduleType,
                  parsed.view.tier
                );
          if (blocker || (isGuest && !isGuestAllowedTopic(parsed.view.level, parsed.view.topicId))) {
            return;
          }
          try {
            const unit = await loadUnitContent(parsed.view.level, parsed.view.topicId);
            if (!active || userNavigatedRef.current) return;
            setLoadedTopic(unit);
            setSelectedLevel(parsed.level);
            setView(parsed.view);
            window.history.replaceState(
              { view: parsed.view, selectedLevel: parsed.level },
              "",
              viewToHash(parsed.view, parsed.level)
            );
          } catch {
            // Stay on home path if unit load fails on initial boot
          }
        } else {
          setView(parsed.view);
          window.history.replaceState(
            { view: parsed.view, selectedLevel: parsed.level },
            "",
            viewToHash(parsed.view, parsed.level)
          );
        }
      })
      .catch(() => {
        if (active) {
          setSnapshot(loadGuestSnapshot());
          setIsAdmin(false);
        }
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Idle-prefetch next recommended unit when browsing path
  useEffect(() => {
    if (loadingSession || view.kind !== "path") return;
    const map = buildProgressMap(snapshot.progress);
    const next = getNextRecommendedStep(map, selectedLevel);
    if (snapshot.user.isGuest && !isGuestAllowedTopic(next.level, next.topicId)) return;

    const timer = window.setTimeout(() => {
      prefetchUnitContent(next.level, next.topicId);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [loadingSession, selectedLevel, snapshot.progress, snapshot.user.isGuest, view.kind]);

  const learnedVocabIdsRef = useRef<Set<string>>(new Set());
  const learnedVocabIds = useMemo(() => {
    const nextIds = snapshot.learnedVocab
      .filter((v) => v.passiveLearned || v.activeLearned)
      .map((v) => v.vocabId);
    const prev = learnedVocabIdsRef.current;
    if (nextIds.length === prev.size && nextIds.every((id) => prev.has(id))) {
      return prev;
    }
    const created = new Set(nextIds);
    learnedVocabIdsRef.current = created;
    return created;
  }, [snapshot.learnedVocab]);

  const openAuthPrompt = useCallback(
    (reason: string | null = null, preferredMode: AuthModalMode = "register") => {
      setAuthModalMode(!registrationEnabled && preferredMode === "register" ? "login" : preferredMode);
      setAuthReason(reason);
      setAuthModalOpen(true);
    },
    [registrationEnabled]
  );

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const isGuestBlocked = (level: CefrLevel, topicId: string) =>
    Boolean(snapshot.user.isGuest) && !isGuestAllowedTopic(level, topicId);

  const openProtectedView = (target: "leaderboard" | "badges" | "vault") => {
    if (snapshot.user.isGuest) {
      openAuthPrompt(
        "Sign in to unlock Leaderboard, Badges, Mistakes Vault, and A1 Concept 2 through C2."
      );
      return;
    }
    navigate({ kind: target });
  };

  const openTopic = async (level: CefrLevel, topicId: string) => {
    if (loadingTopic) return;
    const map = buildProgressMap(snapshot.progress);
    const blocker = getUnlockBlockerMessage(map, level, topicId);
    if (blocker) return;

    if (isGuestBlocked(level, topicId)) {
      openAuthPrompt(
        "Sign in to unlock Concept 2, Topics across A1–C2, Leaderboard, Badges, and Mistakes Vault."
      );
      return;
    }

    setLoadingTopic(true);
    setTopicLoadError(null);
    try {
      const unit = await loadUnitContent(level, topicId);
      setLoadedTopic(unit);
      setLastOutcome(null);
      navigate({ kind: "topic", level, topicId }, level);
    } catch (err) {
      setTopicLoadError(err instanceof Error ? err.message : "Failed to load unit content.");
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
    if (loadingTopic) return;
    const map = buildProgressMap(snapshot.progress);
    const blocker = getUnlockBlockerMessage(map, level, topicId, moduleType, tier);
    if (blocker) return;

    if (isGuestBlocked(level, topicId)) {
      setAuthModalMode("register");
      setAuthReason("Sign in or create a free account to continue beyond A1 Concept 1.");
      setAuthModalOpen(true);
      return;
    }

    setTopicLoadError(null);
    if (!loadedTopic || loadedTopic.id !== topicId) {
      setLoadingTopic(true);
      try {
        const unit = await loadUnitContent(level, topicId);
        setLoadedTopic(unit);
      } catch (err) {
        setTopicLoadError(err instanceof Error ? err.message : "Failed to load unit content.");
        setLoadingTopic(false);
        return;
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
    newlyMasteredVocab?: { vocabId: string; answer: string; variant?: VocabAnswerVariant };
    verifiedTranslation?: { itemId: string; answer: string };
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
        params.newlyMasteredVocab &&
        params.moduleType === "vocab" &&
        (params.stage === "passive" || params.stage === "active")
      ) {
        nextSnap = saveGuestVocabMastery({
          vocabIds: [params.newlyMasteredVocab.vocabId],
          unitId: params.unitId,
          level: params.level,
          mode: params.stage,
        });
      }
      setSnapshot(nextSnap);
      return;
    }

    try {
      const queueReq = saveQueueStateApi({
        unitId: params.unitId,
        moduleType: params.moduleType,
        stage: params.stage,
        masteredIds: params.masteredIds,
        totalCount: params.totalCount,
        firstTryCorrectCount: params.firstTryCorrectCount,
        attemptsCount: params.attemptsCount,
        verifiedTranslation: params.verifiedTranslation,
      });

      const needsVocabSync =
        Boolean(params.newlyMasteredVocab) &&
        params.moduleType === "vocab" &&
        (params.stage === "passive" || params.stage === "active");

      if (needsVocabSync && params.newlyMasteredVocab) {
        const vocabReq = recordVocabMasteryApi({
          items: [params.newlyMasteredVocab],
          unitId: params.unitId,
          level: params.level,
          mode: params.stage as VocabMode,
        });
        const [queueRes, vocRes] = await Promise.all([queueReq, vocabReq]);
        setSnapshot({
          ...vocRes.snapshot,
          queueStates: queueRes.snapshot.queueStates,
        });
      } else {
        const res = await queueReq;
        setSnapshot(res.snapshot);
      }
    } catch {
      // Background checkpoint failure does not block current session
    }
  };

  const handleModuleComplete = async (
    level: CefrLevel,
    topicId: string,
    moduleType: ModuleType,
    tier: ModuleStage,
    submission: ModuleSubmissionInput
  ) => {
    if (snapshot.user.isGuest) {
      if (!loadedTopic || loadedTopic.id !== topicId) return;
      const graded = gradeModuleSubmission({
        topic: loadedTopic,
        moduleType,
        tier,
        submission,
        existingQueueMasteredIds: activeQueueState?.masteredIds,
        existingQueueFirstTryCount: activeQueueState?.firstTryCorrectCount,
        learnedVocabIds,
      });
      if (!graded.ok) {
        setLastOutcome((prev) => ({
          outcome: prev?.outcome ?? {
            snapshot,
            passed: false,
            xpEarned: 0,
            newlyEarnedBadges: [],
          },
          score: 0,
          error: graded.error,
          runKey: prev?.runKey ?? 1,
        }));
        return;
      }
      const res = submitGuestModuleScore({
        level,
        topicId,
        moduleType,
        tier,
        score: graded.score,
        missedItems: graded.missedItems,
        masteredVocabIds: graded.masteredVocabIds,
      });
      if (!res.ok) {
        setLastOutcome((prev) => ({
          outcome: prev?.outcome ?? {
            snapshot,
            passed: false,
            xpEarned: 0,
            newlyEarnedBadges: [],
          },
          score: graded.score,
          error: res.error,
          runKey: prev?.runKey ?? 1,
        }));
        return;
      }
      setSnapshot(res.data.snapshot);
      setLastOutcome({
        outcome: res.data,
        score: graded.score,
        error: null,
        runKey: Date.now(),
      });
      return;
    }

    setSubmittingReward(true);
    try {
      const outcome = await submitModuleScore({
        level,
        topicId,
        moduleType,
        tier,
        submission,
      });
      const finalScore = outcome.score ?? (outcome.passed ? 100 : 0);
      setSnapshot(outcome.snapshot);
      setLastOutcome({
        outcome,
        score: finalScore,
        error: null,
        runKey: Date.now(),
      });
    } catch (err) {
      setLastOutcome({
        outcome: {
          snapshot,
          passed: false,
          xpEarned: 0,
          newlyEarnedBadges: [],
        },
        score: 0,
        error: err instanceof Error ? err.message : "Failed to save score.",
        runKey: Date.now(),
      });
    } finally {
      setSubmittingReward(false);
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
    clearUnitCache();
    setIsAdmin(false);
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

  const showMobileBottomNav = view.kind !== "runner";
  const earnedBadgesCount = snapshot.achievements.filter((a) => Boolean(a.unlockedAt)).length;
  const activeMobileTab: MobileNavTab =
    view.kind === "leaderboard"
      ? "leaderboard"
      : view.kind === "badges"
        ? "badges"
        : view.kind === "vault"
          ? "vault"
          : "path";

  const handleMobileTabSelect = (tab: MobileNavTab) => {
    setLastOutcome(null);
    if (tab === "password") {
      openAuthPrompt(null, snapshot.user.isGuest ? "register" : "change");
      return;
    }
    if (tab === "path") {
      navigate({ kind: "path" });
      return;
    }
    openProtectedView(tab);
  };

  return (
    <div className="min-h-screen bg-canvas text-foreground">
      <TopNav
        user={snapshot.user}
        weakCount={snapshot.weakItems.length}
        pendingFriendRequests={snapshot.pendingFriendRequests ?? 0}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onOpenLeaderboard={() => openProtectedView("leaderboard")}
        onOpenVault={() => openProtectedView("vault")}
        onOpenAuth={() => openAuthPrompt(null, "register")}
        onOpenChangePassword={() => openAuthPrompt(null, "change")}
        onLogout={() => void handleLogout()}
        onGoHome={() => {
          setLastOutcome(null);
          navigate({ kind: "path" });
        }}
      />

      <main
        className={`px-3 py-4 sm:px-5 sm:py-5 ${showMobileBottomNav ? "pb-20 sm:pb-5" : ""}`}
      >
        {loadingTopic && !loadingSession && (
          <div
            role="status"
            className="mx-auto mb-3 max-w-6xl rounded-md border border-accent/40 bg-accent-soft px-3 py-2 text-xs font-medium text-on-accent-soft"
          >
            Opening unit...
          </div>
        )}

        {topicLoadError && (
          <div
            role="alert"
            className="mx-auto mb-3 flex max-w-6xl items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive-soft px-3 py-2 text-xs text-on-destructive-soft"
          >
            <span>{topicLoadError}</span>
            <button
              type="button"
              onClick={() => setTopicLoadError(null)}
              className="shrink-0 font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {loadingSession ? (
          <div className="mx-auto max-w-6xl rounded-lg border border-border bg-card p-6 text-center text-xs font-medium text-muted-foreground">
            Loading Sprachwerk curriculum...
          </div>
        ) : (
          <Suspense fallback={<ViewFallback />}>
            {view.kind === "path" ||
            (Boolean(snapshot.user.isGuest) &&
              (view.kind === "vault" || view.kind === "badges" || view.kind === "leaderboard")) ? (
              <CefrPathMap
                snapshot={snapshot}
                selectedLevel={snapshot.user.isGuest ? "A1" : selectedLevel}
                registrationEnabled={registrationEnabled}
                isAdmin={isAdmin}
                onSelectLevel={(lvl) => {
                  if (snapshot.user.isGuest && lvl !== "A1") {
                    openAuthPrompt(
                      "Sign in to unlock A2–C2 levels, Leaderboard, Badges, and Mistakes Vault."
                    );
                    return;
                  }
                  navigate({ kind: "path" }, lvl);
                }}
                onOpenTopic={(lvl, tid) => void openTopic(lvl, tid)}
                onContinueNext={() => void handleContinueNext()}
                onOpenAuth={(reason) => openAuthPrompt(reason, "register")}
                onUpdateGoal={async (goal) => {
                  const res = await updateDailyGoalApi(goal);
                  setSnapshot(res.snapshot);
                }}
                onToggleRegistration={async (enabled) => {
                  const res = await setRegistrationEnabledApi(enabled);
                  setRegistrationEnabled(res.registrationEnabled);
                }}
              />
            ) : view.kind === "vault" ? (
              <MistakesVault
                weakItems={snapshot.weakItems}
                onResolve={handleResolveWeakItem}
                onBack={() => navigate({ kind: "path" })}
              />
            ) : view.kind === "badges" ? (
              <BadgesView
                snapshot={snapshot}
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
                onUpdateGoal={async (goal) => {
                  const res = await updateDailyGoalApi(goal);
                  setSnapshot(res.snapshot);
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
                {submittingReward && !lastOutcome && (
                  <div className="mx-auto max-w-4xl">
                    <ScoreResultCard
                      loading
                      score={0}
                      passed={false}
                      xpEarned={0}
                      newlyEarnedBadges={[]}
                      title={`${MODULE_LABELS[view.moduleType].de} (${STAGE_LABELS[view.tier].en})`}
                      canContinueNext={false}
                      onRetry={handleRetryRunner}
                      onContinueNext={() => {}}
                      onBackToTopic={() =>
                        navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                      }
                    />
                  </div>
                )}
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

                {view.moduleType === "vocab" && !lastOutcome && !submittingReward && (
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
                        newlyMasteredVocab: state.newlyMasteredVocab,
                      })
                    }
                    onComplete={(submission) =>
                      handleModuleComplete(view.level, view.topicId, "vocab", view.tier, submission)
                    }
                  />
                )}
                {view.moduleType === "translation" && !lastOutcome && !submittingReward && (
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
                        verifiedTranslation: state.verifiedTranslation,
                      })
                    }
                    onComplete={(submission) =>
                      handleModuleComplete(
                        view.level,
                        view.topicId,
                        "translation",
                        view.tier,
                        submission
                      )
                    }
                  />
                )}
                {view.moduleType === "reading" && !lastOutcome && !submittingReward && (
                  <ReadingRunner
                    key={`${view.topicId}-read-${view.tier}`}
                    topic={loadedTopic}
                    tier={view.tier as DifficultyTier}
                    onBack={() =>
                      navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                    }
                    onComplete={(submission) =>
                      handleModuleComplete(view.level, view.topicId, "reading", view.tier, submission)
                    }
                  />
                )}
                {view.moduleType === "listening" && !lastOutcome && !submittingReward && (
                  <ListeningRunner
                    key={`${view.topicId}-listen-${view.tier}`}
                    topic={loadedTopic}
                    tier={view.tier as DifficultyTier}
                    onBack={() =>
                      navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                    }
                    onComplete={(submission) =>
                      handleModuleComplete(
                        view.level,
                        view.topicId,
                        "listening",
                        view.tier,
                        submission
                      )
                    }
                  />
                )}
                {view.moduleType === "writing" && !lastOutcome && !submittingReward && (
                  <WritingRunner
                    key={`${view.topicId}-write-${view.tier}`}
                    topic={loadedTopic}
                    tier={view.tier as DifficultyTier}
                    onBack={() =>
                      navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                    }
                    onComplete={(submission) =>
                      handleModuleComplete(view.level, view.topicId, "writing", view.tier, submission)
                    }
                  />
                )}
                {view.moduleType === "speaking" && !lastOutcome && !submittingReward && (
                  <SpeakingRunner
                    key={`${view.topicId}-speak-${view.tier}`}
                    topic={loadedTopic}
                    tier={view.tier as DifficultyTier}
                    onBack={() =>
                      navigate({ kind: "topic", level: view.level, topicId: view.topicId }, view.level)
                    }
                    onComplete={(submission) =>
                      handleModuleComplete(
                        view.level,
                        view.topicId,
                        "speaking",
                        view.tier,
                        submission
                      )
                    }
                  />
                )}
              </div>
            ) : null}
          </Suspense>
        )}
      </main>

      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={authModalOpen}
            initialMode={authModalMode}
            registrationEnabled={registrationEnabled}
            guestProgress={snapshot.user.isGuest ? snapshot.progress : []}
            initialReason={authReason}
            onClose={closeAuthModal}
            onAuthenticated={(nextSnap, meta) => {
              clearUnitCache();
              setSnapshot(nextSnap);
              if (typeof meta?.registrationEnabled === "boolean") {
                setRegistrationEnabled(meta.registrationEnabled);
              }
              setIsAdmin(Boolean(meta?.isAdmin));
              setLastOutcome(null);
            }}
          />
        </Suspense>
      )}

      {showMobileBottomNav && (
        <MobileBottomNav
          activeTab={activeMobileTab}
          isGuest={Boolean(snapshot.user.isGuest)}
          weakCount={snapshot.weakItems.length}
          pendingFriendRequests={snapshot.pendingFriendRequests ?? 0}
          earnedBadgesCount={earnedBadgesCount}
          onSelectTab={handleMobileTabSelect}
        />
      )}
    </div>
  );
}
export default App;
