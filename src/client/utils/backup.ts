import type { UserProgressSnapshot } from "../../shared/types.ts";

/** Downloads a JSON snapshot of the learner's local or synced progress. */
export function exportBackupSnapshot(snapshot: UserProgressSnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sprachwerk-progress-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
