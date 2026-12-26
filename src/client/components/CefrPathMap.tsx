import { useMemo, useState } from "react";
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  Lock,
  Play,
  ShieldAlert,
} from "lucide-react";
import { exportBackupSnapshot } from "../utils/backup.ts";
import { DailyGoalCard } from "./DailyGoalCard.tsx";
import { getTopicsForLevel, LEVEL_INFO, TOPIC_MANIFEST } from "../../shared/curriculumManifest.ts";

const TOTAL_CURRICULUM_VOCAB = TOPIC_MANIFEST.reduce((sum, t) => sum + t.vocabCount, 0);
import {
  buildProgressMap,
  computeLevelReadiness,
  getNextRecommendedStep,
  getStagesForModule,
  getUnlockBlockerMessage,
  isGuestAllowedTopic,
  isLevelCompleted,
  isLevelUnlocked,
  isTierPassed,
  isTopicCompleted,
  isTopicUnlocked,
  MODULE_LABELS,
  STAGE_LABELS,
} from "../../shared/progression.ts";
import {
  CEFR_LEVELS,
  MODULE_ORDER,
  PASS_THRESHOLD,
  type CefrLevel,
  type UserProgressSnapshot,
} from "../../shared/types.ts";

interface CefrPathMapProps {
  snapshot: UserProgressSnapshot;
  selectedLevel: CefrLevel;
  registrationEnabled?: boolean;
  isAdmin?: boolean;
  onSelectLevel: (level: CefrLevel) => void;
  onOpenTopic: (level: CefrLevel, topicId: string) => void;
  onContinueNext: () => void;
  onOpenAuth: (reason: string) => void;
  onUpdateGoal: (goalXp: number) => Promise<void>;
  onToggleRegistration?: (enabled: boolean) => Promise<void>;
}

export function CefrPathMap({
  snapshot,
  selectedLevel,
  registrationEnabled = true,
  isAdmin = false,
  onSelectLevel,
  onOpenTopic,
  onContinueNext,
  onOpenAuth,
  onUpdateGoal,
  onToggleRegistration,
}: CefrPathMapProps) {
  const [blockerAlert, setBlockerAlert] = useState<string | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);

  const progressMap = useMemo(() => buildProgressMap(snapshot.progress), [snapshot.progress]);
  const nextStep = useMemo(
    () => getNextRecommendedStep(progressMap, selectedLevel),
    [progressMap, selectedLevel]
  );
  const levelInfo = LEVEL_INFO[selectedLevel];
  const topics = useMemo(() => getTopicsForLevel(selectedLevel), [selectedLevel]);
  const readiness = useMemo(
    () => computeLevelReadiness(progressMap, selectedLevel),
    [progressMap, selectedLevel]
  );
  const levelSummaries = useMemo(
    () =>
      CEFR_LEVELS.map((level) => ({
        level,
        unlocked: isLevelUnlocked(progressMap, level) && !(snapshot.user.isGuest && level !== "A1"),
        completed: isLevelCompleted(progressMap, level),
        readiness: computeLevelReadiness(progressMap, level),
      })),
    [progressMap, snapshot.user.isGuest]
  );

  const learnedInLevel = useMemo(
    () =>
      snapshot.learnedVocab.filter(
        (v) => v.level === selectedLevel && (v.passiveLearned || v.activeLearned)
      ).length,
    [selectedLevel, snapshot.learnedVocab]
  );
  const totalLearned = useMemo(
    () => snapshot.learnedVocab.filter((v) => v.passiveLearned || v.activeLearned).length,
    [snapshot.learnedVocab]
  );

  const handleLevelClick = (level: CefrLevel) => {
    if (snapshot.user.isGuest && level !== "A1") {
      onOpenAuth("Sign in to unlock A2–C2 levels, Leaderboard, Badges, and Mistakes Vault.");
      return;
    }
    const blocker = getUnlockBlockerMessage(progressMap, level);
    if (blocker) {
      setBlockerAlert(blocker);
      return;
    }
    setBlockerAlert(null);
    onSelectLevel(level);
  };

  const handleTopicClick = (topicId: string) => {
    if (snapshot.user.isGuest && !isGuestAllowedTopic(selectedLevel, topicId)) {
      onOpenAuth(
        "Sign in to unlock Concept 2, Topics across A1–C2, Leaderboard, Badges, and Mistakes Vault."
      );
      return;
    }
    const blocker = getUnlockBlockerMessage(progressMap, selectedLevel, topicId);
    if (blocker) {
      setBlockerAlert(blocker);
      return;
    }
    setBlockerAlert(null);
    onOpenTopic(selectedLevel, topicId);
  };

  const handleExportBackup = () => exportBackupSnapshot(snapshot);

  const earnedBadges = snapshot.achievements.filter((a) => Boolean(a.unlockedAt));

  const handleAdminToggle = async () => {
    if (!onToggleRegistration || adminBusy) return;
    setAdminBusy(true);
    try {
      await onToggleRegistration(!registrationEnabled);
    } finally {
      setAdminBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-3.5">
      {isAdmin && onToggleRegistration && (
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-3.5 w-3.5 text-accent-bar" aria-hidden="true" />
            <span className="font-semibold text-foreground">Owner Control</span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                registrationEnabled
                  ? "bg-accent-soft text-on-accent-soft"
                  : "bg-warning-soft text-on-warning-soft"
              }`}
            >
              {registrationEnabled ? "New Signups: ON" : "New Signups: OFF"}
            </span>
          </div>
          <button
            type="button"
            disabled={adminBusy}
            onClick={() => void handleAdminToggle()}
            className={`min-h-8 rounded-md border px-2.5 text-[11px] font-medium transition disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              registrationEnabled
                ? "border-destructive/40 bg-destructive-soft text-on-destructive-soft hover:opacity-90"
                : "border-accent/40 bg-accent-soft text-on-accent-soft hover:opacity-90"
            }`}
          >
            {adminBusy
              ? "Saving..."
              : registrationEnabled
                ? "Disable New Signups"
                : "Enable New Signups"}
          </button>
        </section>
      )}

      {/* Slim 1-Row Next Step Toolbar */}
      <section className="flex flex-col justify-between gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2.5 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
              NEXT • {nextStep.level}
            </span>
            <h1 className="truncate font-heading text-sm font-semibold text-foreground sm:text-base">
              {nextStep.topicTitleDe}
            </h1>
            <span className="text-xs text-muted-foreground">
              {MODULE_LABELS[nextStep.moduleType].de} • {STAGE_LABELS[nextStep.tier].en}
            </span>
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
            {totalLearned.toLocaleString()} / {TOTAL_CURRICULUM_VOCAB.toLocaleString()} vocab learned • {PASS_THRESHOLD}% gate
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onContinueNext}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-md bg-accent px-3.5 text-xs font-medium text-on-accent transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:h-9 sm:min-h-0 sm:w-auto"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Continue</span>
          </button>
          {snapshot.user.isGuest && (
            <button
              type="button"
              onClick={() =>
                onOpenAuth(
                  registrationEnabled
                    ? "Sign in or create an account to save Concept 1 progress and unlock A1–C2."
                    : "Sign in with your account to unlock A1 Concept 2 through C2, Ranks, Badges, and Mistakes Vault."
                )
              }
              className="min-h-10 w-full rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0 sm:w-auto"
            >
              {registrationEnabled ? "Create Account" : "Sign In"}
            </button>
          )}
        </div>
      </section>

      {/* Compact CEFR A1 -> C2 Ribbon */}
      <section aria-label="CEFR Level Progression">
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
          {levelSummaries.map(({ level, unlocked, completed, readiness: lvlReadiness }) => {
            const isSelected = selectedLevel === level;

            return (
              <button
                key={level}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleLevelClick(level)}
                className={`flex flex-col justify-between rounded-lg border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? "border-accent-bar bg-card ring-1 ring-accent-bar"
                    : unlocked
                      ? "border-border bg-card hover:border-foreground/30"
                      : "border-border/70 bg-muted/60 text-muted-foreground"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-heading text-sm font-bold text-foreground">
                    {level}
                  </span>
                  {completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-accent-bar" aria-hidden="true" />
                  ) : unlocked ? (
                    <span className="font-mono text-[11px] font-semibold text-accent-bar">
                      {lvlReadiness.overallPct}%
                    </span>
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>
                <div className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
                  {LEVEL_INFO[level].title}
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
                      completed || lvlReadiness.overallPct > 0 ? "bg-accent-bar" : "bg-muted"
                    }`}
                    style={{ transform: `scaleX(${lvlReadiness.overallPct / 100})` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {blockerAlert && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-amber-400/50 bg-warning-soft p-3 text-xs text-on-warning-soft"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div className="flex-1">
            <span className="font-semibold">Locked:</span> {blockerAlert}
          </div>
          <button
            type="button"
            onClick={() => setBlockerAlert(null)}
            className="text-xs font-medium underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split: Units Path + Compact Sidebar */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
            <div className="flex flex-col gap-1.5 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-on-primary">
                    {selectedLevel}
                  </span>
                  <h2 className="font-heading text-base font-semibold text-foreground">
                    {levelInfo.examName} — {levelInfo.title}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {levelInfo.subtitle} • {readiness.completedTopics}/{readiness.totalTopics} units done
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-0.5">
                <span className="font-mono text-[11px] font-medium text-on-accent-soft inline-flex items-center gap-1">
                  <BookOpenCheck className="h-3.5 w-3.5 text-accent-bar" aria-hidden="true" />
                  {learnedInLevel} / {levelInfo.targetNewVocab} vocab
                </span>
                <span className="text-[11px] text-muted-foreground">{levelInfo.passingRule}</span>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {topics.map((topic, index) => {
                const unlocked = isTopicUnlocked(progressMap, selectedLevel, topic.id);
                const completed = isTopicCompleted(progressMap, selectedLevel, topic.id);
                const requiresAccount =
                  Boolean(snapshot.user.isGuest) && !isGuestAllowedTopic(selectedLevel, topic.id);
                const isNext = nextStep.topicId === topic.id;

                let totalStages = 0;
                let passedStages = 0;
                for (const mod of topic.modules) {
                  for (const st of getStagesForModule(mod)) {
                    totalStages += 1;
                    if (isTierPassed(progressMap, selectedLevel, topic.id, mod, st)) {
                      passedStages += 1;
                    }
                  }
                }
                const topicPct =
                  totalStages === 0 ? 0 : Math.round((passedStages / totalStages) * 100);

                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleTopicClick(topic.id)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      completed
                        ? "border-accent/35 bg-accent-soft/50 hover:border-accent"
                        : isNext
                          ? "border-accent-bar bg-card ring-1 ring-accent-bar/40"
                          : unlocked && !requiresAccount
                            ? "border-border bg-card hover:bg-muted/40"
                            : "border-border/60 bg-muted/40 text-muted-foreground hover:border-amber-400"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                        completed
                          ? "bg-accent text-on-accent"
                          : unlocked && !requiresAccount
                            ? "bg-primary text-on-primary"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : unlocked && !requiresAccount ? (
                        index + 1
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <h3 className="line-clamp-2 font-heading text-xs font-semibold text-foreground sm:truncate sm:text-sm">
                            {topic.titleDe}
                          </h3>
                          {isNext && (
                            <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-on-accent-soft">
                              NEXT
                            </span>
                          )}
                          {requiresAccount && unlocked && (
                            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                              Account
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-[11px] font-medium text-muted-foreground">
                          {passedStages}/{totalStages} ({topicPct}%)
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                        <span className="truncate">{topic.titleEn}</span>
                        <span>•</span>
                        <span className="font-mono">
                          {topic.kind === "concept"
                            ? "2 modules"
                            : topic.kind === "capstone"
                              ? "Capstone"
                              : "6 modules"}
                        </span>
                        {topic.vocabCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="font-mono">{topic.vocabCount} words</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="min-w-0 space-y-3.5">
          <div className="rounded-lg border border-border bg-card p-3.5">
            <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {selectedLevel} Readiness
            </h3>
            <div className="mt-2.5 space-y-2">
              {MODULE_ORDER.map((mod) => {
                const pct = readiness.byModule[mod];
                return (
                  <div key={mod}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">
                        {MODULE_LABELS[mod].de}{" "}
                        <span className="text-[11px] text-muted-foreground">
                          ({MODULE_LABELS[mod].en})
                        </span>
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-foreground">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full w-full origin-left rounded-full bg-accent-bar transition-transform duration-300 ease-out"
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hidden sm:block">
            <DailyGoalCard
              user={snapshot.user}
              onUpdateGoal={onUpdateGoal}
              onExportBackup={handleExportBackup}
            />
          </div>

          <div className="hidden rounded-lg border border-border bg-card p-3.5 sm:block">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Badges
                </h3>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                {earnedBadges.length}/{snapshot.achievements.length}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {snapshot.achievements.map((badge) => {
                const isEarned = Boolean(badge.unlockedAt);
                return (
                  <div
                    key={badge.id}
                    title={badge.description}
                    className={`rounded-md border p-2 text-[11px] ${
                      isEarned
                        ? "border-amber-400/50 bg-warning-soft text-on-warning-soft"
                        : "border-border bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <div className="truncate font-semibold">{badge.title}</div>
                    <div className="mt-0.5 line-clamp-1 text-[10px] opacity-80">
                      {badge.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
