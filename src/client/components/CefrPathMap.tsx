import { useState } from "react";
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  Download,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react";
import { getTopicsForLevel, LEVEL_INFO } from "../../shared/curriculumManifest.ts";
import {
  buildProgressMap,
  computeLevelReadiness,
  getNextRecommendedStep,
  getStagesForModule,
  getUnlockBlockerMessage,
  isFirstConceptOfAnyLevel,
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
  onSelectLevel: (level: CefrLevel) => void;
  onOpenTopic: (level: CefrLevel, topicId: string) => void;
  onContinueNext: () => void;
  onOpenAuth: (reason: string) => void;
  onUpdateGoal: (goalXp: number) => Promise<void>;
}

export function CefrPathMap({
  snapshot,
  selectedLevel,
  onSelectLevel,
  onOpenTopic,
  onContinueNext,
  onOpenAuth,
  onUpdateGoal,
}: CefrPathMapProps) {
  const [blockerAlert, setBlockerAlert] = useState<string | null>(null);
  const progressMap = buildProgressMap(snapshot.progress);
  const nextStep = getNextRecommendedStep(progressMap, selectedLevel);
  const levelInfo = LEVEL_INFO[selectedLevel];
  const topics = getTopicsForLevel(selectedLevel);
  const readiness = computeLevelReadiness(progressMap, selectedLevel);

  const learnedInLevel = snapshot.learnedVocab.filter(
    (v) => v.level === selectedLevel && (v.passiveLearned || v.activeLearned)
  ).length;
  const totalLearned = snapshot.learnedVocab.filter(
    (v) => v.passiveLearned || v.activeLearned
  ).length;

  const handleLevelClick = (level: CefrLevel) => {
    const blocker = getUnlockBlockerMessage(progressMap, level);
    if (blocker) {
      setBlockerAlert(blocker);
      return;
    }
    setBlockerAlert(null);
    onSelectLevel(level);
  };

  const handleTopicClick = (topicId: string) => {
    if (snapshot.user.isGuest && !isFirstConceptOfAnyLevel(topicId)) {
      onOpenAuth(
        "Sign in or create a free account to unlock Concept 2 and all Topics across A1–C2 in Cloudflare D1."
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

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `goethemeister-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const earnedBadges = snapshot.achievements.filter((a) => Boolean(a.unlockedAt));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Hero Next-Step Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-6 text-white shadow-lg sm:p-8 dark:border-indigo-900">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Strict Goethe Mastery Path • Learned Vocab: {totalLearned} / 16,000+ • {PASS_THRESHOLD}% Exam Gate
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Next Step: {nextStep.level} — {nextStep.topicTitleDe}
            </h1>
            <p className="text-sm text-indigo-100/90 sm:text-base">
              Active target:{" "}
              <strong className="font-semibold text-white">
                {MODULE_LABELS[nextStep.moduleType].de} ({MODULE_LABELS[nextStep.moduleType].en})
              </strong>{" "}
              •{" "}
              <strong className="font-semibold text-white">
                {STAGE_LABELS[nextStep.tier].en} ({STAGE_LABELS[nextStep.tier].de})
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onContinueNext}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-md transition hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Continue Learning</span>
            </button>
            {snapshot.user.isGuest && (
              <button
                type="button"
                onClick={() =>
                  onOpenAuth(
                    "Save your Concept 1 streak & unlock all A1–C2 concepts and Goethe topics."
                  )
                }
                className="rounded-2xl border border-white/25 bg-white/10 px-4 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                Create Free Account
              </button>
            )}
          </div>
        </div>
      </section>

      {/* CEFR A1 -> C2 Selector Ribbon */}
      <section aria-label="CEFR Level Progression">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {CEFR_LEVELS.map((level) => {
            const unlocked = isLevelUnlocked(progressMap, level);
            const completed = isLevelCompleted(progressMap, level);
            const isSelected = selectedLevel === level;
            const lvlReadiness = computeLevelReadiness(progressMap, level);

            return (
              <button
                key={level}
                type="button"
                onClick={() => handleLevelClick(level)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20 dark:border-indigo-500 dark:bg-indigo-950/50"
                    : unlocked
                      ? "border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                      : "border-slate-200/80 bg-slate-100/70 text-slate-500 dark:border-slate-800/80 dark:bg-slate-900/50 dark:text-slate-500"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                    {level}
                  </span>
                  {completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : unlocked ? (
                    <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {lvlReadiness.overallPct}%
                    </span>
                  ) : (
                    <Lock className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <div className="mt-1 truncate text-xs font-medium text-slate-600 dark:text-slate-400">
                  {LEVEL_INFO[level].title}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {LEVEL_INFO[level].targetCumulativeVocab.toLocaleString()} words
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      completed ? "bg-emerald-500" : "bg-indigo-600"
                    }`}
                    style={{ width: `${lvlReadiness.overallPct}%` }}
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
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="flex-1">
            <div className="font-semibold">Step-by-Step Lock Active</div>
            <p className="mt-0.5 text-xs sm:text-sm">{blockerAlert}</p>
          </div>
          <button
            type="button"
            onClick={() => setBlockerAlert(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split: Concepts + Topics Path + Readiness & Achievements */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-indigo-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    {selectedLevel}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {levelInfo.examName} — {levelInfo.title}
                  </h2>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {levelInfo.subtitle} • {readiness.completedTopics}/{readiness.totalTopics} units completed
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {levelInfo.passingRule}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  {selectedLevel} Vocab Learned: {learnedInLevel} / {levelInfo.targetNewVocab}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {topics.map((topic, index) => {
                const unlocked = isTopicUnlocked(progressMap, selectedLevel, topic.id);
                const completed = isTopicCompleted(progressMap, selectedLevel, topic.id);
                const requiresAccount =
                  snapshot.user.isGuest && !isFirstConceptOfAnyLevel(topic.id);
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
                    className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition ${
                      completed
                        ? "border-emerald-200 bg-emerald-50/40 hover:border-emerald-300 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                        : isNext
                          ? "border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/15 hover:border-indigo-500 dark:border-indigo-600 dark:bg-indigo-950/30"
                          : unlocked && !requiresAccount
                            ? "border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
                            : "border-slate-200/70 bg-slate-50 text-slate-500 hover:border-amber-300 dark:border-slate-800/70 dark:bg-slate-950/60"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold ${
                        completed
                          ? "bg-emerald-600 text-white"
                          : unlocked && !requiresAccount
                            ? topic.kind === "concept"
                              ? "bg-sky-600 text-white"
                              : "bg-indigo-600 text-white"
                            : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : unlocked && !requiresAccount ? (
                        index + 1
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                              topic.kind === "concept"
                                ? "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                                : topic.kind === "capstone"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                                  : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                            }`}
                          >
                            {topic.kind === "concept"
                              ? "CONCEPT • 2 MODULES"
                              : topic.kind === "capstone"
                                ? "CAPSTONE EXAM"
                                : "TOPIC • 6 MODULES"}
                          </span>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {topic.titleDe}
                          </h3>
                          {isNext && (
                            <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white">
                              ACTIVE STEP
                            </span>
                          )}
                          {requiresAccount && unlocked && (
                            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              Account Required
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {passedStages}/{totalStages} stages ({topicPct}%)
                        </span>
                      </div>

                      <div className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                        {topic.titleEn} — {topic.description}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-indigo-700 dark:text-indigo-400">
                        <span>Goethe Focus: {topic.goetheFocus}</span>
                        {topic.vocabCount > 0 && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {topic.vocabCount} vocab words
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Goethe 6-Pillar Readiness + Goal + Achievements */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {selectedLevel} Goethe Readiness Breakdown
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              All 6 pillars across concepts & topics in {selectedLevel}
            </p>
            <div className="mt-4 space-y-3">
              {MODULE_ORDER.map((mod) => {
                const pct = readiness.byModule[mod];
                return (
                  <div key={mod}>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700 dark:text-slate-300">
                        {MODULE_LABELS[mod].de}{" "}
                        <span className="font-normal text-slate-500">
                          ({MODULE_LABELS[mod].en})
                        </span>
                      </span>
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">{pct}%</span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct >= 85 ? "bg-emerald-500" : "bg-indigo-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Daily XP Goal</h3>
              </div>
              <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {snapshot.user.dailyXpEarned}/{snapshot.user.dailyGoalXp}
              </span>
            </div>
            <div className="mt-3 flex gap-2">
              {[100, 150, 250].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  disabled={snapshot.user.isGuest}
                  onClick={() => void onUpdateGoal(goal)}
                  className={`flex-1 rounded-xl border py-1.5 font-mono text-xs font-semibold transition ${
                    snapshot.user.dailyGoalXp === goal
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:text-slate-400"
                  }`}
                >
                  {goal} XP
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleExportBackup}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Progress JSON Backup</span>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Badges</h3>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-500">
                {earnedBadges.length}/{snapshot.achievements.length}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {snapshot.achievements.map((badge) => {
                const isEarned = Boolean(badge.unlockedAt);
                return (
                  <div
                    key={badge.id}
                    title={badge.description}
                    className={`rounded-xl border p-2.5 text-xs transition ${
                      isEarned
                        ? "border-amber-300 bg-amber-50/70 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
                        : "border-slate-200 bg-slate-50/60 text-slate-400 dark:border-slate-800 dark:bg-slate-950/60"
                    }`}
                  >
                    <div className="font-semibold">{badge.title}</div>
                    <div className="mt-0.5 line-clamp-2 text-[10px] opacity-85">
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
