import type { CefrLevel, TopicContent } from "../../shared/types.ts";

const unitCache = new Map<string, TopicContent>();

export function clearUnitCache(): void {
  unitCache.clear();
}

export async function loadUnitContent(
  level: CefrLevel,
  unitId: string
): Promise<TopicContent> {
  const cached = unitCache.get(unitId);
  if (cached) return cached;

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
}
