import { Hono } from "hono";
import type { Env } from "../types";
import { isGameMode } from "../types";
import { readCache, rebuildCache } from "../lib/leaderboard";

export const leaderboardRoutes = new Hono<{ Bindings: Env }>();

leaderboardRoutes.get("/leaderboard", async (c) => {
  const modeParam = c.req.query("mode");
  if (!isGameMode(modeParam)) {
    return c.json({ error: "invalid mode" }, 400);
  }

  const cached = await readCache(c.env, modeParam);
  if (cached) {
    return c.json(cached, 200, {
      "Cache-Control": "public, max-age=10, s-maxage=30",
    });
  }
  const rebuilt = await rebuildCache(c.env, modeParam);
  return c.json(rebuilt, 200, {
    "Cache-Control": "public, max-age=10, s-maxage=30",
  });
});
