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
  createUser,
  findUserByEmail,
  getUserSnapshot,
  importGuestTopicOneProgress,
  recordModuleSubmission,
  resolveWeakItem,
  updateDailyGoal,
} from "./db.ts";
import {
  CEFR_LEVELS,
  MODULE_ORDER,
  TIER_ORDER,
  type CefrLevel,
  type DifficultyTier,
  type MissedItemInput,
  type ModuleType,
  type ProgressRecord,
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
  return c.json({ status: "ok", d1: "connected" });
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
    return c.json({ error: "Sign in to save progress beyond A1 Topic 1." }, 401);
  }

  const body = await c.req.json<{
    level?: string;
    topicId?: string;
    moduleType?: string;
    tier?: string;
    score?: number;
    missedItems?: MissedItemInput[];
  }>();

  if (
    !body.level ||
    !CEFR_LEVELS.includes(body.level as CefrLevel) ||
    !body.topicId ||
    !body.moduleType ||
    !MODULE_ORDER.includes(body.moduleType as ModuleType) ||
    !body.tier ||
    !TIER_ORDER.includes(body.tier as DifficultyTier) ||
    typeof body.score !== "number"
  ) {
    return c.json({ error: "Invalid submission payload." }, 400);
  }

  const outcome = await recordModuleSubmission(c.env.DB, {
    userId,
    level: body.level as CefrLevel,
    topicId: body.topicId,
    moduleType: body.moduleType as ModuleType,
    tier: body.tier as DifficultyTier,
    score: body.score,
    missedItems: Array.isArray(body.missedItems) ? body.missedItems : [],
  });

  if (!outcome.ok) {
    return c.json({ error: outcome.error }, outcome.status as 400 | 403 | 404 | 500);
  }

  return c.json(outcome.data);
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

app.all("*", (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>;
