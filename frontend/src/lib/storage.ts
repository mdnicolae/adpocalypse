const KEY_USERNAME = "adpocalypse:username";
const KEY_BEST_SURVIVAL = "adpocalypse:best:survival";
const KEY_BEST_TIME_ATTACK = "adpocalypse:best:time_attack";

import type { GameMode } from "../config";

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore quota / privacy errors.
  }
}

export function getUsername(): string | null {
  return safeGet(KEY_USERNAME);
}

export function setUsername(name: string): void {
  safeSet(KEY_USERNAME, name);
}

function bestKey(mode: GameMode): string {
  return mode === "survival" ? KEY_BEST_SURVIVAL : KEY_BEST_TIME_ATTACK;
}

export function getBest(mode: GameMode): number {
  const raw = safeGet(bestKey(mode));
  if (!raw) return 0;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : 0;
}

export function setBest(mode: GameMode, score: number): boolean {
  const current = getBest(mode);
  if (score > current) {
    safeSet(bestKey(mode), String(score));
    return true;
  }
  return false;
}
