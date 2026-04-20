import { describe, expect, it } from "bun:test";
import { evaluate } from "../src/lib/anticheat";

const base = {
  mode: "time_attack" as const,
  startedAt: 1_000_000,
  serverNow: 1_060_000,
  score: 30,
  clicks: 35,
  durationMs: 60_000,
  maxCps: 12,
};

describe("anticheat.evaluate", () => {
  it("accepts a plausible time attack run", () => {
    const r = evaluate(base);
    expect(r.ok).toBe(true);
  });

  it("rejects negative score", () => {
    const r = evaluate({ ...base, score: -1 });
    expect(r.ok).toBe(false);
  });

  it("rejects fractional score", () => {
    const r = evaluate({ ...base, score: 3.5 });
    expect(r.ok).toBe(false);
  });

  it("rejects sub-second duration", () => {
    const r = evaluate({ ...base, durationMs: 500, serverNow: 1_000_500 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/duration/);
  });

  it("rejects time attack runs longer than 65s", () => {
    const r = evaluate({
      ...base,
      durationMs: 90_000,
      serverNow: 1_090_000,
    });
    expect(r.ok).toBe(false);
  });

  it("allows survival runs up to 30 minutes", () => {
    const r = evaluate({
      ...base,
      mode: "survival",
      durationMs: 25 * 60_000,
      serverNow: base.startedAt + 25 * 60_000,
      score: 100,
      clicks: 110,
    });
    expect(r.ok).toBe(true);
  });

  it("rejects clicks less than score", () => {
    const r = evaluate({ ...base, clicks: 5 });
    expect(r.ok).toBe(false);
  });

  it("rejects super-human cps", () => {
    const r = evaluate({
      ...base,
      clicks: 1000,
      durationMs: 5_000,
      score: 30,
      serverNow: base.startedAt + 5_000,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/cps/);
  });

  it("rejects scores impossible for the elapsed time", () => {
    const r = evaluate({
      ...base,
      score: 200,
      clicks: 200,
      durationMs: 5_000,
      serverNow: base.startedAt + 5_000,
    });
    expect(r.ok).toBe(false);
  });

  it("rejects when client and server durations diverge by >30%", () => {
    const r = evaluate({
      ...base,
      durationMs: 60_000,
      serverNow: base.startedAt + 10_000,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/duration mismatch|server/);
  });
});
