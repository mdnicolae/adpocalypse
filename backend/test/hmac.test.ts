import { describe, expect, it } from "bun:test";
import {
  hmacSignHex,
  hmacVerifyHex,
  randomHex,
  randomSeed,
  timingSafeEqual,
} from "../src/lib/hmac";

describe("hmac helpers", () => {
  it("signs deterministically for the same key/message", async () => {
    const key = "0123456789abcdef0123456789abcdef";
    const sigA = await hmacSignHex(key, "hello");
    const sigB = await hmacSignHex(key, "hello");
    expect(sigA).toEqual(sigB);
    expect(sigA.length).toBe(64);
  });

  it("verifies a valid signature", async () => {
    const key = randomHex(32);
    const sig = await hmacSignHex(key, "payload");
    expect(await hmacVerifyHex(key, "payload", sig)).toBe(true);
  });

  it("rejects mismatched signature", async () => {
    const key = randomHex(32);
    const sig = await hmacSignHex(key, "payload");
    expect(await hmacVerifyHex(key, "tampered", sig)).toBe(false);
  });

  it("randomSeed returns a uint32", () => {
    for (let i = 0; i < 10; i += 1) {
      const s = randomSeed();
      expect(Number.isInteger(s)).toBe(true);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(0xffffffff);
    }
  });

  it("timingSafeEqual handles equal and unequal", () => {
    expect(timingSafeEqual("abc", "abc")).toBe(true);
    expect(timingSafeEqual("abc", "abd")).toBe(false);
    expect(timingSafeEqual("abc", "ab")).toBe(false);
  });
});
