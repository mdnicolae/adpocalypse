export type GameMode = "survival" | "time_attack";

export const GAME_MODES: readonly GameMode[] = ["survival", "time_attack"] as const;

export function isGameMode(v: unknown): v is GameMode {
  return v === "survival" || v === "time_attack";
}

export interface Env {
  DB: D1Database;
  LEADERBOARD: KVNamespace;
  GAME_SESSION: DurableObjectNamespace;
  MAX_CPS: string;
  LEADERBOARD_SIZE: string;
  SESSION_TTL_MS: string;
}

export interface SessionState {
  mode: GameMode;
  startedAt: number;
  seed: number;
  hmacKey: string;
  signKey: string;
  submitted: boolean;
}

export interface ValidateInput {
  signKey: string;
  score: number;
  clicks: number;
  durationMs: number;
}

export interface ValidateOk {
  ok: true;
  mode: GameMode;
  startedAt: number;
}

export interface ValidateFail {
  ok: false;
  reason: string;
}

export type ValidateResult = ValidateOk | ValidateFail;

export interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  durationMs: number;
  createdAt: number;
}

export interface LeaderboardCache {
  mode: GameMode;
  entries: LeaderboardEntry[];
  cachedAt: number;
}
