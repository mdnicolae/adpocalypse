import type {
  Env,
  GameMode,
  SessionState,
  ValidateInput,
  ValidateResult,
} from "../types";
import { isGameMode } from "../types";
import { evaluate as evaluateAntiCheat } from "../lib/anticheat";
import { hmacSignHex, randomHex, randomSeed, timingSafeEqual } from "../lib/hmac";

const STATE_KEY = "session";

// GameSession - one DO instance per game session.
// Holds the start time, seed, and a bearer signKey returned to the client
// at /init. The hmacKey is a server-only secret used to derive signKey
// deterministically from (startedAt|seed) so we can detect tampering.
export class GameSession implements DurableObject {
  private cached: SessionState | null = null;

  constructor(
    private readonly state: DurableObjectState,
    private readonly env: Env,
  ) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    switch (url.pathname) {
      case "/init":
        return this.handleInit(request);
      case "/validate":
        return this.handleValidate(request);
      default:
        return json({ error: "not found" }, 404);
    }
  }

  async alarm(): Promise<void> {
    await this.state.storage.deleteAll();
    this.cached = null;
  }

  private async loadState(): Promise<SessionState | null> {
    if (this.cached) return this.cached;
    const stored = await this.state.storage.get<SessionState>(STATE_KEY);
    this.cached = stored ?? null;
    return this.cached;
  }

  private async saveState(state: SessionState): Promise<void> {
    this.cached = state;
    await this.state.storage.put(STATE_KEY, state);
  }

  private async handleInit(request: Request): Promise<Response> {
    const existing = await this.loadState();
    if (existing) {
      return json({ error: "session already initialized" }, 409);
    }

    const body = await safeJson<{ mode?: unknown }>(request);
    if (!body || !isGameMode(body.mode)) {
      return json({ error: "invalid mode" }, 400);
    }

    const mode: GameMode = body.mode;
    const startedAt = Date.now();
    const seed = randomSeed();
    const hmacKey = randomHex(32);
    const signKey = await hmacSignHex(hmacKey, `${startedAt}|${seed}|${mode}`);

    const session: SessionState = {
      mode,
      startedAt,
      seed,
      hmacKey,
      signKey,
      submitted: false,
    };
    await this.saveState(session);

    const ttlMs = Number.parseInt(this.env.SESSION_TTL_MS, 10) || 600_000;
    await this.state.storage.setAlarm(Date.now() + ttlMs);

    return json({ mode, startedAt, seed, signKey });
  }

  private async handleValidate(request: Request): Promise<Response> {
    const session = await this.loadState();
    if (!session) return json({ ok: false, reason: "session not found" }, 404);
    if (session.submitted) {
      return json({ ok: false, reason: "session already submitted" }, 409);
    }

    const body = await safeJson<ValidateInput>(request);
    if (!body) return json({ ok: false, reason: "invalid body" }, 400);

    if (
      typeof body.signKey !== "string" ||
      !timingSafeEqual(body.signKey, session.signKey)
    ) {
      return json({ ok: false, reason: "bad signKey" }, 401);
    }

    const maxCps = Number.parseInt(this.env.MAX_CPS, 10) || 12;
    const result = evaluateAntiCheat({
      mode: session.mode,
      startedAt: session.startedAt,
      serverNow: Date.now(),
      score: body.score,
      clicks: body.clicks,
      durationMs: body.durationMs,
      maxCps,
    });

    if (!result.ok) {
      // Mark submitted to prevent retry storms.
      await this.saveState({ ...session, submitted: true });
      return json<ValidateResult>(
        { ok: false, reason: result.reason ?? "rejected" },
        200,
      );
    }

    await this.saveState({ ...session, submitted: true });
    return json<ValidateResult>({
      ok: true,
      mode: session.mode,
      startedAt: session.startedAt,
    });
  }
}

async function safeJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function json<T>(body: T, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
