import type {
  CefrLevel,
  FriendRequestsResponse,
  FriendSearchResult,
  LeaderboardPeriod,
  LeaderboardResponse,
  LeaderboardScope,
  ModuleStage,
  ModuleSubmissionInput,
  ModuleType,
  ProgressRecord,
  SubmitOutcome,
  UserProgressSnapshot,
  VocabAnswerVariant,
  VocabMode,
} from "../../shared/types.ts";

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const rawText = await res.text();
  let data = {} as T & { error?: string };
  if (rawText) {
    try {
      data = JSON.parse(rawText) as T & { error?: string };
    } catch {
      throw new Error(`Request failed (${res.status}): unexpected non-JSON response.`);
    }
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchSession(): Promise<{
  authenticated: boolean;
  snapshot: UserProgressSnapshot | null;
  registrationEnabled?: boolean;
  isAdmin?: boolean;
}> {
  return apiJson("/api/me", { method: "GET" });
}

export async function registerUser(payload: {
  email: string;
  password: string;
  displayName: string;
  guestProgress?: ProgressRecord[];
}): Promise<{
  authenticated: boolean;
  snapshot: UserProgressSnapshot;
  registrationEnabled?: boolean;
  isAdmin?: boolean;
}> {
  return apiJson("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{
  authenticated: boolean;
  snapshot: UserProgressSnapshot;
  registrationEnabled?: boolean;
  isAdmin?: boolean;
}> {
  return apiJson("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function setRegistrationEnabledApi(
  enabled: boolean
): Promise<{ ok: true; registrationEnabled: boolean }> {
  return apiJson("/api/admin/registration", {
    method: "POST",
    body: JSON.stringify({ enabled }),
  });
}

export async function logoutUser(): Promise<void> {
  await apiJson("/api/auth/logout", { method: "POST" });
}

export async function changePasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true }> {
  return apiJson("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function forgotPasswordApi(email: string): Promise<{ ok: true; message: string }> {
  return apiJson("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPasswordApi(payload: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<{ ok: true }> {
  return apiJson("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitModuleScore(payload: {
  level: CefrLevel;
  topicId: string;
  moduleType: ModuleType;
  tier: ModuleStage;
  submission: ModuleSubmissionInput;
}): Promise<SubmitOutcome> {
  return apiJson("/api/progress/submit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function recordVocabMasteryApi(payload: {
  items: Array<{ vocabId: string; answer: string; variant?: VocabAnswerVariant }>;
  unitId: string;
  level: CefrLevel;
  mode: VocabMode;
}): Promise<{ snapshot: UserProgressSnapshot }> {
  return apiJson("/api/vocab/master", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function saveQueueStateApi(payload: {
  unitId: string;
  moduleType: ModuleType;
  stage: ModuleStage;
  masteredIds: string[];
  totalCount: number;
  firstTryCorrectCount: number;
  attemptsCount: number;
  verifiedTranslation?: { itemId: string; answer: string };
}): Promise<{ snapshot: UserProgressSnapshot }> {
  return apiJson("/api/queue/save", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resolveWeakItemApi(
  itemKey: string
): Promise<{ snapshot: UserProgressSnapshot }> {
  return apiJson("/api/weak-items/resolve", {
    method: "POST",
    body: JSON.stringify({ itemKey }),
  });
}

export async function updateDailyGoalApi(
  dailyGoalXp: number
): Promise<{ snapshot: UserProgressSnapshot }> {
  return apiJson("/api/profile/goal", {
    method: "POST",
    body: JSON.stringify({ dailyGoalXp }),
  });
}

export async function fetchLeaderboardApi(
  scope: LeaderboardScope,
  period: LeaderboardPeriod
): Promise<LeaderboardResponse> {
  const params = new URLSearchParams({ scope, period });
  return apiJson(`/api/leaderboard?${params.toString()}`, { method: "GET" });
}

export async function searchFriendsApi(
  query: string
): Promise<{ results: FriendSearchResult[] }> {
  const params = new URLSearchParams({ q: query });
  return apiJson(`/api/friends/search?${params.toString()}`, { method: "GET" });
}

export async function fetchFriendRequestsApi(): Promise<FriendRequestsResponse> {
  return apiJson("/api/friends/requests", { method: "GET" });
}

export async function sendFriendRequestApi(username: string): Promise<{
  ok: true;
  status: "pending" | "accepted";
  friend: { userId: string; displayName: string; username: string };
}> {
  return apiJson("/api/friends/request", {
    method: "POST",
    body: JSON.stringify({ username }),
  });
}

export async function respondFriendRequestApi(
  requesterUserId: string,
  action: "accept" | "decline"
): Promise<{ ok: true }> {
  return apiJson("/api/friends/respond", {
    method: "POST",
    body: JSON.stringify({ requesterUserId, action }),
  });
}

export async function cancelFriendRequestApi(
  targetUserId: string
): Promise<{ ok: true }> {
  return apiJson("/api/friends/cancel", {
    method: "POST",
    body: JSON.stringify({ targetUserId }),
  });
}

export async function removeFriendApi(friendUserId: string): Promise<{ ok: true }> {
  return apiJson("/api/friends/remove", {
    method: "POST",
    body: JSON.stringify({ friendUserId }),
  });
}
