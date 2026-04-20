import type { Env, GameMode, LeaderboardEntry } from "../types";

export interface UserRow {
  id: string;
  username: string;
  created_at: number;
}

export interface ScoreRow {
  id: string;
  user_id: string;
  mode: GameMode;
  score: number;
  duration_ms: number;
  created_at: number;
}

export async function findUserByUsername(
  env: Env,
  username: string,
): Promise<UserRow | null> {
  const row = await env.DB.prepare(
    "SELECT id, username, created_at FROM users WHERE username = ?1",
  )
    .bind(username)
    .first<UserRow>();
  return row ?? null;
}

export async function findUserById(
  env: Env,
  id: string,
): Promise<UserRow | null> {
  const row = await env.DB.prepare(
    "SELECT id, username, created_at FROM users WHERE id = ?1",
  )
    .bind(id)
    .first<UserRow>();
  return row ?? null;
}

export async function upsertUser(
  env: Env,
  id: string,
  username: string,
): Promise<UserRow> {
  const now = Date.now();
  const existing = await findUserByUsername(env, username);
  if (existing) return existing;
  await env.DB.prepare(
    "INSERT INTO users (id, username, created_at) VALUES (?1, ?2, ?3)",
  )
    .bind(id, username, now)
    .run();
  return { id, username, created_at: now };
}

export async function insertScore(
  env: Env,
  row: ScoreRow,
): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO scores (id, user_id, mode, score, duration_ms, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
  )
    .bind(
      row.id,
      row.user_id,
      row.mode,
      row.score,
      row.duration_ms,
      row.created_at,
    )
    .run();
}

export async function topScores(
  env: Env,
  mode: GameMode,
  limit: number,
): Promise<LeaderboardEntry[]> {
  const result = await env.DB.prepare(
    `SELECT u.username AS username, s.score AS score, s.duration_ms AS duration_ms, s.created_at AS created_at
     FROM scores s
     JOIN users u ON u.id = s.user_id
     WHERE s.mode = ?1
     ORDER BY s.score DESC, s.duration_ms ASC, s.created_at ASC
     LIMIT ?2`,
  )
    .bind(mode, limit)
    .all<{
      username: string;
      score: number;
      duration_ms: number;
      created_at: number;
    }>();
  const rows = result.results ?? [];
  return rows.map((r, i) => ({
    rank: i + 1,
    username: r.username,
    score: r.score,
    durationMs: r.duration_ms,
    createdAt: r.created_at,
  }));
}
