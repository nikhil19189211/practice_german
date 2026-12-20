import type { CefrLevel, TopicContent } from "../../shared/types.ts";

const unitCache = new Map<string, TopicContent>();

export async function loadUnitContent(
  level: CefrLevel,
  unitId: string
): Promise<TopicContent> {
  const cached = unitCache.get(unitId);
  if (cached) return cached;

  const url = `/curriculum/${level.toLowerCase()}/${unitId}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load unit ${unitId} (${res.status})`);
  }
  const data = (await res.json()) as TopicContent;
  unitCache.set(unitId, data);
  return data;
}
