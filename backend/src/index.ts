import { Hono } from "hono";
import type { Env } from "./types";
import { sessionRoutes } from "./routes/session";
import { scoreRoutes } from "./routes/score";
import { leaderboardRoutes } from "./routes/leaderboard";
import { userRoutes } from "./routes/user";

export { GameSession } from "./durable-objects/GameSession";

const app = new Hono<{ Bindings: Env }>();

app.use("*", async (c, next) => {
  await next();
  c.header("X-Adpocalypse", "1");
});

app.get("/api/health", (c) =>
  c.json({ ok: true, ts: Date.now(), region: c.req.raw.cf?.colo ?? "unknown" }),
);

app.route("/api", sessionRoutes);
app.route("/api", scoreRoutes);
app.route("/api", leaderboardRoutes);
app.route("/api", userRoutes);

app.notFound((c) => c.json({ error: "not found" }, 404));
app.onError((err, c) => {
  console.error("[adpocalypse] unhandled", err);
  return c.json({ error: "internal error" }, 500);
});

export default app;
