import { Hono } from "hono";
import type { Env } from "../types";
import { findUserById, upsertUser } from "../lib/d1";
import { getUserIdCookie, setUserIdCookie } from "../lib/cookies";

const USERNAME_RE = /^[A-Za-z0-9_\- ]{2,16}$/;

export const userRoutes = new Hono<{ Bindings: Env }>();

userRoutes.post("/user", async (c) => {
  const body = await c.req.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  if (!USERNAME_RE.test(username)) {
    return c.json({ error: "username must be 2-16 chars (alnum, _, -, space)" }, 400);
  }

  const existingId = getUserIdCookie(c);
  let userId = existingId ?? crypto.randomUUID();
  if (existingId) {
    const existing = await findUserById(c.env, existingId);
    if (!existing) userId = crypto.randomUUID();
  }

  const user = await upsertUser(c.env, userId, username);
  setUserIdCookie(c, user.id);

  return c.json({ ok: true, userId: user.id, username: user.username });
});

userRoutes.get("/user", async (c) => {
  const id = getUserIdCookie(c);
  if (!id) return c.json({ user: null });
  const user = await findUserById(c.env, id);
  return c.json({ user });
});
