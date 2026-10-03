import { describe, expect, it } from "vitest";
import type { CoverId } from "./covers";
import { allocate, minHKD, suggest, totalOf } from "./optimiser";
import { PERSONAS } from "./personas";
import { PLAN_IDS, PLANS } from "./plans";

describe("bundle optimiser", () => {
  const peter = PERSONAS.peter;
  const mary = PERSONAS.mary;

  it("suggests Peter's dry-season Essential split", () => {
    expect(suggest(peter.profile, peter.current).allocation).toEqual({ device: 30, accident: 25, weatherIncome: 15 });
  });

  it("shifts Peter's budget to weather income for typhoon season", () => {
    expect(suggest(peter.profile, peter.next).allocation).toEqual({ weatherIncome: 30, device: 30, accident: 10 });
  });

  it("covers Mary's concert ahead of time, then adds travel for the concert trip", () => {
    expect(suggest(mary.profile, mary.current).allocation).toEqual({ device: 50, event: 20, mtrDisruption: 15, scam: 15 });
    expect(suggest(mary.profile, mary.next).allocation).toEqual({ device: 35, travel: 35, event: 20, flightDelay: 10 });
  });

  it.each(PLAN_IDS)("spends exactly the %s price in HK$5 steps, within its cover count and minimums", (plan) => {
    for (const p of [peter, mary]) {
      for (const ctx of [p.current, p.next]) {
        const { allocation } = suggest(p.profile, ctx, plan);
        expect(totalOf(allocation)).toBe(PLANS[plan].monthlyHKD);
        expect(Object.keys(allocation).length).toBeLessThanOrEqual(PLANS[plan].covers);
        for (const [id, v] of Object.entries(allocation)) {
          expect(v! % 5).toBe(0);
          expect(v).toBeGreaterThanOrEqual(minHKD(id as CoverId));
        }
      }
    }
  });

  it("is deterministic", () => {
    const factors = suggest(mary.profile, mary.next).factors;
    expect(allocate(150, factors)).toEqual(allocate(150, factors));
  });
});

describe("new covers", () => {
  const base = PERSONAS.mary.profile;
  const ctx = PERSONAS.mary.current;

  it("always gives statutory helper cover at least its minimum", () => {
    const { allocation } = suggest({ ...base, home: "helper" }, ctx, "plus");
    expect(allocation.helper).toBeGreaterThanOrEqual(50);
    expect(totalOf(allocation)).toBe(100);
  });

  it("leaves out a cover whose minimum the plan can't afford", () => {
    const { allocation } = suggest({ ...base, home: "helper" }, ctx, "starter");
    expect(totalOf(allocation)).toBe(40);
    expect(allocation.helper).toBeUndefined();
  });

  it("offers bicycle cover to cyclists", () => {
    expect(suggest({ ...base, commute: "bicycle", plans: "none" }, { ...ctx, plans: "none" }).allocation.bicycle).toBeGreaterThan(0);
  });

  it("offers event cover when a concert is booked, without travel cover", () => {
    const fan = { ...base, plans: "eventBooked" as const };
    const { allocation } = suggest(fan, { ...ctx, plans: "eventBooked" }, "essential");
    expect(allocation.event).toBeGreaterThan(0);
    expect(allocation.travel).toBeUndefined();
  });

  it("keeps event cover fixed to the ticket value across months", () => {
    const mary = PERSONAS.mary;
    expect(suggest(mary.profile, mary.current).allocation.event).toBe(20);
    expect(suggest(mary.profile, mary.next).allocation.event).toBe(20);
  });

  it("offers scam cover when nothing else outranks it", () => {
    const student = { ...base, job: "student" as const, devices: "phone" as const, plans: "none" as const, commute: "car" as const };
    expect(suggest(student, { ...ctx, plans: "none" }, "essential").allocation.scam).toBeGreaterThan(0);
  });
});
