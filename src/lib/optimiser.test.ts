import { describe, expect, it } from "vitest";
import { contextFor } from "./context";
import type { CoverId } from "./covers";
import { allocate, minHKD, suggest, totalOf } from "./optimiser";
import { PERSONAS } from "./personas";
import { PLAN_IDS, PLANS } from "./plans";
import type { Profile } from "./profile";

const peter = PERSONAS.peter;
const mary = PERSONAS.mary;
const held = (p: Profile, cycle: number, plans = mary.plans) => Object.keys(suggest(p, contextFor(cycle, plans)).allocation) as CoverId[];

describe("bundle optimiser", () => {
  it("suggests Peter's dry-season Essential split", () => {
    expect(suggest(peter.profile, contextFor(0, peter.plans)).allocation).toEqual({ device: 30, accident: 25, weatherIncome: 15 });
  });

  it("shifts Peter's budget to weather income for typhoon season", () => {
    expect(suggest(peter.profile, contextFor(1, peter.plans)).allocation).toEqual({ weatherIncome: 30, device: 30, accident: 10 });
  });

  it("covers Mary's concert ahead of time, adds trip cover in the trip month, then brings back MTR cover", () => {
    expect(suggest(mary.profile, contextFor(0, mary.plans)).allocation).toEqual({ device: 35, event: 20, mtrDisruption: 10, travel: 35 });
    expect(suggest(mary.profile, contextFor(1, mary.plans, held(mary.profile, 0))).allocation).toEqual({ device: 35, travel: 35, event: 20, flightDelay: 10 });
    expect(suggest(mary.profile, contextFor(2, mary.plans)).allocation).toEqual({ device: 45, mtrDisruption: 10, travel: 35, flightDelay: 10 });
  });

  it.each(PLAN_IDS)("spends exactly the %s price in HK$5 steps, within its cover count and minimums", (plan) => {
    for (const p of [peter, mary]) {
      for (const cycle of [0, 1, 2, 6]) {
        const { allocation } = suggest(p.profile, contextFor(cycle, p.plans), plan);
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
    const factors = suggest(mary.profile, contextFor(1, mary.plans)).factors;
    expect(allocate(150, factors)).toEqual(allocate(150, factors));
  });
});

describe("answers drive covers", () => {
  const base: Profile = { areas: [], answers: {}, plan: "plus" };
  const ctx = contextFor(0, []);
  const covers = (answers: Profile["answers"], plan: Profile["plan"] = "plus") => suggest({ ...base, answers, plan }, ctx).allocation;

  it("gives statutory helper cover at least its minimum", () => {
    const a = covers({ home: ["family", "helper"] });
    expect(a.helper).toBeGreaterThanOrEqual(50);
    expect(totalOf(a)).toBe(100);
  });

  it("leaves out a cover whose minimum the plan can't afford", () => {
    const a = covers({ home: ["helper"] }, "starter");
    expect(totalOf(a)).toBe(40);
    expect(a.helper).toBeUndefined();
  });

  it("handles several ways of getting around at once", () => {
    const a = covers({ commute: ["mtr", "bicycle"] });
    expect(a.bicycle).toBeGreaterThan(0);
    expect(a.mtrDisruption).toBeGreaterThan(0);
  });

  it("offers the new covers when the answers call for them", () => {
    expect(covers({ pets: ["dog"], petAge: ["senior"] }).pet).toBeGreaterThan(0);
    expect(covers({ home: ["renting"] }).contents).toBeGreaterThan(0);
    expect(covers({ clinicVisits: ["often"] }).outpatient).toBeGreaterThan(0);
  });

  it("treats 'not sure' as neutral rather than guessing", () => {
    expect(covers({ devices: ["unknown"], commute: ["unknown"] })).toEqual(covers({}));
  });

  it("adds covers the user asked for in their own words", () => {
    expect(suggest({ ...base, requested: ["pet"] }, ctx).allocation.pet).toBeGreaterThan(0);
  });
});
