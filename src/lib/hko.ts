import type { Trigger } from "./triggers";

/**
 * Hong Kong Observatory weather warning summary (dataType=warnsum).
 * Docs: https://data.weather.gov.hk/weatherAPI/doc/HKO_Open_Data_API_Documentation.pdf
 */
export const HKO_WARNSUM_URL = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=en";

export interface HkoWarning {
  name: string;
  code: string;
  actionCode: "ISSUE" | "REISSUE" | "EXTEND" | "UPDATE" | "CANCEL";
  issueTime: string;
  updateTime?: string;
  type?: string;
}

export type WarnSum = Record<string, HkoWarning>;


export type WeatherKind = "signal1" | "signal8" | "blackRain";

export interface WeatherStatus {
  source: "live" | "simulated";
  checkedAt: string;
  warnings: { code: string; name: string }[];
  trigger: Trigger | null;
}

const SIGNAL_8_PLUS = /^TC(8(NE|SE|SW|NW)|9|10)$/;

/** Matches the parametric triggers: Tropical Cyclone Signal 8 or above, or Black Rainstorm. */
export function findTrigger(warnsum: WarnSum): Trigger | null {
  for (const w of Object.values(warnsum)) {
    if (w.actionCode === "CANCEL") continue;
    if (SIGNAL_8_PLUS.test(w.code)) {
      const label = w.code.startsWith("TC8") ? "Signal No. 8" : `Signal No. ${w.code.slice(2)}`;
      return { kind: "signal8", code: w.code, label, issueTime: w.issueTime };
    }
    if (w.code === "WRAINB") return { kind: "blackRain", code: w.code, label: "Black Rainstorm", issueTime: w.issueTime };
  }
  return null;
}

export function toStatus(warnsum: WarnSum, source: WeatherStatus["source"]): WeatherStatus {
  return {
    source,
    checkedAt: new Date().toISOString(),
    warnings: Object.values(warnsum)
      .filter((w) => w.actionCode !== "CANCEL")
      .map(({ code, name }) => ({ code, name })),
    trigger: findTrigger(warnsum),
  };
}

/** Saved payloads in HKO's exact format, used by the demo's simulate switch. */
export function simulatedWarnsum(kind: WeatherKind, issueTime = new Date().toISOString()): WarnSum {
  if (kind === "signal1") return { WTCSGNL: { name: "Standby Signal No. 1", code: "TC1", actionCode: "ISSUE", issueTime, type: "No. 1 Standby Signal" } };
  return kind === "signal8"
    ? { WTCSGNL: { name: "Tropical Cyclone Warning Signal", code: "TC8NE", actionCode: "ISSUE", issueTime, type: "No. 8 Northeast Gale or Storm Signal" } }
    : { WRAIN: { name: "Rainstorm Warning Signal", code: "WRAINB", actionCode: "ISSUE", issueTime, type: "Black" } };
}

/** Hour of day in Hong Kong time, independent of the server or browser time zone. */
export const hktHour = (iso: string) =>
  Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Hong_Kong" }).format(new Date(iso)));

/** Working hours may cross midnight (e.g. 22:00–06:00). */
export const withinHours = (iso: string, [start, end]: [number, number]) => {
  const h = hktHour(iso);
  return start < end ? h >= start && h < end : h >= start || h < end;
};

/** Hong Kong calendar day, for once-per-day payout rules. */
export const hktDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Hong_Kong" });

/** True while any tropical cyclone signal (No. 1 or above) is in force. */
export const cycloneSignalInForce = (status: WeatherStatus | null) => !!status?.warnings.some((w) => w.code.startsWith("TC"));
