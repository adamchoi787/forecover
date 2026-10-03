import type { Season } from "./profile";

/**
 * Demo calendar. Billing cycles are calendar months starting in April 2027 (just before
 * typhoon season), so the demo can run month after month with real dates for user plans.
 */
export const DEMO_START = { year: 2027, month: 3 }; // April

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const DAY_MS = 86_400_000;

/** First day of the cycle's month, as yyyy-mm-dd. */
export function cycleStart(cycle: number) {
  const d = new Date(Date.UTC(DEMO_START.year, DEMO_START.month + cycle, 1));
  return d.toISOString().slice(0, 10);
}

export const monthIndex = (iso: string) => Number(iso.slice(5, 7)) - 1;

export const monthName = (cycle: number) => MONTHS[monthIndex(cycleStart(cycle))];

/** Hong Kong's typhoon season, roughly May to October. */
export const seasonOf = (cycle: number): Season => {
  const m = monthIndex(cycleStart(cycle));
  return m >= 4 && m <= 9 ? "typhoon" : "dry";
};

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** Adds days to a yyyy-mm-dd date. */
export const addDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * DAY_MS).toISOString().slice(0, 10);

/** "12 May" or "12–18 May" or "28 May – 3 Jun". */
export function formatRange(start: string, end?: string) {
  const day = (iso: string) => Number(iso.slice(8, 10));
  const mon = (iso: string) => SHORT[monthIndex(iso)];
  if (!end || end === start) return `${day(start)} ${mon(start)}`;
  return mon(start) === mon(end) ? `${day(start)}–${day(end)} ${mon(end)}` : `${day(start)} ${mon(start)} – ${day(end)} ${mon(end)}`;
}

/** True when the date falls within the cycle's month. */
export const inCycle = (iso: string, cycle: number) => iso >= cycleStart(cycle) && iso < cycleStart(cycle + 1);
