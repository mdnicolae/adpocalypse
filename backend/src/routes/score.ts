import { Hono } from "hono";
import type { Env, GameMode, ValidateResult } from "../types";
import { getUserIdCookie } from "../lib/cookies";
import { findUserById, insertScore } from "../lib/d1";
import { maybeUpdateCache } from "../lib/leaderboard";

interface SubmitBody {
  sessionId?: unknown;
  signKey?: unknown;
  score?: unknown;
  clicks?: unknown;
  durationMs?: unknown;
}

export const scoreRoutes = new Hono<{ Bindings: Env }>();

scoreRoutes.post("/submit-score", async (c) => {
  const body = (await c.req.json().catch(() => null)) as SubmitBody | null;
  if (!body) return c.json({ error: "invalid body" }, 400);

  const sessionId = typeof body.sessionId === "string" ? body.sessionId : null;
  const signKey = typeof body.signKey === "string" ? body.signKey : null;
  const score = toFiniteInt(body.score);
  const clicks = toFiniteInt(body.clicks);
  const durationMs = toFiniteInt(body.durationMs);

  if (!sessionId || !signKey || score === null || clicks === null || durationMs === null) {
    return c.json({ error: "missing or invalid fields" }, 400);
  }

  const userId = getUserIdCookie(c);
  if (!userId) {
    return c.json({ error: "no user - register a username first" }, 401);
  }
  const user = await findUserById(c.env, userId);
  if (!user) {
    return c.json({ error: "user not found - register a username first" }, 401);
  }

  const id = c.env.GAME_SESSION.idFromName(sessionId);
  const stub = c.env.GAME_SESSION.get(id);
  const validateRes = await stub.fetch("https://do/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ signKey, score, clicks, durationMs }),
  });

  if (validateRes.status === 404) {
    return c.json({ error: "session not found" }, 404);
  }
  if (validateRes.status === 409) {
    return c.json({ error: "session already submitted" }, 409);
  }
  if (validateRes.status === 401) {
    return c.json({ error: "invalid session signature" }, 401);
  }
  if (!validateRes.ok) {
    return c.json({ error: "session validation failed" }, 500);
  }

  const result = (await validateRes.json()) as ValidateResult;
  if (!result.ok) {
    return c.json({ error: `rejected: ${result.reason}` }, 400);
  }

  const mode: GameMode = result.mode;
  const scoreId = crypto.randomUUID();
  const createdAt = Date.now();

  await insertScore(c.env, {
    id: scoreId,
    user_id: user.id,
    mode,
    score,
    duration_ms: durationMs,
    created_at: createdAt,
  });

  const rank = await maybeUpdateCache(c.env, mode, {
    rank: 0,
    username: user.username,
    score,
    durationMs,
    createdAt,
  });

  return c.json({ ok: true, scoreId, rank });
});

function toFiniteInt(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.trunc(v);
}
