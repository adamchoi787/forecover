import { beforeEach, describe, expect, it } from "vitest";
import { useStore } from "./store";
import type { Trigger } from "./triggers";

const at = (day: number, hourHKT: number) => new Date(Date.UTC(2027, 4, day, hourHKT - 8, 5)).toISOString();
const signal = (code: string, day: number, hour = 14): Trigger => ({ kind: "signal8", code, label: `Signal ${code}`, issueTime: at(day, hour) });

describe("automatic payouts", () => {
  beforeEach(() => {
    const s = useStore.getState();
    s.selectPersona("peter");
    useStore.getState().presetOnboard();
    useStore.getState().advanceCycle(); // May: typhoon season, weather cover held
  });

  it("pays once per cover per day, even if the signal changes direction or upgrades", () => {
    const { pay } = useStore.getState();
    pay(signal("TC8NE", 10), "simulated");
    pay(signal("TC8SE", 10, 16), "simulated");
    pay({ kind: "blackRain", code: "WRAINB", label: "Black Rainstorm", issueTime: at(10, 18) }, "simulated");
    const payouts = useStore.getState().payouts;
    expect(payouts).toHaveLength(1);
    expect(payouts[0].notes).toHaveLength(2);
  });

  it("caps automatic payouts per cover each month", () => {
    const { pay } = useStore.getState();
    for (const day of [3, 8, 15, 22]) pay(signal("TC8NE", day), "simulated");
    expect(useStore.getState().payouts).toHaveLength(3);
  });

  it("doesn't pay outside declared working hours", () => {
    useStore.getState().pay(signal("TC8NE", 11, 3), "simulated");
    expect(useStore.getState().payouts).toHaveLength(0);
  });

  it("only pays MTR cover for the user's own lines", () => {
    useStore.getState().selectPersona("mary");
    useStore.getState().presetOnboard();
    const { pay } = useStore.getState();
    pay({ kind: "mtr", code: "MTR-Tsuen Wan-30", label: "Tsuen Wan delay", issueTime: at(12, 9), line: "Tsuen Wan" }, "simulated");
    pay({ kind: "mtr", code: "MTR-Island-30", label: "Island delay", issueTime: at(12, 10), line: "Island" }, "simulated");
    expect(useStore.getState().payouts.map((p) => p.label)).toEqual(["Island delay"]);
  });
});
