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
      return "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800";
    case "die":
      return "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800";
    case "das":
      return "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  }
}

export function TopicHub({
  topic,
  progress,
  learnedVocab,
  onBack,
  onStartModule,
}: TopicHubProps) {
  const [tab, setTab] = useState<"pipeline" | "deck">("pipeline");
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {topic.level} Path</span>
        </button>

        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab("pipeline")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              tab === "pipeline"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            {unitModules.length}-Step Practice Pipeline
          </button>
          {topic.vocab.length > 0 && (
            <button
              type="button"
              onClick={() => setTab("deck")}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                tab === "deck"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Wortschatz Reference ({topic.vocab.length} Words)
            </button>
          )}
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-indigo-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
            {topic.level} • {topic.kind === "concept" ? "CONCEPT" : topic.kind === "capstone" ? "CAPSTONE" : "TOPIC"} {topic.order}
          </span>
          <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            {topic.kind === "concept"
              ? "2 Core Modules: Vocab (Passive/Active) + 200 Translations"
              : `Pass Threshold: ≥ ${PASS_THRESHOLD}% on Reading/Listening/Writing/Speaking`}
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          {topic.titleDe}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {topic.titleEn} — {topic.description}
        </p>
        <p className="mt-2 text-xs font-semibold text-indigo-700 dark:text-indigo-400">
          Goethe Grammar & Communication Focus: {topic.goetheFocus}
        </p>
      </div>

      {blockerAlert && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="flex-1">{blockerAlert}</div>
          <button
            type="button"
            onClick={() => setBlockerAlert(null)}
            className="text-xs font-semibold underline"
          >
            Close
          </button>
        </div>
      )}

      {tab === "pipeline" ? (
        <div className="space-y-4">
          {unitModules.map((mod, idx) => {
            const Icon = MODULE_ICONS[mod];
            const modUnlocked = isModuleUnlocked(progressMap, topic.level, topic.id, mod);
            const modDone = isModuleCompleted(progressMap, topic.level, topic.id, mod);
            const stages = getStagesForModule(mod);

            return (
              <div
                key={mod}
                className={`rounded-2xl border p-5 transition ${
                  modDone
                    ? "border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/15"
                    : modUnlocked
                      ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                      : "border-slate-200/70 bg-slate-50/80 opacity-85 dark:border-slate-800/70 dark:bg-slate-950/60"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        modDone
                          ? "bg-emerald-600 text-white"
                          : modUnlocked
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-200 text-slate-500 dark:bg-slate-800"
                      }`}
                    >
                      {modDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : modUnlocked ? (
                        <Icon className="h-5 w-5" />
                      ) : (
                        <Lock className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <span>Step {idx + 1} of {unitModules.length}</span>
                        {(mod === "vocab" || mod === "translation") && modUnlocked && !modDone && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            OPEN BY DEFAULT
                          </span>
                        )}
                        {mod !== "vocab" && mod !== "translation" && !modUnlocked && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            Unlocks after Vocab + Translation
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        {MODULE_LABELS[mod].de}{" "}
                        <span className="font-normal text-slate-500">
                          ({MODULE_LABELS[mod].en})
                        </span>
                      </h2>
                    </div>
                  </div>

                  <div
                    className={`grid gap-2 sm:w-auto ${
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
                          className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition ${
                            passed
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                              : unlocked
                                ? "border-indigo-300 bg-indigo-50 text-indigo-950 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-100"
                                : "border-slate-200 bg-slate-100 text-slate-400 hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900"
                          }`}
                        >
                          <div className="flex items-center gap-1 text-xs font-bold">
                            {passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : unlocked ? (
                              <Play className="h-3 w-3 fill-current text-indigo-600 dark:text-indigo-400" />
                            ) : (
                              <Lock className="h-3 w-3" />
                            )}
                            <span>{STAGE_LABELS[stage].en}</span>
                          </div>
                          <span className="mt-0.5 font-mono text-[10px]">
                            {rec ? `Best ${rec.bestScore}%` : STAGE_LABELS[stage].de}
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
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Wortschatz-Tabelle (Study Reference)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Color-coded genders (<span className="font-semibold text-sky-600">der</span>,{" "}
                <span className="font-semibold text-rose-600">die</span>,{" "}
                <span className="font-semibold text-emerald-600">das</span>), plural forms, and learned status.
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topic.vocab.map((entry) => {
              const status = learnedMap.get(entry.id);
              const isLearned = Boolean(status?.passiveLearned || status?.activeLearned);
              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {entry.article && (
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${getArticleBadgeClass(
                            entry.article
                          )}`}
                        >
                          {entry.article}
                        </span>
                      )}
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        {entry.word}
                      </span>
                      {entry.plural && (
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          (Pl: {entry.plural})
                        </span>
                      )}
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {entry.partOfSpeech}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          isLearned
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        }`}
                      >
                        {isLearned ? "LEARNED" : "NOT LEARNED"}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-indigo-700 dark:text-indigo-400">
                      {entry.english}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {entry.exampleDe}
                      </span>{" "}
                      — {entry.exampleEn}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void speakGermanText(
                        entry.article
                          ? `${entry.article} ${entry.word}. ${entry.exampleDe}`
                          : `${entry.word}. ${entry.exampleDe}`
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 sm:self-center dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Listen</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
