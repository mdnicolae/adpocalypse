import { Hono } from "hono";
import type { Env } from "../types";
import { isGameMode } from "../types";

export const sessionRoutes = new Hono<{ Bindings: Env }>();

sessionRoutes.post("/start-session", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || !isGameMode(body.mode)) {
    return c.json({ error: "invalid mode" }, 400);
  }

  const sessionId = crypto.randomUUID();
  const id = c.env.GAME_SESSION.idFromName(sessionId);
  const stub = c.env.GAME_SESSION.get(id);

  const initRes = await stub.fetch("https://do/init", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: body.mode }),
  });

  if (!initRes.ok) {
    const errBody = await initRes.json().catch(() => ({}));
    return c.json({ error: "session init failed", detail: errBody }, 500);
  }

  const init = (await initRes.json()) as {
    mode: string;
    startedAt: number;
    seed: number;
    signKey: string;
  };

  return c.json({
    sessionId,
    seed: init.seed,
    signKey: init.signKey,
    startedAt: init.startedAt,
  });
});
