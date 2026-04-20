import type { GameMode } from "../types";

export interface AntiCheatInput {
  mode: GameMode;
  startedAt: number;
  serverNow: number;
  score: number;
  clicks: number;
  durationMs: number;
  maxCps: number;
}

export interface AntiCheatResult {
  ok: boolean;
  reason?: string;
}

const MIN_DURATION_MS = 1000;
const SURVIVAL_MAX_DURATION_MS = 30 * 60_000;
const TIME_ATTACK_MAX_DURATION_MS = 65_000;
const SERVER_DRIFT_TOLERANCE = 0.3;

export function evaluate(input: AntiCheatInput): AntiCheatResult {
  const {
    mode,
    startedAt,
    serverNow,
    score,
    clicks,
    durationMs,
    maxCps,
  } = input;

  if (!Number.isFinite(score) || score < 0 || !Number.isInteger(score)) {
    return { ok: false, reason: "invalid score" };
  }
  if (!Number.isFinite(clicks) || clicks < 0 || !Number.isInteger(clicks)) {
    return { ok: false, reason: "invalid clicks" };
  }
  if (!Number.isFinite(durationMs) || durationMs < MIN_DURATION_MS) {
    return { ok: false, reason: "duration too short" };
  }

  const maxDuration =
    mode === "time_attack"
      ? TIME_ATTACK_MAX_DURATION_MS
      : SURVIVAL_MAX_DURATION_MS;
  if (durationMs > maxDuration) {
    return { ok: false, reason: "duration too long for mode" };
  }

  if (clicks < score) {
    return { ok: false, reason: "clicks less than score" };
  }

  const cps = clicks / (durationMs / 1000);
  if (cps > maxCps) {
    return { ok: false, reason: `cps ${cps.toFixed(2)} > ${maxCps}` };
  }

  const minDurationForScore = (score / maxCps) * 1000;
  if (durationMs < minDurationForScore) {
    return { ok: false, reason: "score impossible in elapsed time" };
  }

  const serverElapsed = serverNow - startedAt;
  if (serverElapsed <= 0) {
    return { ok: false, reason: "server clock skew" };
  }
  const drift = Math.abs(serverElapsed - durationMs) / serverElapsed;
  if (drift > SERVER_DRIFT_TOLERANCE) {
    return { ok: false, reason: "duration mismatch with server" };
  }

  return { ok: true };
}
