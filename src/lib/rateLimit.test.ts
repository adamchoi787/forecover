import { describe, expect, it } from "vitest";
import { clientKey, createRateLimiter } from "./rateLimit";

describe("createRateLimiter", () => {
  it("allows up to the limit, then blocks until the window resets", () => {
    const rl = createRateLimiter([{ max: 3, windowMs: 60_000 }]);
    expect([rl.hit("a", 0), rl.hit("a", 1), rl.hit("a", 2)]).toEqual([0, 0, 0]);
    expect(rl.hit("a", 30_000)).toBe(30);
    expect(rl.hit("a", 60_000)).toBe(0);
  });

  it("counts each key separately", () => {
    const rl = createRateLimiter([{ max: 1, windowMs: 1000 }]);
    expect(rl.hit("a", 0)).toBe(0);
    expect(rl.hit("b", 0)).toBe(0);
    expect(rl.hit("a", 0)).toBeGreaterThan(0);
  });

  it("applies every limit and waits for the longest blocked window", () => {
    const rl = createRateLimiter([
      { max: 2, windowMs: 1000 },
      { max: 3, windowMs: 10_000 },
    ]);
    expect(rl.hit("a", 0)).toBe(0);
    expect(rl.hit("a", 0)).toBe(0);
    expect(rl.hit("a", 0)).toBe(1); // per-second limit hit
    expect(rl.hit("a", 1000)).toBe(0);
    expect(rl.hit("a", 1000)).toBe(9); // daily-style limit hit
  });

  it("doesn't count blocked requests", () => {
    const rl = createRateLimiter([
      { max: 1, windowMs: 1000 },
      { max: 2, windowMs: 10_000 },
    ]);
    rl.hit("a", 0);
    for (let i = 0; i < 5; i++) rl.hit("a", 1);
    expect(rl.hit("a", 1000)).toBe(0);
  });

  it("keeps memory bounded", () => {
    const rl = createRateLimiter([{ max: 1, windowMs: 60_000 }], 3);
    for (const k of ["a", "b", "c", "d"]) expect(rl.hit(k, 0)).toBe(0);
    expect(rl.hit("a", 0)).toBe(0); // "a" was evicted to make room
  });
});

describe("clientKey", () => {
  it("uses the first forwarded address", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 10.0.0.1" } });
    expect(clientKey(req)).toBe("1.2.3.4");
  });
  it("falls back to x-real-ip, then a shared key", () => {
    expect(clientKey(new Request("http://x", { headers: { "x-real-ip": "5.6.7.8" } }))).toBe("5.6.7.8");
    expect(clientKey(new Request("http://x"))).toBe("unknown");
  });
});
