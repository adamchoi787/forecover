import type { Season } from "./profile";

export type CoverId =
  | "weatherIncome"
  | "device"
  | "accident"
  | "travel"
  | "flightDelay"
  | "bicycle"
  | "helper"
  | "mtrDisruption"
  | "scam"
  | "event"
  | "contents"
  | "pet"
  | "hospitalCash"
  | "outpatient";

export type CoverKind = "parametric" | "indemnity";

/** Pricing check for one cover at a typical premium (prototype estimates to validate with the insurer). */
export interface Pricing {
  typicalHKD: number;
  /** Expected claim events per insured month. */
  frequency: number;
  /** Average paid per claim when it doesn't depend on the limit (e.g. a screen repair). */
  avgClaimHKD?: number;
  /** Average paid as a share of the cover amount when claims scale with it. Parametric covers pay it in full (1). */
  avgClaimShare?: number;
  note: string;
}

export interface Cover {
  id: CoverId;
  name: string;
  short: string;
  /** What the user actually cares about, in their words. */
  protects: string;
  kind: CoverKind;
  color: string;
  /**
   * HK$ of cover bought by each HK$1 of monthly premium. Seasonal covers are priced
   * per season, so the same premium buys less cover when the risk is higher.
   */
  leverage: number | Record<Season, number>;
  /** How the cover amount reads, e.g. "per signal day". */
  unit: string;
  trigger: string;
  /**
   * Smallest monthly premium the cover can be sold at, when above the general HK$10 minimum.
   * Needed where one claim costs about the same whatever the limit (a screen repair), so a tiny premium can't fund it.
   */
  minHKD?: number;
  pricing: Pricing;
}

/*
 * Leverage is set so expected claims (frequency × average paid) land at a 50–60% loss ratio
 * at a typical premium. Figures are prototype estimates to validate with the underwriting partner.
 */
export const COVERS: Record<CoverId, Cover> = {
  weatherIncome: {
    id: "weatherIncome",
    short: "Weather",
    name: "Weather income",
    protects: "Some income when storms stop work",
    kind: "parametric",
    color: "#00BAC7",
    leverage: { dry: 15, typhoon: 1.2 },
    unit: "per signal day",
    trigger: "Pays automatically when HKO issues Signal 8+ or a Black Rainstorm warning during your working hours. Priced by season.",
    pricing: { typicalHKD: 40, frequency: 0.5, note: "Typhoon season. Dry season ≈0.04 signal days/month, so HK$15 buys HK$225/day" },
  },
  device: {
    id: "device",
    short: "Device",
    name: "Device",
    protects: "Your phone or laptop, and the work that depends on it",
    kind: "indemnity",
    color: "#534F85",
    leverage: 80,
    unit: "repair limit",
    trigger: "Screen or accidental damage, assessed from a photo. HK$300 excess, 14-day waiting period on new cover.",
    minHKD: 30,
    pricing: { typicalHKD: 35, frequency: 0.025, avgClaimHKD: 800, note: "HK$300 excess; riders claim more often" },
  },
  accident: {
    id: "accident",
    short: "Accident",
    name: "Personal accident",
    protects: "Your recovery if you're hurt",
    kind: "indemnity",
    color: "#E3D900",
    leverage: 2000,
    unit: "benefit",
    trigger: "Lump sum for accidental death or permanent disability, plus accidental medical expenses up to 5% of the benefit.",
    pricing: { typicalHKD: 30, frequency: 0.004, avgClaimShare: 0.058, note: "Mostly medical claims; occupation-rated for riders" },
  },
  travel: {
    id: "travel",
    short: "Travel",
    name: "Travel",
    protects: "Medical care while you're abroad",
    kind: "indemnity",
    color: "#7FDCE3",
    leverage: 10000,
    unit: "medical abroad",
    trigger: "Medical treatment abroad, including evacuation. HK$500 excess.",
    minHKD: 35,
    pricing: { typicalHKD: 40, frequency: 0.01, avgClaimHKD: 2200, note: "Medical abroad only, HK$500 excess" },
  },
  flightDelay: {
    id: "flightDelay",
    short: "Flight delay",
    name: "Flight delay",
    protects: "Your time when a flight runs late",
    kind: "parametric",
    color: "#A29FB9",
    leverage: 9,
    unit: "per 3h delay",
    trigger: "Pays automatically when your flight is delayed 3 hours or more.",
    pricing: { typicalHKD: 20, frequency: 0.06, note: "≈3% of flights, ~2 flights a month" },
  },
  bicycle: {
    id: "bicycle",
    short: "Bicycle",
    name: "Bicycle theft & damage",
    protects: "Your bike, parked or on the road",
    kind: "indemnity",
    color: "#12A150",
    leverage: 200,
    unit: "bike cover",
    trigger: "Theft (with a police report and the bike locked) and accidental damage to a pedal bicycle.",
    minHKD: 20,
    pricing: { typicalHKD: 25, frequency: 0.008, avgClaimHKD: 1500, note: "Pedal bikes; locked theft or damage" },
  },
  helper: {
    id: "helper",
    short: "Helper",
    name: "Domestic helper",
    protects: "Your helper's health, and your duty as an employer",
    kind: "indemnity",
    color: "#FF8A65",
    leverage: 500,
    unit: "medical, plus statutory compensation",
    trigger: "Employees' compensation as required by law, plus your helper's hospital and clinic costs. Continuous cover; can't be paused.",
    minHKD: 50,
    pricing: { typicalHKD: 60, frequency: 0.045, avgClaimHKD: 700, note: "Mostly clinic visits; statutory EC claims rare" },
  },
  mtrDisruption: {
    id: "mtrDisruption",
    short: "MTR delay",
    name: "MTR disruption",
    protects: "Getting to work when the MTR stops",
    kind: "parametric",
    color: "#B71C5B",
    leverage: 10,
    unit: "per disruption",
    trigger: "Pays automatically when your MTR line has a 30-minute-plus disruption during your commute window.",
    pricing: { typicalHKD: 10, frequency: 0.05, note: "30 min+ disruption on your line in your commute window" },
  },
  scam: {
    id: "scam",
    short: "Scam",
    name: "Scam & e-wallet fraud",
    protects: "Your money, against scams and fraud",
    kind: "indemnity",
    color: "#6A5ACD",
    leverage: 1500,
    unit: "fraud loss cover",
    trigger: "Unauthorised e-wallet or card transactions and reported online scams, with a police report.",
    pricing: { typicalHKD: 10, frequency: 0.0003, avgClaimShare: 1, note: "≈1 in 300 users a year; losses usually hit the limit" },
  },
  event: {
    id: "event",
    short: "Event",
    name: "Concert & event tickets",
    protects: "The concert or event you've been waiting for",
    kind: "parametric",
    color: "#EC6A9C",
    leverage: 50,
    unit: "ticket cover",
    trigger:
      "If the organiser cancels or postpones, pays 25% of the ticket cover automatically for fees and travel they won't refund. If you can't go (hospital, Signal 8 or Black Rain at showtime, transport suspended), pays the full ticket value. Buy at least 14 days ahead; the cost is spread over the months before the show.",
    pricing: {
      typicalHKD: 20,
      frequency: 0.018,
      avgClaimShare: 0.66,
      note: "≈5.5% of insured events claim, spread over ~3 months; cancellations pay 25%, can't-attend pays 100%",
    },
  },
  contents: {
    id: "contents",
    short: "Contents",
    name: "Home contents & liability",
    protects: "Your belongings at home, and damage you cause to a neighbour",
    kind: "indemnity",
    color: "#8D6E63",
    leverage: 2000,
    unit: "contents cover",
    trigger: "Theft, fire and water damage to your belongings, plus personal liability. Works for renters.",
    minHKD: 20,
    pricing: { typicalHKD: 25, frequency: 0.005, avgClaimHKD: 2500, note: "Renters and owners; most claims are water damage or theft" },
  },
  pet: {
    id: "pet",
    short: "Pet",
    name: "Pet medical",
    protects: "Vet bills when your pet is ill or injured",
    kind: "indemnity",
    color: "#F4A261",
    leverage: 300,
    unit: "vet bills a year",
    trigger: "Vet treatment for illness or injury, with an invoice. Pre-existing conditions excluded.",
    minHKD: 40,
    pricing: { typicalHKD: 45, frequency: 0.04, avgClaimHKD: 600, note: "Frequent, small vet claims; older pets cost more" },
  },
  hospitalCash: {
    id: "hospitalCash",
    short: "Hospital cash",
    name: "Hospital cash",
    protects: "Income while you're in hospital, for people without sick pay",
    kind: "indemnity",
    color: "#4DB6AC",
    leverage: 30,
    unit: "per day in hospital",
    trigger: "A fixed amount for each day in hospital, with a discharge summary.",
    pricing: { typicalHKD: 10, frequency: 0.006, avgClaimShare: 3, note: "Fixed daily benefit; average stay about 3 days" },
  },
  outpatient: {
    id: "outpatient",
    short: "Clinic",
    name: "Outpatient & clinic",
    protects: "Doctor visits and medicine, without dipping into savings",
    kind: "indemnity",
    color: "#7986CB",
    leverage: 50,
    unit: "clinic cover a year",
    trigger: "GP and specialist visits with a receipt, up to the yearly limit.",
    minHKD: 50,
    pricing: { typicalHKD: 60, frequency: 0.15, avgClaimHKD: 200, note: "Many small claims; one visit is about HK$200" },
  },
};

export const leverageOf = (id: CoverId, season: Season) => {
  const l = COVERS[id].leverage;
  return typeof l === "number" ? l : l[season];
};

export const coverFor = (id: CoverId, premiumHKD: number, season: Season) => Math.round(premiumHKD * leverageOf(id, season));

/** Expected monthly claims cost and loss ratio for a premium (the cover's typical premium by default). */
export const pricingCheck = (id: CoverId, premiumHKD = COVERS[id].pricing.typicalHKD, season: Season = "typhoon") => {
  const { frequency, avgClaimHKD, avgClaimShare = 1 } = COVERS[id].pricing;
  const cover = coverFor(id, premiumHKD, season);
  const avgPaid = avgClaimHKD ? Math.min(avgClaimHKD, cover) : cover * avgClaimShare;
  const expectedHKD = frequency * avgPaid;
  return { typicalHKD: premiumHKD, cover, avgPaid, expectedHKD, lossRatio: expectedHKD / premiumHKD };
};
