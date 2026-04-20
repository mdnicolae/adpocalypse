import type { Env, GameMode, LeaderboardCache, LeaderboardEntry } from "../types";
import { topScores } from "./d1";

const KV_PREFIX = "leaderboard:";
const KV_TTL_SECONDS = 24 * 60 * 60;

export function kvKey(mode: GameMode): string {
  return `${KV_PREFIX}${mode}`;
}

export async function readCache(
  env: Env,
  mode: GameMode,
): Promise<LeaderboardCache | null> {
  const raw = await env.LEADERBOARD.get(kvKey(mode), "json");
  if (!raw) return null;
  return raw as LeaderboardCache;
}

export async function writeCache(
  env: Env,
  cache: LeaderboardCache,
): Promise<void> {
  await env.LEADERBOARD.put(kvKey(cache.mode), JSON.stringify(cache), {
    expirationTtl: KV_TTL_SECONDS,
  });
}

export async function rebuildCache(
  env: Env,
  mode: GameMode,
): Promise<LeaderboardCache> {
  const size = Number.parseInt(env.LEADERBOARD_SIZE, 10) || 50;
  const entries = await topScores(env, mode, size);
  const cache: LeaderboardCache = {
    mode,
    entries,
    cachedAt: Date.now(),
  };
  await writeCache(env, cache);
  return cache;
}

// Insert a new score into the cache if it qualifies. Returns the rank if
// the score is in the visible top-N, otherwise null. Caller must have
// already inserted the score into D1 before calling this.
export async function maybeUpdateCache(
  env: Env,
  mode: GameMode,
  candidate: LeaderboardEntry,
): Promise<number | null> {
  const size = Number.parseInt(env.LEADERBOARD_SIZE, 10) || 50;
  const existing = await readCache(env, mode);

  // No cache yet: a rebuild reads from D1, which already contains the
  // candidate (inserted by the caller). Don't re-add it.
  if (!existing) {
    const rebuilt = await rebuildCache(env, mode);
    return findCandidateRank(rebuilt.entries, candidate);
  }

  // Cache hit: merge the candidate in, dedupe by createdAt, recompute ranks.
  const merged = dedupe([...existing.entries, candidate])
    .sort(compareEntries)
    .slice(0, size)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  await writeCache(env, {
    mode,
    entries: merged,
    cachedAt: Date.now(),
  });

  return findCandidateRank(merged, candidate);
}

function findCandidateRank(
  entries: LeaderboardEntry[],
  candidate: LeaderboardEntry,
): number | null {
  const idx = entries.findIndex(
    (e) =>
      e.username === candidate.username &&
      e.score === candidate.score &&
      e.createdAt === candidate.createdAt,
  );
  return idx >= 0 ? idx + 1 : null;
}

function dedupe(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const seen = new Set<string>();
  const out: LeaderboardEntry[] = [];
  for (const e of entries) {
    const key = `${e.username}|${e.score}|${e.durationMs}|${e.createdAt}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

function compareEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  if (b.score !== a.score) return b.score - a.score;
  if (a.durationMs !== b.durationMs) return a.durationMs - b.durationMs;
  return a.createdAt - b.createdAt;
}
