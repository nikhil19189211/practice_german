import type { CefrLevel, TopicContent } from "../../shared/types.ts";

const unitCache = new Map<string, TopicContent>();
const inFlight = new Map<string, Promise<TopicContent>>();

export function clearUnitCache(): void {
  unitCache.clear();
  inFlight.clear();
}

export async function loadUnitContent(
  level: CefrLevel,
  unitId: string
): Promise<TopicContent> {
  const cached = unitCache.get(unitId);
  if (cached) return cached;

  const existingPromise = inFlight.get(unitId);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    const url = `/api/curriculum/${encodeURIComponent(level)}/${encodeURIComponent(unitId)}`;
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) {
      let msg = `Failed to load unit ${unitId} (${res.status})`;
      try {
        const errBody = (await res.json()) as { error?: string };
        if (errBody?.error) msg = errBody.error;
      } catch {
        // Ignore parse failure
      }
      throw new Error(msg);
    }
    const data = (await res.json()) as TopicContent;
    unitCache.set(unitId, data);
    return data;
  })().finally(() => {
    inFlight.delete(unitId);
  });

  inFlight.set(unitId, promise);
  return promise;
}

export function prefetchUnitContent(level: CefrLevel, unitId: string): void {
  if (unitCache.has(unitId) || inFlight.has(unitId)) return;
  void loadUnitContent(level, unitId).catch(() => {
    // Non-critical prefetch
  });
}
