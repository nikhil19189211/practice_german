import { useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Volume2 } from "lucide-react";
import { normalizeGermanWhitespaceAndPunctuation } from "../../shared/grading.ts";
import type { WeakItemRecord } from "../../shared/types.ts";
import { speakGermanText } from "../utils/speech.ts";
import { GermanKeypad } from "./GermanKeypad.tsx";

interface MistakesVaultProps {
  weakItems: WeakItemRecord[];
  onResolve: (itemKey: string) => Promise<void>;
  onBack: () => void;
}

export function MistakesVault({ weakItems, onResolve, onBack }: MistakesVaultProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [activeKey, setActiveKey] = useState<string | null>(weakItems[0]?.itemKey ?? null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeItem = weakItems.find((w) => w.itemKey === activeKey) ?? weakItems[0];

  const handleCheck = async (item: WeakItemRecord) => {
    const typed = normalizeGermanWhitespaceAndPunctuation(answers[item.itemKey] ?? "");
    const expected = normalizeGermanWhitespaceAndPunctuation(item.expectedAnswer);
    if (typed === expected) {
      setFeedback((prev) => ({
        ...prev,
        [item.itemKey]: { ok: true, text: "Richtig! Marked resolved in your Mistakes Vault." },
      }));
      await onResolve(item.itemKey);
    } else {
      setFeedback((prev) => ({
        ...prev,
        [item.itemKey]: {
          ok: false,
          text: `Not quite. Expected: "${item.expectedAnswer}" (check exact spelling & umlauts).`,
        },
      }));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Learning Path</span>
        </button>
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          {weakItems.length} item{weakItems.length === 1 ? "" : "s"} to reinforce
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Fehler-Tresor (Mistakes Vault)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Drill vocabulary and translations you previously missed. Reviewing here reinforces your weak spots without bypassing forward progression locks.
        </p>

        {weakItems.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/50 p-10 text-center dark:border-emerald-900 dark:bg-emerald-950/20">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              Alles klar! No unresolved mistakes.
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Keep climbing the Goethe path—any missed vocabulary or translations will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {activeItem && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                <GermanKeypad
                  inputRef={inputRef}
                  value={answers[activeItem.itemKey] ?? ""}
                  onChange={(val) =>
                    setAnswers((prev) => ({ ...prev, [activeItem.itemKey]: val }))
                  }
                />
              </div>
            )}

            {weakItems.map((item) => {
              const fb = feedback[item.itemKey];
              const isSelected = activeItem?.itemKey === item.itemKey;
              return (
                <div
                  key={item.itemKey}
                  className={`rounded-2xl border p-4 transition ${
                    isSelected
                      ? "border-indigo-400 bg-white dark:border-indigo-600 dark:bg-slate-950"
                      : "border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/60"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {item.level} • {item.moduleType} • Missed {item.missCount}×
                    </span>
                    <button
                      type="button"
                      onClick={() => void speakGermanText(item.expectedAnswer)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Hear Expected</span>
                    </button>
                  </div>

                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.promptText}
                  </p>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      ref={isSelected ? inputRef : undefined}
                      type="text"
                      onFocus={() => setActiveKey(item.itemKey)}
                      value={answers[item.itemKey] ?? ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [item.itemKey]: e.target.value }))
                      }
                      placeholder="Type exact German answer..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCheck(item)}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                      Check & Resolve
                    </button>
                  </div>

                  {fb && (
                    <p
                      className={`mt-2 text-xs font-medium ${
                        fb.ok
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-700 dark:text-rose-400"
                      }`}
                    >
                      {fb.text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
