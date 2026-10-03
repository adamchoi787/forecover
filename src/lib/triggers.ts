import type { CoverId } from "./covers";

/** Objective events that pay parametric covers automatically. */
export type TriggerKind = "signal8" | "blackRain" | "mtr" | "eventCancelled";

export interface Trigger {
  kind: TriggerKind;
  code: string;
  label: string;
  issueTime: string;
}

interface TriggerRule {
  cover: CoverId;
  issuer: string;
  /** Share of the cover amount paid. */
  share: number;
  /** Only pays during the user's declared working or commute hours. */
  inHours: boolean;
  /** How the payout reads in the notification. */
  because: string;
}

export const TRIGGERS: Record<TriggerKind, TriggerRule> = {
  signal8: { cover: "weatherIncome", issuer: "HKO", share: 1, inHours: true, because: "in force during your working hours" },
  blackRain: { cover: "weatherIncome", issuer: "HKO", share: 1, inHours: true, because: "in force during your working hours" },
  mtr: { cover: "mtrDisruption", issuer: "MTR", share: 1, inHours: true, because: "on your line during your commute" },
  eventCancelled: {
    cover: "event",
    issuer: "Organiser",
    share: 0.25,
    inHours: false,
    because: "The organiser refunds your ticket; this covers fees and travel they won't",
  },
};

/**
 * Feeds for the demo. Live versions need data partnerships: MTR service status (its open data
 * covers arrival times, not incidents) and ticketing platforms' cancellation notices.
 */
export function simulatedTrigger(kind: "mtr" | "eventCancelled", issueTime: string): Trigger {
  return kind === "mtr"
    ? { kind, code: "MTR-TWL-30", label: "Tsuen Wan Line delay (30 min+)", issueTime }
    : { kind, code: "EVT-0514", label: "Your concert was cancelled by the organiser", issueTime };
}
