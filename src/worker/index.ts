import { Hono } from "hono";
import {
  buildSessionCookieHeader,
  hashPassword,
  parseCookieValue,
  SESSION_COOKIE_NAME,
  signSessionJwt,
  verifyPassword,
  verifySessionJwt,
} from "./auth.ts";
import {
  cancelFriendRequest,
  createUser,
  findUserByEmail,
  getFriendRequests,
  getLeaderboard,
  getUserSnapshot,
  importGuestTopicOneProgress,
  recordModuleSubmission,
  recordVocabWordMastery,
  removeFriend,
  resolveWeakItem,
  respondToFriendRequest,
  saveUnitQueueState,
  searchUsersByUsername,
  sendFriendRequestByUsername,
  updateDailyGoal,
} from "./db.ts";
import { getStagesForModule } from "../shared/progression.ts";
import {
  CEFR_LEVELS,
  MODULE_ORDER,
  type CefrLevel,
  type LeaderboardPeriod,
  type LeaderboardScope,
  type MissedItemInput,
  type ModuleStage,
  type ModuleType,
  type ProgressRecord,
  type VocabMode,
} from "../shared/types.ts";

const app = new Hono<{ Bindings: Env }>();

function getJwtSecret(env: Env): string | null {
  return env.JWT_SECRET && env.JWT_SECRET.trim().length > 0 ? env.JWT_SECRET : null;
}

async function getAuthenticatedUserId(request: Request, env: Env): Promise<string | null> {
  const secret = getJwtSecret(env);
  if (!secret) return null;
  const token = parseCookieValue(request.headers.get("Cookie") ?? undefined, SESSION_COOKIE_NAME);
  if (!token) return null;
  const claims = await verifySessionJwt(token, secret);
  return claims?.sub ?? null;
}

app.use("/api/*", async (c, next) => {
  const start = Date.now();
  await next();
  console.log(
    JSON.stringify({
      message: "api request",
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start,
    })
  );
});

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: "unhandled worker error",
      path: c.req.path,
      error: err instanceof Error ? err.message : String(err),
    })
  );
  return c.json({ error: "Internal server error" }, 500);
});

app.get("/api/health", async (c) => {
  await c.env.DB.prepare("SELECT 1 AS ok").first();
  const usersRow = await c.env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='users'"
  ).first<{ name: string }>();
  return c.json({
    status: "ok",
    d1: "connected",
    usersTable: Boolean(usersRow),
    jwtConfigured: Boolean(getJwtSecret(c.env)),
  });
});

app.get("/api/me", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) {
    return c.json({ authenticated: false, snapshot: null });
  }
  const snapshot = await getUserSnapshot(c.env.DB, userId);
  if (!snapshot) {
    return c.json({ authenticated: false, snapshot: null });
  }
  return c.json({ authenticated: true, snapshot });
});

app.post("/api/auth/register", async (c) => {
  const secret = getJwtSecret(c.env);
  if (!secret) {
    return c.json({ error: "Server configuration missing JWT_SECRET." }, 500);
  }

  const body = await c.req.json<{
    email?: string;
    password?: string;
    displayName?: string;
    guestProgress?: ProgressRecord[];
  }>();

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const displayName = (body.displayName ?? "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: "Please enter a valid email address." }, 400);
  }
  if (password.length < 8) {
    return c.json({ error: "Password must be at least 8 characters." }, 400);
  }
  if (displayName.length < 2 || displayName.length > 40) {
    return c.json({ error: "Display name must be between 2 and 40 characters." }, 400);
  }

  const existing = await findUserByEmail(c.env.DB, email);
  if (existing) {
    return c.json({ error: "An account with this email already exists." }, 409);
  }

  const userId = crypto.randomUUID();
  const { hashHex, saltHex } = await hashPassword(password);
  await createUser(c.env.DB, {
    id: userId,
    email,
    displayName,
    passwordHash: hashHex,
    salt: saltHex,
  });

  if (Array.isArray(body.guestProgress) && body.guestProgress.length > 0) {
    await importGuestTopicOneProgress(c.env.DB, userId, body.guestProgress);
  }

  const snapshot = await getUserSnapshot(c.env.DB, userId);
  const jwt = await signSessionJwt({ sub: userId, email }, secret);
  c.header("Set-Cookie", buildSessionCookieHeader(jwt, c.req.url));
  return c.json({ authenticated: true, snapshot }, 201);
});

app.post("/api/auth/login", async (c) => {
  const secret = getJwtSecret(c.env);
  if (!secret) {
    return c.json({ error: "Server configuration missing JWT_SECRET." }, 500);
  }

  const body = await c.req.json<{ email?: string; password?: string }>();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  const user = await findUserByEmail(c.env.DB, email);
  if (!user) {
    return c.json({ error: "Invalid email or password." }, 401);
  }

  const valid = await verifyPassword(password, user.password_hash, user.salt);
  if (!valid) {
    return c.json({ error: "Invalid email or password." }, 401);
  }

  const snapshot = await getUserSnapshot(c.env.DB, user.id);
  const jwt = await signSessionJwt({ sub: user.id, email: user.email }, secret);
  c.header("Set-Cookie", buildSessionCookieHeader(jwt, c.req.url));
  return c.json({ authenticated: true, snapshot });
});

app.post("/api/auth/logout", (c) => {
  c.header("Set-Cookie", buildSessionCookieHeader("", c.req.url, 0));
  return c.json({ ok: true });
});

app.post("/api/progress/submit", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) {
    return c.json({ error: "Sign in to save progress beyond A1 Concept 1." }, 401);
  }

  const body = await c.req.json<{
    level?: string;
    topicId?: string;
    moduleType?: string;
    tier?: string;
    score?: number;
    missedItems?: MissedItemInput[];
    masteredVocabIds?: string[];
  }>();

  if (
    !body.level ||
    !CEFR_LEVELS.includes(body.level as CefrLevel) ||
    !body.topicId ||
    !body.moduleType ||
    !MODULE_ORDER.includes(body.moduleType as ModuleType) ||
    !body.tier ||
    !getStagesForModule(body.moduleType as ModuleType).includes(body.tier as ModuleStage) ||
    typeof body.score !== "number"
  ) {
    return c.json({ error: "Invalid submission payload." }, 400);
  }

  const outcome = await recordModuleSubmission(c.env.DB, {
    userId,
    level: body.level as CefrLevel,
    topicId: body.topicId,
    moduleType: body.moduleType as ModuleType,
    tier: body.tier as ModuleStage,
    score: body.score,
    missedItems: Array.isArray(body.missedItems) ? body.missedItems : [],
    masteredVocabIds: Array.isArray(body.masteredVocabIds) ? body.masteredVocabIds : undefined,
  });

  if (!outcome.ok) {
    return c.json({ error: outcome.error }, outcome.status as 400 | 403 | 404 | 500);
  }

  return c.json(outcome.data);
});

app.post("/api/vocab/master", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const body = await c.req.json<{
    vocabIds?: string[];
    unitId?: string;
    level?: string;
    mode?: string;
  }>();

  if (
    !Array.isArray(body.vocabIds) ||
    !body.unitId ||
    !body.level ||
    !CEFR_LEVELS.includes(body.level as CefrLevel) ||
    (body.mode !== "passive" && body.mode !== "active")
  ) {
    return c.json({ error: "Invalid vocab mastery payload." }, 400);
  }

  await recordVocabWordMastery(c.env.DB, {
    userId,
    vocabIds: body.vocabIds,
    unitId: body.unitId,
    level: body.level as CefrLevel,
    mode: body.mode as VocabMode,
  });

  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ snapshot });
});

app.post("/api/queue/save", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const body = await c.req.json<{
    unitId?: string;
    moduleType?: string;
    stage?: string;
    masteredIds?: string[];
    totalCount?: number;
    firstTryCorrectCount?: number;
    attemptsCount?: number;
  }>();

  if (
    !body.unitId ||
    !body.moduleType ||
    !MODULE_ORDER.includes(body.moduleType as ModuleType) ||
    !body.stage ||
    !getStagesForModule(body.moduleType as ModuleType).includes(body.stage as ModuleStage) ||
    !Array.isArray(body.masteredIds)
  ) {
    return c.json({ error: "Invalid queue state payload." }, 400);
  }

  await saveUnitQueueState(c.env.DB, {
    userId,
    unitId: body.unitId,
    moduleType: body.moduleType as ModuleType,
    stage: body.stage as ModuleStage,
    masteredIds: body.masteredIds,
    totalCount: body.totalCount ?? body.masteredIds.length,
    firstTryCorrectCount: body.firstTryCorrectCount ?? 0,
    attemptsCount: body.attemptsCount ?? 0,
  });

  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ snapshot });
});

app.post("/api/weak-items/resolve", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const body = await c.req.json<{ itemKey?: string }>();
  if (!body.itemKey) return c.json({ error: "Missing itemKey." }, 400);

  await resolveWeakItem(c.env.DB, userId, body.itemKey);
  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ snapshot });
});

app.post("/api/profile/goal", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const body = await c.req.json<{ dailyGoalXp?: number }>();
  if (typeof body.dailyGoalXp !== "number") {
    return c.json({ error: "Invalid dailyGoalXp." }, 400);
  }

  await updateDailyGoal(c.env.DB, userId, body.dailyGoalXp);
  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ snapshot });
});

app.get("/api/export", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ exportedAt: new Date().toISOString(), snapshot });
});

app.get("/api/leaderboard", async (c) => {
  const rawScope = c.req.query("scope") ?? "global";
  const rawPeriod = c.req.query("period") ?? "weekly";

  const scope: LeaderboardScope =
    rawScope === "friends" ? "friends" : "global";
  const period: LeaderboardPeriod =
    rawPeriod === "daily" || rawPeriod === "monthly" ? rawPeriod : "weekly";

  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (scope === "friends" && !userId) {
    return c.json({ error: "Sign in to view your Friends leaderboard." }, 401);
  }

  const data = await getLeaderboard(c.env.DB, {
    scope,
    period,
    viewerUserId: userId,
    limit: 50,
  });
  return c.json(data);
});

app.get("/api/friends/search", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to search users." }, 401);

  const q = c.req.query("q") ?? "";
  const results = await searchUsersByUsername(c.env.DB, userId, q);
  return c.json({ results });
});

app.get("/api/friends/requests", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to view friend requests." }, 401);

  const data = await getFriendRequests(c.env.DB, userId);
  return c.json(data);
});

const handleFriendRequest = async (c: {
  req: { raw: Request; json: <T>() => Promise<T> };
  env: Env;
  json: (data: unknown, status?: 200 | 400 | 401 | 404 | 409) => Response;
}) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to send friend requests." }, 401);

  const body = await c.req.json<{ username?: string }>();
  const res = await sendFriendRequestByUsername(c.env.DB, userId, body.username ?? "");
  if (!res.ok) {
    return c.json({ error: res.error }, res.status as 400 | 404 | 409);
  }
  return c.json(res);
};

app.post("/api/friends/request", handleFriendRequest);
app.post("/api/friends/add", handleFriendRequest);

app.post("/api/friends/respond", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to respond to friend requests." }, 401);

  const body = await c.req.json<{ requesterUserId?: string; action?: string }>();
  if (
    !body.requesterUserId ||
    (body.action !== "accept" && body.action !== "decline")
  ) {
    return c.json({ error: "Invalid friend request response payload." }, 400);
  }

  const res = await respondToFriendRequest(
    c.env.DB,
    userId,
    body.requesterUserId,
    body.action
  );
  if (!res.ok) {
    return c.json({ error: res.error ?? "Request not found." }, 404);
  }
  return c.json({ ok: true });
});

app.post("/api/friends/cancel", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to cancel friend requests." }, 401);

  const body = await c.req.json<{ targetUserId?: string }>();
  if (!body.targetUserId) {
    return c.json({ error: "Missing targetUserId." }, 400);
  }

  await cancelFriendRequest(c.env.DB, userId, body.targetUserId);
  return c.json({ ok: true });
});

app.post("/api/friends/remove", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to manage friends." }, 401);

  const body = await c.req.json<{ friendUserId?: string }>();
  if (!body.friendUserId) {
    return c.json({ error: "Missing friendUserId." }, 400);
  }

  await removeFriend(c.env.DB, userId, body.friendUserId);
  return c.json({ ok: true });
});

app.all("/api/*", (c) => {
  return c.json(
    { error: `API endpoint not found: ${c.req.method} ${c.req.path}` },
    404
  );
});

app.all("*", (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>;
