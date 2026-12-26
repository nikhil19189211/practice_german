import { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Headphones,
  Languages,
  Lock,
  Mic,
  PenTool,
  Play,
  ShieldAlert,
  Volume2,
} from "lucide-react";
import { getTopicById } from "../../shared/curriculumManifest.ts";
import {
  buildProgressMap,
  getStagesForModule,
  getUnlockBlockerMessage,
  isModuleCompleted,
  isModuleUnlocked,
  isTierPassed,
  isTierUnlocked,
  MODULE_LABELS,
  STAGE_LABELS,
} from "../../shared/progression.ts";
import {
  MODULE_ORDER,
  PASS_THRESHOLD,
  type LearnedVocabRecord,
  type ModuleStage,
  type ModuleType,
  type ProgressRecord,
  type TopicContent,
} from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";

interface TopicHubProps {
  topic: TopicContent;
  progress: ProgressRecord[];
  learnedVocab: LearnedVocabRecord[];
  onBack: () => void;
  onStartModule: (moduleType: ModuleType, stage: ModuleStage) => void;
}

const MODULE_ICONS: Record<ModuleType, typeof BookOpen> = {
  vocab: BookOpen,
  translation: Languages,
  reading: BookOpen,
  listening: Headphones,
  writing: PenTool,
  speaking: Mic,
};

function getArticleBadgeClass(article: string): string {
  switch (article) {
    case "der":
      return "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800";
    case "die":
      return "bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800";
    case "das":
      return "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800";
    default:
      return "bg-muted text-foreground border-border";
  }
}

type DeckFilter = "all" | "der" | "die" | "das" | "unlearned";

export function TopicHub({
  topic,
  progress,
  learnedVocab,
  onBack,
  onStartModule,
}: TopicHubProps) {
  const [tab, setTab] = useState<"pipeline" | "deck">("pipeline");
  const [deckFilter, setDeckFilter] = useState<DeckFilter>("all");
  const [blockerAlert, setBlockerAlert] = useState<string | null>(null);
  const progressMap = buildProgressMap(progress);
  const manifestUnit = getTopicById(topic.id);
  const unitModules: readonly ModuleType[] = manifestUnit?.modules ?? MODULE_ORDER;
  const learnedMap = new Map(learnedVocab.map((v) => [v.vocabId, v]));

  const handleStageClick = (mod: ModuleType, stage: ModuleStage) => {
    const blocker = getUnlockBlockerMessage(
      progressMap,
      topic.level,
      topic.id,
      mod,
      stage
    );
    if (blocker) {
      setBlockerAlert(blocker);
      return;
    }
    setBlockerAlert(null);
    onStartModule(mod, stage);
  };

  const filteredVocab = topic.vocab.filter((entry) => {
    if (deckFilter === "all") return true;
    if (deckFilter === "unlearned") {
      const status = learnedMap.get(entry.id);
      return !(status?.passiveLearned || status?.activeLearned);
    }
    return entry.article === deckFilter;
  });

  return (
    <div className="mx-auto max-w-5xl space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to {topic.level}</span>
        </button>

        <div className="inline-flex rounded-md border border-border bg-muted p-0.5">
          <button
            type="button"
            onClick={() => setTab("pipeline")}
            className={`min-h-9 rounded px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 ${
              tab === "pipeline"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {unitModules.length}-Step Pipeline
          </button>
          {topic.vocab.length > 0 && (
            <button
              type="button"
              onClick={() => setTab("deck")}
              className={`min-h-9 rounded px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 ${
                tab === "deck"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Wortschatz ({topic.vocab.length})
            </button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-on-primary">
            {topic.level} • {topic.kind === "concept" ? "CONCEPT" : topic.kind === "capstone" ? "CAPSTONE" : "TOPIC"} {topic.order}
          </span>
          <span className="font-mono text-[11px] text-on-accent-soft">
            {topic.kind === "concept"
              ? "Vocab + 200 Translations"
              : `Pass gate: ≥ ${PASS_THRESHOLD}%`}
          </span>
        </div>
        <h1 className="mt-1.5 font-heading text-lg font-bold text-foreground sm:text-xl">
          {topic.titleDe}
        </h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {topic.titleEn} — {topic.description}
        </p>
        <p className="mt-1 text-[11px] font-medium text-foreground/80">
          Focus: {topic.goetheFocus}
        </p>
      </div>

      {blockerAlert && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-amber-400/50 bg-warning-soft p-3 text-xs text-on-warning-soft"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div className="flex-1">{blockerAlert}</div>
          <button
            type="button"
            onClick={() => setBlockerAlert(null)}
            className="text-xs font-medium underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Close
          </button>
        </div>
      )}

      {tab === "pipeline" ? (
        <div className="space-y-2.5">
          {unitModules.map((mod, idx) => {
            const Icon = MODULE_ICONS[mod];
            const modUnlocked = isModuleUnlocked(progressMap, topic.level, topic.id, mod);
            const modDone = isModuleCompleted(progressMap, topic.level, topic.id, mod);
            const stages = getStagesForModule(mod);

            return (
              <div
                key={mod}
                className={`rounded-lg border p-3 transition ${
                  modDone
                    ? "border-accent/35 bg-accent-soft/40"
                    : modUnlocked
                      ? "border-border bg-card"
                      : "border-border/60 bg-muted/40 opacity-85"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                        modDone
                          ? "bg-accent text-on-accent"
                          : modUnlocked
                            ? "bg-primary text-on-primary"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {modDone ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : modUnlocked ? (
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Lock className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="font-mono">
                          Step {idx + 1}/{unitModules.length}
                        </span>
                        {mod !== "vocab" && mod !== "translation" && !modUnlocked && (
                          <span>• Unlocks after Vocab + Translation</span>
                        )}
                      </div>
                      <h2 className="font-heading text-sm font-semibold text-foreground">
                        {MODULE_LABELS[mod].de}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({MODULE_LABELS[mod].en})
                        </span>
                      </h2>
                    </div>
                  </div>

                  <div
                    className={`grid gap-1 sm:w-auto sm:gap-1.5 ${
                      stages.length === 2 ? "grid-cols-2" : "grid-cols-3"
                    }`}
                  >
                    {stages.map((stage) => {
                      const unlocked = isTierUnlocked(
                        progressMap,
                        topic.level,
                        topic.id,
                        mod,
                        stage
                      );
                      const passed = isTierPassed(
                        progressMap,
                        topic.level,
                        topic.id,
                        mod,
                        stage
                      );
                      const rec = progress.find(
                        (p) =>
                          p.topicId === topic.id &&
                          p.moduleType === mod &&
                          p.tier === stage
                      );

                      return (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => handleStageClick(mod, stage)}
                          className={`flex min-h-11 min-w-0 flex-col items-center justify-center rounded-md border px-1 py-1 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 sm:px-2.5 sm:py-1.5 ${
                            passed
                              ? "border-accent/40 bg-accent-soft text-on-accent-soft hover:opacity-90"
                              : unlocked
                                ? "border-border bg-card text-foreground hover:border-accent-bar hover:bg-muted/50"
                                : "border-border/70 bg-muted text-muted-foreground hover:border-amber-400"
                          }`}
                        >
                          <div className="flex max-w-full items-center gap-1 text-[11px] font-semibold">
                            {passed ? (
                              <CheckCircle2 className="h-3 w-3 shrink-0 text-accent-bar" aria-hidden="true" />
                            ) : unlocked ? (
                              <Play className="h-2.5 w-2.5 shrink-0 fill-current text-accent-bar" aria-hidden="true" />
                            ) : (
                              <Lock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                            )}
                            <span className="truncate">{STAGE_LABELS[stage].en}</span>
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {rec ? `${rec.bestScore}%` : STAGE_LABELS[stage].de}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex flex-col gap-2.5 border-b border-border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-sm font-semibold text-foreground">
                Wortschatz-Tabelle
              </h2>
              <p className="text-[11px] text-muted-foreground">
                <span className="font-semibold text-sky-700 dark:text-sky-300">der</span>,{" "}
                <span className="font-semibold text-rose-700 dark:text-rose-300">die</span>,{" "}
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">das</span>, plural forms, status.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter vocabulary">
              {(["all", "der", "die", "das", "unlearned"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={deckFilter === f}
                  onClick={() => setDeckFilter(f)}
                  className={`min-h-10 rounded-md border px-2.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 sm:px-2 ${
                    deckFilter === f
                      ? "border-primary bg-primary text-on-primary"
                      : "border-border bg-muted/50 text-foreground hover:bg-muted"
                  }`}
                >
                  {f === "all" ? "All" : f === "unlearned" ? "Unlearned" : f}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-border">
            {filteredVocab.map((entry) => {
              const status = learnedMap.get(entry.id);
              const isLearned = Boolean(status?.passiveLearned || status?.activeLearned);
              return (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-2.5 px-3.5 py-2.5 sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.article && (
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${getArticleBadgeClass(
                            entry.article
                          )}`}
                        >
                          {entry.article}
                        </span>
                      )}
                      <span className="text-sm font-semibold text-foreground">
                        {entry.word}
                      </span>
                      {entry.plural && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          (Pl: {entry.plural})
                        </span>
                      )}
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {entry.partOfSpeech}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          isLearned
                            ? "bg-accent-soft text-on-accent-soft"
                            : "bg-warning-soft text-on-warning-soft"
                        }`}
                      >
                        {isLearned ? "LEARNED" : "NEW"}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-on-accent-soft">
                      {entry.english}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground">{entry.exampleDe}</span> — {entry.exampleEn}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label={`Listen to ${entry.article ? `${entry.article} ` : ""}${entry.word}`}
                    onClick={() =>
                      void speakGermanText(
                        entry.article
                          ? `${entry.article} ${entry.word}. ${entry.exampleDe}`
                          : `${entry.word}. ${entry.exampleDe}`
                      )
                    }
                    className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0 sm:min-w-0"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Listen</span>
                  </button>
                </div>
              );
            })}
            {filteredVocab.length === 0 && (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No vocabulary entries match this filter.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
