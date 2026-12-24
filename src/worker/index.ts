import { Hono } from "hono";
import {
  buildSessionCookieHeader,
  burnDummyPasswordVerify,
  generateResetCode,
  hashPassword,
  hashResetCode,
  parseCookieValue,
  SESSION_COOKIE_NAME,
  signSessionJwt,
  verifyPassword,
  verifyResetCodeHash,
  verifySessionJwt,
} from "./auth.ts";
import {
  cancelFriendRequest,
  checkRateLimit,
  consumePasswordResetAndUpdatePassword,
  createPasswordReset,
  createUser,
  findUserByEmail,
  findUserById,
  getActivePasswordReset,
  getFriendRequests,
  getLeaderboard,
  getRegistrationEnabled,
  getUserSnapshot,
  getUserTokenVersion,
  importGuestTopicOneProgress,
  incrementUserTokenVersion,
  recordModuleSubmission,
  recordPasswordResetFailure,
  recordVocabWordMastery,
  removeFriend,
  resolveWeakItem,
  respondToFriendRequest,
  saveUnitQueueState,
  searchUsersByUsername,
  sendFriendRequestByUsername,
  setRegistrationEnabled,
  updateDailyGoal,
  updateUserPassword,
} from "./db.ts";
import { isBrevoConfigured, sendPasswordResetEmailViaBrevo } from "./email.ts";
import { getTopicById } from "../shared/curriculumManifest.ts";
import {
  evaluateTranslation,
  evaluateVocabAnswer,
  gradeModuleSubmission,
  sanitizeTopicForClient,
} from "../shared/grading.ts";
import {
  buildProgressMap,
  getStagesForModule,
  getUnlockBlockerMessage,
  isGuestAllowedTopic,
} from "../shared/progression.ts";
import {
  CEFR_LEVELS,
  MODULE_ORDER,
  type CefrLevel,
  type LeaderboardPeriod,
  type LeaderboardScope,
  type ModuleStage,
  type ModuleSubmissionInput,
  type ModuleType,
  type ProgressRecord,
  type TopicContent,
  type VocabAnswerVariant,
  type VocabMode,
} from "../shared/types.ts";

type WorkerEnv = Env & {
  BREVO_API_KEY?: string;
  BREVO_SENDER_EMAIL?: string;
  BREVO_SENDER_NAME?: string;
  ADMIN_EMAIL?: string;
};

function isAdminEmail(email: string | null | undefined, env: WorkerEnv): boolean {
  const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || !email) return false;
  return email.trim().toLowerCase() === adminEmail;
}

const app = new Hono<{ Bindings: WorkerEnv }>();

const unitCache = new Map<string, TopicContent>();

async function fetchUnitContent(
  env: Env,
  requestUrl: string,
  level: CefrLevel,
  unitId: string
): Promise<TopicContent | null> {
  const cached = unitCache.get(unitId);
  if (cached) return cached;
  if (!env.ASSETS) return null;

  try {
    const assetUrl = new URL(`/curriculum/${level.toLowerCase()}/${unitId}.json`, requestUrl);
    const res = await env.ASSETS.fetch(new Request(assetUrl.toString()));
    if (!res.ok) return null;
    const data = (await res.json()) as TopicContent;
    unitCache.set(unitId, data);
    return data;
  } catch {
    return null;
  }
}

function getClientIp(request: Request): string {
  return request.headers.get("CF-Connecting-IP")?.trim() || "unknown";
}

async function parseJsonBody<T>(request: Request): Promise<{ ok: true; data: T } | { ok: false }> {
  try {
    const data = (await request.json()) as T;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { ok: false };
    }
    return { ok: true, data };
  } catch {
    return { ok: false };
  }
}

function getJwtSecret(env: Env): string | null {
  return env.JWT_SECRET && env.JWT_SECRET.trim().length > 0 ? env.JWT_SECRET : null;
}

async function getAuthenticatedUserId(request: Request, env: Env): Promise<string | null> {
  const secret = getJwtSecret(env);
  if (!secret) return null;
  const token = parseCookieValue(request.headers.get("Cookie") ?? undefined, SESSION_COOKIE_NAME);
  if (!token) return null;
  const claims = await verifySessionJwt(token, secret);
  if (!claims) return null;
  const dbTv = await getUserTokenVersion(env.DB, claims.sub);
  if (dbTv === null || (claims.tv ?? 0) !== dbTv) {
    return null;
  }
  return claims.sub;
}

app.use("*", async (c, next) => {
  await next();
  const headers = new Headers(c.res.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), geolocation=(), microphone=(self)");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  if (new URL(c.req.url).protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  c.res = new Response(c.res.body, {
    status: c.res.status,
    statusText: c.res.statusText,
    headers,
  });
});

app.use("/api/*", async (c, next) => {
  const method = c.req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const origin = c.req.header("Origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== new URL(c.req.url).origin) {
          return c.json({ error: "Cross-origin request rejected." }, 403);
        }
      } catch {
        return c.json({ error: "Invalid Origin header." }, 403);
      }
    }
    const contentType = (c.req.header("Content-Type") ?? "").toLowerCase();
    if (!contentType.includes("application/json")) {
      return c.json({ error: "Content-Type must be application/json." }, 415);
    }
  }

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
  try {
    await c.env.DB.prepare("SELECT 1 AS ok").first();
    return c.json({ status: "ok" });
  } catch {
    return c.json({ status: "error" }, 503);
  }
});

app.get("/api/me", async (c) => {
  const [userId, registrationEnabled] = await Promise.all([
    getAuthenticatedUserId(c.req.raw, c.env),
    getRegistrationEnabled(c.env.DB),
  ]);
  if (!userId) {
    return c.json({ authenticated: false, snapshot: null, registrationEnabled, isAdmin: false });
  }
  const snapshot = await getUserSnapshot(c.env.DB, userId);
  if (!snapshot) {
    return c.json({ authenticated: false, snapshot: null, registrationEnabled, isAdmin: false });
  }
  return c.json({
    authenticated: true,
    snapshot,
    registrationEnabled,
    isAdmin: isAdminEmail(snapshot.user.email, c.env),
  });
});

app.post("/api/auth/register", async (c) => {
  const secret = getJwtSecret(c.env);
  if (!secret) {
    return c.json({ error: "Server configuration missing JWT_SECRET." }, 500);
  }

  const rl = await checkRateLimit(c.env.DB, `register:ip:${getClientIp(c.req.raw)}`, 6, 3600);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSeconds));
    return c.json({ error: "Too many registration attempts. Please try again later." }, 429);
  }

  const registrationEnabled = await getRegistrationEnabled(c.env.DB);
  if (!registrationEnabled) {
    return c.json(
      { error: "New account registrations are currently paused by the administrator." },
      403
    );
  }

  const parsed = await parseJsonBody<{
    email?: string;
    password?: string;
    displayName?: string;
    guestProgress?: ProgressRecord[];
  }>(c.req.raw);
  if (!parsed.ok) {
    return c.json({ error: "Invalid JSON payload." }, 400);
  }
  const body = parsed.data;

  const email = (typeof body.email === "string" ? body.email : "").trim().toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const displayName = (typeof body.displayName === "string" ? body.displayName : "").trim();

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: "Please enter a valid email address." }, 400);
  }
  if (password.length < 8 || password.length > 128) {
    return c.json({ error: "Password must be between 8 and 128 characters." }, 400);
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
  const jwt = await signSessionJwt({ sub: userId, email, tv: 0 }, secret);
  c.header("Set-Cookie", buildSessionCookieHeader(jwt, c.req.url));
  return c.json(
    {
      authenticated: true,
      snapshot,
      registrationEnabled: true,
      isAdmin: isAdminEmail(email, c.env),
    },
    201
  );
});

app.post("/api/auth/login", async (c) => {
  const secret = getJwtSecret(c.env);
  if (!secret) {
    return c.json({ error: "Server configuration missing JWT_SECRET." }, 500);
  }

  const ip = getClientIp(c.req.raw);
  const ipRl = await checkRateLimit(c.env.DB, `login:ip:${ip}`, 12, 900);
  if (!ipRl.allowed) {
    c.header("Retry-After", String(ipRl.retryAfterSeconds));
    return c.json({ error: "Too many login attempts. Please try again later." }, 429);
  }

  const parsed = await parseJsonBody<{ email?: string; password?: string }>(c.req.raw);
  if (!parsed.ok) {
    return c.json({ error: "Invalid JSON payload." }, 400);
  }
  const body = parsed.data;
  const email = (typeof body.email === "string" ? body.email : "").trim().toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || email.length > 254 || password.length === 0 || password.length > 128) {
    return c.json({ error: "Invalid email or password." }, 401);
  }

  const emailRl = await checkRateLimit(c.env.DB, `login:email:${email}`, 10, 900);
  if (!emailRl.allowed) {
    c.header("Retry-After", String(emailRl.retryAfterSeconds));
    return c.json({ error: "Too many login attempts for this account. Try again later." }, 429);
  }

  const user = await findUserByEmail(c.env.DB, email);
  if (!user) {
    await burnDummyPasswordVerify(password);
    return c.json({ error: "Invalid email or password." }, 401);
  }

  const valid = await verifyPassword(password, user.password_hash, user.salt);
  if (!valid) {
    return c.json({ error: "Invalid email or password." }, 401);
  }

  const [snapshot, registrationEnabled] = await Promise.all([
    getUserSnapshot(c.env.DB, user.id),
    getRegistrationEnabled(c.env.DB),
  ]);
  const jwt = await signSessionJwt({ sub: user.id, email: user.email, tv: user.token_version ?? 0 }, secret);
  c.header("Set-Cookie", buildSessionCookieHeader(jwt, c.req.url));
  return c.json({
    authenticated: true,
    snapshot,
    registrationEnabled,
    isAdmin: isAdminEmail(user.email, c.env),
  });
});

app.post("/api/auth/logout", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (userId) {
    await incrementUserTokenVersion(c.env.DB, userId);
  }
  c.header("Set-Cookie", buildSessionCookieHeader("", c.req.url, 0));
  return c.json({ ok: true });
});

app.post("/api/auth/change-password", async (c) => {
  const secret = getJwtSecret(c.env);
  if (!secret) {
    return c.json({ error: "Server configuration missing JWT_SECRET." }, 500);
  }

  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) {
    return c.json({ error: "Sign in to change your password." }, 401);
  }

  const rl = await checkRateLimit(c.env.DB, `changepw:user:${userId}`, 8, 900);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSeconds));
    return c.json({ error: "Too many password change attempts. Try again later." }, 429);
  }

  const parsed = await parseJsonBody<{ currentPassword?: string; newPassword?: string }>(c.req.raw);
  if (!parsed.ok) {
    return c.json({ error: "Invalid JSON payload." }, 400);
  }
  const currentPassword = typeof parsed.data.currentPassword === "string" ? parsed.data.currentPassword : "";
  const newPassword = typeof parsed.data.newPassword === "string" ? parsed.data.newPassword : "";

  if (currentPassword.length === 0 || currentPassword.length > 128) {
    return c.json({ error: "Enter your current password." }, 400);
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return c.json({ error: "New password must be between 8 and 128 characters." }, 400);
  }
  if (newPassword === currentPassword) {
    return c.json({ error: "New password must be different from current password." }, 400);
  }

  const user = await findUserById(c.env.DB, userId);
  if (!user) {
    return c.json({ error: "Account not found." }, 404);
  }

  const valid = await verifyPassword(currentPassword, user.password_hash, user.salt);
  if (!valid) {
    return c.json({ error: "Current password is incorrect." }, 401);
  }

  const { hashHex, saltHex } = await hashPassword(newPassword);
  const nextTv = await updateUserPassword(c.env.DB, user.id, hashHex, saltHex);
  const jwt = await signSessionJwt({ sub: user.id, email: user.email, tv: nextTv }, secret);
  c.header("Set-Cookie", buildSessionCookieHeader(jwt, c.req.url));
  return c.json({ ok: true });
});

const RESET_CODE_TTL_MINUTES = 15;

app.post("/api/auth/forgot-password", async (c) => {
  const secret = getJwtSecret(c.env);
  if (!secret) {
    return c.json({ error: "Server configuration missing JWT_SECRET." }, 500);
  }

  const brevoCfg = {
    apiKey: c.env.BREVO_API_KEY,
    senderEmail: c.env.BREVO_SENDER_EMAIL,
    senderName: c.env.BREVO_SENDER_NAME,
  };
  if (!isBrevoConfigured(brevoCfg)) {
    return c.json({ error: "Password reset email is not configured on the server." }, 503);
  }

  const ipRl = await checkRateLimit(c.env.DB, `forgot:ip:${getClientIp(c.req.raw)}`, 6, 900);
  if (!ipRl.allowed) {
    c.header("Retry-After", String(ipRl.retryAfterSeconds));
    return c.json({ error: "Too many reset requests. Please try again later." }, 429);
  }

  const parsed = await parseJsonBody<{ email?: string }>(c.req.raw);
  if (!parsed.ok) {
    return c.json({ error: "Invalid JSON payload." }, 400);
  }
  const email = (typeof parsed.data.email === "string" ? parsed.data.email : "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: "Please enter a valid email address." }, 400);
  }

  const emailRl = await checkRateLimit(c.env.DB, `forgot:email:${email}`, 3, 900);
  if (!emailRl.allowed) {
    c.header("Retry-After", String(emailRl.retryAfterSeconds));
    return c.json({ error: "Too many reset requests for this email. Try again in 15 minutes." }, 429);
  }

  const genericMsg = "If an account exists for that email, a 6-digit reset code has been sent.";
  const user = await findUserByEmail(c.env.DB, email);
  if (!user) {
    await hashResetCode("00000000-0000-0000-0000-000000000000", "000000", secret);
    return c.json({ ok: true, message: genericMsg });
  }

  const resetCode = generateResetCode();
  const codeHash = await hashResetCode(user.id, resetCode, secret);
  const expiresAt = Math.floor(Date.now() / 1000) + RESET_CODE_TTL_MINUTES * 60;

  await createPasswordReset(c.env.DB, {
    id: crypto.randomUUID(),
    userId: user.id,
    codeHash,
    expiresAt,
  });

  const sent = await sendPasswordResetEmailViaBrevo(brevoCfg, {
    toEmail: user.email,
    displayName: user.display_name,
    resetCode,
    ttlMinutes: RESET_CODE_TTL_MINUTES,
  });
  if (!sent.ok) {
    return c.json({ error: sent.error }, sent.status);
  }

  return c.json({ ok: true, message: genericMsg });
});

app.post("/api/auth/reset-password", async (c) => {
  const secret = getJwtSecret(c.env);
  if (!secret) {
    return c.json({ error: "Server configuration missing JWT_SECRET." }, 500);
  }

  const ipRl = await checkRateLimit(c.env.DB, `reset:ip:${getClientIp(c.req.raw)}`, 12, 900);
  if (!ipRl.allowed) {
    c.header("Retry-After", String(ipRl.retryAfterSeconds));
    return c.json({ error: "Too many attempts. Please try again later." }, 429);
  }

  const parsed = await parseJsonBody<{
    email?: string;
    code?: string;
    newPassword?: string;
  }>(c.req.raw);
  if (!parsed.ok) {
    return c.json({ error: "Invalid JSON payload." }, 400);
  }

  const email = (typeof parsed.data.email === "string" ? parsed.data.email : "").trim().toLowerCase();
  const code = (typeof parsed.data.code === "string" ? parsed.data.code : "").trim();
  const newPassword = typeof parsed.data.newPassword === "string" ? parsed.data.newPassword : "";

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: "Please enter a valid email address." }, 400);
  }
  if (!/^\d{6}$/.test(code)) {
    return c.json({ error: "Enter the 6-digit reset code from your email." }, 400);
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return c.json({ error: "New password must be between 8 and 128 characters." }, 400);
  }

  const emailRl = await checkRateLimit(c.env.DB, `reset:email:${email}`, 8, 900);
  if (!emailRl.allowed) {
    c.header("Retry-After", String(emailRl.retryAfterSeconds));
    return c.json({ error: "Too many reset attempts. Request a new code later." }, 429);
  }

  const user = await findUserByEmail(c.env.DB, email);
  if (!user) {
    await burnDummyPasswordVerify(newPassword);
    return c.json({ error: "Invalid or expired reset code." }, 400);
  }

  const activeReset = await getActivePasswordReset(c.env.DB, user.id);
  if (!activeReset || activeReset.attempts >= 5) {
    return c.json({ error: "Invalid or expired reset code. Request a new code." }, 400);
  }

  const codeValid = await verifyResetCodeHash(user.id, code, activeReset.code_hash, secret);
  if (!codeValid) {
    await recordPasswordResetFailure(c.env.DB, activeReset.id, 5);
    return c.json({ error: "Invalid or expired reset code." }, 400);
  }

  const { hashHex, saltHex } = await hashPassword(newPassword);
  await consumePasswordResetAndUpdatePassword(c.env.DB, {
    resetId: activeReset.id,
    userId: user.id,
    passwordHash: hashHex,
    salt: saltHex,
  });

  return c.json({ ok: true });
});

app.all("/curriculum/*", (c) => {
  return c.json({ error: "Direct curriculum access is disabled." }, 403);
});

app.get("/api/curriculum/:level/:unitId", async (c) => {
  const level = c.req.param("level").toUpperCase() as CefrLevel;
  const unitId = c.req.param("unitId");
  const topicMeta = getTopicById(unitId);

  if (!CEFR_LEVELS.includes(level) || !topicMeta || topicMeta.level !== level) {
    return c.json({ error: "Curriculum unit not found." }, 404);
  }

  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) {
    if (!isGuestAllowedTopic(level, unitId)) {
      return c.json({ error: "Sign in to access this unit." }, 403);
    }
  } else {
    const snapshot = await getUserSnapshot(c.env.DB, userId);
    if (!snapshot) {
      return c.json({ error: "Account not found." }, 401);
    }
    const blocker = getUnlockBlockerMessage(buildProgressMap(snapshot.progress), level, unitId);
    if (blocker) {
      return c.json({ error: blocker }, 403);
    }
  }

  const content = await fetchUnitContent(c.env, c.req.url, level, unitId);
  if (!content) {
    return c.json({ error: "Failed to load curriculum unit." }, 404);
  }

  return c.json(sanitizeTopicForClient(content));
});

app.post("/api/progress/submit", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) {
    return c.json({ error: "Sign in to save progress beyond A1 Concept 1." }, 401);
  }

  const parsed = await parseJsonBody<{
    level?: string;
    topicId?: string;
    moduleType?: string;
    tier?: string;
    submission?: ModuleSubmissionInput;
  }>(c.req.raw);
  if (!parsed.ok) {
    return c.json({ error: "Invalid JSON payload." }, 400);
  }
  const body = parsed.data;

  const topicMeta = typeof body.topicId === "string" ? getTopicById(body.topicId) : undefined;
  if (
    !body.level ||
    !CEFR_LEVELS.includes(body.level as CefrLevel) ||
    !topicMeta ||
    topicMeta.level !== body.level ||
    !body.moduleType ||
    !MODULE_ORDER.includes(body.moduleType as ModuleType) ||
    !topicMeta.modules.includes(body.moduleType as ModuleType) ||
    !body.tier ||
    !getStagesForModule(body.moduleType as ModuleType).includes(body.tier as ModuleStage) ||
    !body.submission ||
    typeof body.submission !== "object"
  ) {
    return c.json({ error: "Invalid submission payload." }, 400);
  }

  const content = await fetchUnitContent(c.env, c.req.url, body.level as CefrLevel, topicMeta.id);
  if (!content) {
    return c.json({ error: "Curriculum content unavailable on server." }, 500);
  }

  const existingSnapshot = await getUserSnapshot(c.env.DB, userId);
  if (!existingSnapshot) {
    return c.json({ error: "User account not found." }, 404);
  }

  const existingQueue = existingSnapshot.queueStates.find(
    (q) =>
      q.unitId === topicMeta.id &&
      q.moduleType === body.moduleType &&
      q.stage === body.tier
  );
  const learnedVocabIds = new Set(
    existingSnapshot.learnedVocab
      .filter((v) => v.passiveLearned || v.activeLearned)
      .map((v) => v.vocabId)
  );

  const graded = gradeModuleSubmission({
    topic: content,
    moduleType: body.moduleType as ModuleType,
    tier: body.tier as ModuleStage,
    submission: body.submission,
    existingQueueMasteredIds: existingQueue?.masteredIds,
    existingQueueFirstTryCount: existingQueue?.firstTryCorrectCount,
    learnedVocabIds,
  });

  if (!graded.ok) {
    return c.json({ error: graded.error }, 400);
  }

  const outcome = await recordModuleSubmission(c.env.DB, {
    userId,
    level: body.level as CefrLevel,
    topicId: topicMeta.id,
    moduleType: body.moduleType as ModuleType,
    tier: body.tier as ModuleStage,
    score: graded.score,
    missedItems: graded.missedItems,
    masteredVocabIds: graded.masteredVocabIds,
    verifiedTranslationIds: graded.verifiedTranslationIds,
    existingSnapshot,
  });

  if (!outcome.ok) {
    return c.json({ error: outcome.error }, outcome.status as 400 | 403 | 404 | 500);
  }

  return c.json(outcome.data);
});

app.post("/api/vocab/master", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const parsed = await parseJsonBody<{
    items?: Array<{ vocabId?: string; answer?: string; variant?: VocabAnswerVariant }>;
    unitId?: string;
    level?: string;
    mode?: string;
  }>(c.req.raw);
  if (!parsed.ok) return c.json({ error: "Invalid JSON payload." }, 400);
  const body = parsed.data;

  const topic = typeof body.unitId === "string" ? getTopicById(body.unitId) : undefined;
  if (
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    body.items.length > 200 ||
    !topic ||
    !body.level ||
    !CEFR_LEVELS.includes(body.level as CefrLevel) ||
    topic.level !== body.level ||
    !topic.modules.includes("vocab") ||
    (body.mode !== "passive" && body.mode !== "active")
  ) {
    return c.json({ error: "Invalid vocab mastery payload." }, 400);
  }

  const content = await fetchUnitContent(c.env, c.req.url, body.level as CefrLevel, topic.id);
  if (!content) {
    return c.json({ error: "Curriculum content unavailable on server." }, 500);
  }

  const entryMap = new Map(content.vocab.map((v) => [v.id, v]));
  const verifiedIds: string[] = [];
  for (const item of body.items) {
    if (!item || typeof item.vocabId !== "string" || typeof item.answer !== "string") {
      return c.json({ error: "Invalid vocab answer item." }, 400);
    }
    const entry = entryMap.get(item.vocabId);
    if (!entry) {
      return c.json({ error: "Vocab ID does not belong to this unit." }, 400);
    }
    if (!evaluateVocabAnswer(entry, body.mode as VocabMode, item.answer, item.variant).isCorrect) {
      return c.json({ error: "Vocab answer verification failed." }, 400);
    }
    verifiedIds.push(entry.id);
  }

  await recordVocabWordMastery(c.env.DB, {
    userId,
    vocabIds: verifiedIds,
    unitId: topic.id,
    level: body.level as CefrLevel,
    mode: body.mode as VocabMode,
  });

  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ snapshot });
});

app.post("/api/queue/save", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const parsed = await parseJsonBody<{
    unitId?: string;
    moduleType?: string;
    stage?: string;
    masteredIds?: string[];
    totalCount?: number;
    firstTryCorrectCount?: number;
    attemptsCount?: number;
    verifiedTranslation?: { itemId?: string; answer?: string };
  }>(c.req.raw);
  if (!parsed.ok) return c.json({ error: "Invalid JSON payload." }, 400);
  const body = parsed.data;

  const topic = typeof body.unitId === "string" ? getTopicById(body.unitId) : undefined;
  if (
    !topic ||
    !body.moduleType ||
    !MODULE_ORDER.includes(body.moduleType as ModuleType) ||
    !topic.modules.includes(body.moduleType as ModuleType) ||
    !body.stage ||
    !getStagesForModule(body.moduleType as ModuleType).includes(body.stage as ModuleStage) ||
    !Array.isArray(body.masteredIds)
  ) {
    return c.json({ error: "Invalid queue state payload." }, 400);
  }

  const content = await fetchUnitContent(c.env, c.req.url, topic.level, topic.id);
  if (!content) {
    return c.json({ error: "Curriculum content unavailable on server." }, 500);
  }

  const cleanMasteredIds = body.masteredIds.filter(
    (id): id is string => typeof id === "string" && id.trim().length > 0 && id.length <= 80
  );
  if (cleanMasteredIds.length !== body.masteredIds.length || cleanMasteredIds.length > 300) {
    return c.json({ error: "Invalid masteredIds list." }, 400);
  }

  if (body.moduleType === "vocab") {
    const validVocabIds = new Set(content.vocab.map((v) => v.id));
    if (cleanMasteredIds.some((id) => !validVocabIds.has(id))) {
      return c.json({ error: "Invalid vocab ID in queue state." }, 400);
    }
  } else if (body.moduleType === "translation") {
    const validTr = new Map(
      content.translations.filter((t) => t.tier === body.stage).map((t) => [t.id, t])
    );
    if (cleanMasteredIds.some((id) => !validTr.has(id))) {
      return c.json({ error: "Invalid translation ID in queue state." }, 400);
    }
  }

  let verifiedTranslationIds: string[] | undefined;
  if (
    body.moduleType === "translation" &&
    body.verifiedTranslation &&
    typeof body.verifiedTranslation.itemId === "string" &&
    typeof body.verifiedTranslation.answer === "string"
  ) {
    const trItem = content.translations.find(
      (t) => t.id === body.verifiedTranslation?.itemId && t.tier === body.stage
    );
    if (trItem && evaluateTranslation(body.verifiedTranslation.answer, trItem).isCorrect) {
      verifiedTranslationIds = [trItem.id];
    }
  }

  await saveUnitQueueState(c.env.DB, {
    userId,
    unitId: topic.id,
    moduleType: body.moduleType as ModuleType,
    stage: body.stage as ModuleStage,
    masteredIds: cleanMasteredIds,
    totalCount: typeof body.totalCount === "number" ? body.totalCount : cleanMasteredIds.length,
    firstTryCorrectCount: typeof body.firstTryCorrectCount === "number" ? body.firstTryCorrectCount : 0,
    attemptsCount: typeof body.attemptsCount === "number" ? body.attemptsCount : 0,
    verifiedTranslationIds,
  });

  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ snapshot });
});

app.post("/api/weak-items/resolve", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const parsed = await parseJsonBody<{ itemKey?: string }>(c.req.raw);
  if (!parsed.ok || typeof parsed.data.itemKey !== "string" || !parsed.data.itemKey.trim() || parsed.data.itemKey.length > 160) {
    return c.json({ error: "Invalid itemKey." }, 400);
  }

  await resolveWeakItem(c.env.DB, userId, parsed.data.itemKey);
  const snapshot = await getUserSnapshot(c.env.DB, userId);
  return c.json({ snapshot });
});

app.post("/api/profile/goal", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Authentication required." }, 401);

  const parsed = await parseJsonBody<{ dailyGoalXp?: number }>(c.req.raw);
  if (
    !parsed.ok ||
    typeof parsed.data.dailyGoalXp !== "number" ||
    !Number.isFinite(parsed.data.dailyGoalXp)
  ) {
    return c.json({ error: "Invalid dailyGoalXp." }, 400);
  }

  await updateDailyGoal(c.env.DB, userId, parsed.data.dailyGoalXp);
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

  const rl = await checkRateLimit(c.env.DB, `friendsearch:user:${userId}`, 30, 60);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSeconds));
    return c.json({ error: "Too many searches. Please slow down." }, 429);
  }

  const q = (c.req.query("q") ?? "").slice(0, 40);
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
  req: { raw: Request };
  env: Env;
  header: (name: string, value: string) => void;
  json: (data: unknown, status?: 200 | 400 | 401 | 404 | 409 | 429) => Response;
}) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to send friend requests." }, 401);

  const rl = await checkRateLimit(c.env.DB, `friendreq:user:${userId}`, 25, 900);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSeconds));
    return c.json({ error: "Too many friend requests. Please try again later." }, 429);
  }

  const parsed = await parseJsonBody<{ username?: string }>(c.req.raw);
  if (!parsed.ok || typeof parsed.data.username !== "string") {
    return c.json({ error: "Invalid friend request payload." }, 400);
  }
  const res = await sendFriendRequestByUsername(c.env.DB, userId, parsed.data.username.slice(0, 48));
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

  const parsed = await parseJsonBody<{ requesterUserId?: string; action?: string }>(c.req.raw);
  if (
    !parsed.ok ||
    typeof parsed.data.requesterUserId !== "string" ||
    !parsed.data.requesterUserId.trim() ||
    parsed.data.requesterUserId.length > 80 ||
    (parsed.data.action !== "accept" && parsed.data.action !== "decline")
  ) {
    return c.json({ error: "Invalid friend request response payload." }, 400);
  }

  const res = await respondToFriendRequest(
    c.env.DB,
    userId,
    parsed.data.requesterUserId,
    parsed.data.action
  );
  if (!res.ok) {
    return c.json({ error: res.error ?? "Request not found." }, 404);
  }
  return c.json({ ok: true });
});

app.post("/api/friends/cancel", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to cancel friend requests." }, 401);

  const parsed = await parseJsonBody<{ targetUserId?: string }>(c.req.raw);
  if (!parsed.ok || typeof parsed.data.targetUserId !== "string" || !parsed.data.targetUserId.trim() || parsed.data.targetUserId.length > 80) {
    return c.json({ error: "Invalid targetUserId." }, 400);
  }

  await cancelFriendRequest(c.env.DB, userId, parsed.data.targetUserId);
  return c.json({ ok: true });
});

app.post("/api/friends/remove", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in to manage friends." }, 401);

  const parsed = await parseJsonBody<{ friendUserId?: string }>(c.req.raw);
  if (!parsed.ok || typeof parsed.data.friendUserId !== "string" || !parsed.data.friendUserId.trim() || parsed.data.friendUserId.length > 80) {
    return c.json({ error: "Invalid friendUserId." }, 400);
  }

  await removeFriend(c.env.DB, userId, parsed.data.friendUserId);
  return c.json({ ok: true });
});

app.post("/api/admin/registration", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.raw, c.env);
  if (!userId) return c.json({ error: "Sign in required." }, 401);

  const user = await findUserById(c.env.DB, userId);
  if (!user || !isAdminEmail(user.email, c.env)) {
    return c.json({ error: "Administrator access required." }, 403);
  }

  const parsed = await parseJsonBody<{ enabled?: boolean }>(c.req.raw);
  if (!parsed.ok || typeof parsed.data.enabled !== "boolean") {
    return c.json({ error: "Invalid payload: boolean 'enabled' required." }, 400);
  }

  await setRegistrationEnabled(c.env.DB, parsed.data.enabled);
  return c.json({ ok: true, registrationEnabled: parsed.data.enabled });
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
