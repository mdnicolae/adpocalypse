import { describe, expect, it } from "bun:test";
import {
  kvKey,
  maybeUpdateCache,
  rebuildCache,
} from "../src/lib/leaderboard";
import type { Env, GameMode, LeaderboardEntry } from "../src/types";

class FakeKV {
  store = new Map<string, string>();
  async get(key: string, type?: "json" | "text"): Promise<unknown> {
    const v = this.store.get(key);
    if (v == null) return null;
    return type === "json" ? JSON.parse(v) : v;
  }
  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }
}

interface FakeScoreRow {
  username: string;
  score: number;
  duration_ms: number;
  created_at: number;
}

class FakeD1 {
  rows: FakeScoreRow[] = [];
  prepare(query: string) {
    const self = this;
    return {
      _binds: [] as unknown[],
      bind(...args: unknown[]) {
        this._binds = args;
        return this;
      },
      async first<T>(): Promise<T | null> {
        return null;
      },
      async run(): Promise<{ success: boolean }> {
        return { success: true };
      },
      async all<T>(): Promise<{ results: T[] }> {
        if (query.includes("FROM scores")) {
          const mode = this._binds[0] as GameMode;
          const limit = this._binds[1] as number;
          const filtered = self.rows
            .filter(() => mode != null)
            .sort((a, b) =>
              b.score !== a.score
                ? b.score - a.score
                : a.duration_ms !== b.duration_ms
                  ? a.duration_ms - b.duration_ms
                  : a.created_at - b.created_at,
            )
            .slice(0, limit);
          return { results: filtered as unknown as T[] };
        }
        return { results: [] };
      },
    };
  }
}

function makeEnv(): { env: Env; kv: FakeKV; db: FakeD1 } {
  const kv = new FakeKV();
  const db = new FakeD1();
  const env = {
    DB: db as unknown as D1Database,
    LEADERBOARD: kv as unknown as KVNamespace,
    GAME_SESSION: {} as DurableObjectNamespace,
    MAX_CPS: "12",
    LEADERBOARD_SIZE: "5",
    SESSION_TTL_MS: "600000",
  } satisfies Env;
  return { env, kv, db };
}

function entry(
  username: string,
  score: number,
  durationMs = 60_000,
  createdAt = 1,
): LeaderboardEntry {
  return { rank: 0, username, score, durationMs, createdAt };
}

describe("leaderboard cache", () => {
  it("kvKey scopes per mode", () => {
    expect(kvKey("survival")).toBe("leaderboard:survival");
    expect(kvKey("time_attack")).toBe("leaderboard:time_attack");
  });

  it("rebuilds from D1 when cache empty", async () => {
    const { env, db, kv } = makeEnv();
    db.rows.push(
      { username: "a", score: 50, duration_ms: 60_000, created_at: 1 },
      { username: "b", score: 30, duration_ms: 60_000, created_at: 2 },
    );
    const cache = await rebuildCache(env, "time_attack");
    expect(cache.entries.map((e) => e.username)).toEqual(["a", "b"]);
    expect(cache.entries[0]?.rank).toBe(1);
    expect(kv.store.get("leaderboard:time_attack")).toBeTruthy();
  });

  it("inserts a new top score and bumps lower entries", async () => {
    const { env, db } = makeEnv();
    db.rows.push(
      { username: "a", score: 50, duration_ms: 60_000, created_at: 1 },
      { username: "b", score: 30, duration_ms: 60_000, created_at: 2 },
    );
    await rebuildCache(env, "time_attack");
    const rank = await maybeUpdateCache(
      env,
      "time_attack",
      entry("c", 60, 60_000, 3),
    );
    expect(rank).toBe(1);
  });

  it("returns null when score doesn't make top-N", async () => {
    const { env, db } = makeEnv();
    for (let i = 0; i < 5; i += 1) {
      db.rows.push({
        username: `u${i}`,
        score: 100 - i,
        duration_ms: 60_000,
        created_at: i + 1,
      });
    }
    await rebuildCache(env, "time_attack");
    const rank = await maybeUpdateCache(
      env,
      "time_attack",
      entry("z", 1, 60_000, 999),
    );
    expect(rank).toBeNull();
  });

  it("does not duplicate the candidate when cache must be rebuilt from D1", async () => {
    const { env, db, kv } = makeEnv();
    const created = 1234;
    db.rows.push({
      username: "first",
      score: 12,
      duration_ms: 3200,
      created_at: created,
    });
    expect(kv.store.size).toBe(0);
    const rank = await maybeUpdateCache(
      env,
      "time_attack",
      entry("first", 12, 3200, created),
    );
    expect(rank).toBe(1);
    const cached = JSON.parse(kv.store.get("leaderboard:time_attack")!);
    expect(cached.entries).toHaveLength(1);
  });

  it("breaks ties by faster duration", async () => {
    const { env, db } = makeEnv();
    db.rows.push({
      username: "slow",
      score: 50,
      duration_ms: 60_000,
      created_at: 1,
    });
    await rebuildCache(env, "time_attack");
    const rank = await maybeUpdateCache(
      env,
      "time_attack",
      entry("fast", 50, 30_000, 2),
    );
    expect(rank).toBe(1);
  });
});
