import type { GameMode } from "../config";

export interface StartSessionResponse {
  sessionId: string;
  seed: number;
  signKey: string;
  startedAt: number;
}

export interface SubmitScoreInput {
  sessionId: string;
  signKey: string;
  score: number;
  clicks: number;
  durationMs: number;
}

export interface SubmitScoreResponse {
  ok: true;
  scoreId: string;
  rank: number | null;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  durationMs: number;
  createdAt: number;
}

export interface LeaderboardResponse {
  mode: GameMode;
  entries: LeaderboardEntry[];
  cachedAt: number;
}

export interface UpsertUserResponse {
  ok: true;
  userId: string;
  username: string;
}

const BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // ignore body parse errors
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export function startSession(mode: GameMode): Promise<StartSessionResponse> {
  return request<StartSessionResponse>("/start-session", {
    method: "POST",
    body: JSON.stringify({ mode }),
  });
}

export function submitScore(input: SubmitScoreInput): Promise<SubmitScoreResponse> {
  const { sessionId, signKey, score, clicks, durationMs } = input;
  return request<SubmitScoreResponse>("/submit-score", {
    method: "POST",
    body: JSON.stringify({ sessionId, signKey, score, clicks, durationMs }),
  });
}

export function getLeaderboard(mode: GameMode): Promise<LeaderboardResponse> {
  return request<LeaderboardResponse>(`/leaderboard?mode=${mode}`);
}

export function upsertUser(username: string): Promise<UpsertUserResponse> {
  return request<UpsertUserResponse>("/user", {
    method: "POST",
    body: JSON.stringify({ username }),
  });
}
