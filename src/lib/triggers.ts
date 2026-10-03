import type { CoverId } from "./covers";

/** Objective events that pay parametric covers automatically. */
export type TriggerKind = "signal8" | "blackRain" | "mtr";

export interface Trigger {
  kind: TriggerKind;
  code: string;
  label: string;
  issueTime: string;
}

export const TRIGGERS: Record<TriggerKind, { cover: CoverId; issuer: string }> = {
  signal8: { cover: "weatherIncome", issuer: "HKO" },
  blackRain: { cover: "weatherIncome", issuer: "HKO" },
  mtr: { cover: "mtrDisruption", issuer: "MTR" },
};

/**
 * MTR disruption feed for the demo. A live version needs a service-status data
 * partnership with MTR (its open data covers train arrival times, not incidents).
 */
export const simulatedMtr = (issueTime: string): Trigger => ({
  kind: "mtr",
  code: "MTR-TWL-30",
  label: "Tsuen Wan Line delay (30 min+)",
  issueTime,
});
