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
    <div className="mx-auto max-w-5xl space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:min-h-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Path</span>
        </button>
        <div className="rounded-md border border-border bg-muted px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground">
          {weakItems.length} item{weakItems.length === 1 ? "" : "s"}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-3.5 sm:p-4">
        <h1 className="font-heading text-base font-semibold text-foreground sm:text-lg">
          Mistakes Vault (Fehler-Tresor)
        </h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Drill missed vocabulary and translations without bypassing forward progression locks.
        </p>

        {weakItems.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-accent/40 bg-accent-soft/50 p-6 text-center">
            <CheckCircle2 className="h-7 w-7 text-accent-bar" aria-hidden="true" />
            <h2 className="mt-2 font-heading text-sm font-semibold text-foreground">
              Alles klar! No unresolved mistakes.
            </h2>
            <p className="mt-0.5 max-w-md text-xs text-muted-foreground">
              Missed vocabulary or translations appear here automatically.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3.5 lg:grid-cols-12">
            <aside className="min-w-0 space-y-1.5 lg:col-span-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Queue ({weakItems.length})
              </div>
              <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                {weakItems.map((item) => {
                  const isSelected = activeItem?.itemKey === item.itemKey;
                  return (
                    <button
                      key={item.itemKey}
                      type="button"
                      onClick={() => setActiveKey(item.itemKey)}
                      className={`min-h-10 max-w-[75vw] shrink-0 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-0 lg:w-full lg:max-w-none ${
                        isSelected
                          ? "border-accent-bar bg-accent-soft font-medium text-on-accent-soft"
                          : "border-border bg-muted/40 text-foreground hover:bg-muted"
                      }`}
                    >
                      <div className="font-mono text-[10px] opacity-80">
                        {item.level} • {item.moduleType} • {item.missCount}×
                      </div>
                      <div className="mt-0.5 line-clamp-1">{item.promptText}</div>
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className="min-w-0 space-y-2.5 lg:col-span-8">
              {activeItem && (
                <div className="rounded-md border border-border bg-muted/50 p-2.5">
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
                const inputId = `vault-input-${item.itemKey.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
                return (
                  <div
                    key={item.itemKey}
                    className={`rounded-lg border p-3 transition ${
                      isSelected
                        ? "block border-accent-bar bg-card"
                        : "hidden border-border bg-muted/30 lg:block"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                        {item.level} • {item.moduleType} • Missed {item.missCount}×
                      </span>
                      <button
                        type="button"
                        onClick={() => void speakGermanText(item.expectedAnswer)}
                        className="inline-flex min-h-10 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-7 sm:min-h-0 sm:px-2"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hear</span>
                      </button>
                    </div>

                    <label
                      htmlFor={inputId}
                      className="mt-2 block text-xs font-semibold text-foreground sm:text-sm"
                    >
                      {item.promptText}
                    </label>

                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        id={inputId}
                        ref={isSelected ? inputRef : undefined}
                        type="text"
                        onFocus={() => setActiveKey(item.itemKey)}
                        value={answers[item.itemKey] ?? ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [item.itemKey]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleCheck(item);
                          }
                        }}
                        placeholder="Type exact German answer..."
                        className="min-h-11 flex-1 rounded-md border border-border bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring sm:h-9 sm:min-h-0 sm:text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCheck(item)}
                        className="min-h-11 rounded-md bg-primary px-3.5 text-xs font-medium text-on-primary transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-h-0"
                      >
                        Check & Resolve
                      </button>
                    </div>

                    {fb && (
                      <p
                        aria-live="polite"
                        className={`mt-1.5 text-xs font-medium ${
                          fb.ok ? "text-on-accent-soft" : "text-on-destructive-soft"
                        }`}
                      >
                        {fb.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
