export type CoverId = "weatherIncome" | "device" | "accident" | "travel" | "flightDelay";

export type CoverKind = "parametric" | "indemnity";

export interface Cover {
  id: CoverId;
  name: string;
  short: string;
  kind: CoverKind;
  color: string;
  /** HK$ of cover bought by each HK$1 of monthly premium. */
  leverage: number;
  /** How the cover amount reads, e.g. "per signal day". */
  unit: string;
  trigger: string;
}

export const COVERS: Record<CoverId, Cover> = {
  weatherIncome: {
    id: "weatherIncome",
    short: "Weather",
    name: "Weather income",
    kind: "parametric",
    color: "#00BAC7",
    leverage: 10,
    unit: "per signal day",
    trigger: "Pays automatically when HKO issues Signal 8+ or a Black Rainstorm warning during your working hours.",
  },
  device: {
    id: "device",
    short: "Device",
    name: "Device",
    kind: "indemnity",
    color: "#534F85",
    leverage: 100,
    unit: "repair limit",
    trigger: "Screen or accidental damage, assessed from a photo. 14-day waiting period on new cover.",
  },
  accident: {
    id: "accident",
    short: "Accident",
    name: "Personal accident",
    kind: "indemnity",
    color: "#E3D900",
    leverage: 2000,
    unit: "benefit",
    trigger: "Hospital or injury claim with a medical report.",
  },
  travel: {
    id: "travel",
    short: "Travel",
    name: "Travel",
    kind: "indemnity",
    color: "#7FDCE3",
    leverage: 2500,
    unit: "medical & baggage",
    trigger: "Medical, baggage and cancellation claims while abroad.",
  },
  flightDelay: {
    id: "flightDelay",
    short: "Flight delay",
    name: "Flight delay",
    kind: "parametric",
    color: "#A29FB9",
    leverage: 20,
    unit: "per 3h delay",
    trigger: "Pays automatically when your flight is delayed 3 hours or more.",
  },
};

export const coverFor = (id: CoverId, premiumHKD: number) => premiumHKD * COVERS[id].leverage;
