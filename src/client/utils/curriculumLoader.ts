import type { CefrLevel, TopicContent } from "../../shared/types.ts";

const levelCache = new Map<CefrLevel, TopicContent[]>();

export async function loadLevelTopics(level: CefrLevel): Promise<TopicContent[]> {
  const cached = levelCache.get(level);
  if (cached) return cached;

  let loaded: TopicContent[];
  switch (level) {
    case "A1":
      loaded = (await import("../../data/levels/a1.ts")).LEVEL_A1_TOPICS;
      break;
    case "A2":
      loaded = (await import("../../data/levels/a2.ts")).LEVEL_A2_TOPICS;
      break;
    case "B1":
      loaded = (await import("../../data/levels/b1.ts")).LEVEL_B1_TOPICS;
      break;
    case "B2":
      loaded = (await import("../../data/levels/b2.ts")).LEVEL_B2_TOPICS;
      break;
    case "C1":
      loaded = (await import("../../data/levels/c1.ts")).LEVEL_C1_TOPICS;
      break;
    case "C2":
      loaded = (await import("../../data/levels/c2.ts")).LEVEL_C2_TOPICS;
      break;
  }

  levelCache.set(level, loaded);
  return loaded;
}
