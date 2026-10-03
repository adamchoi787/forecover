import type { Context, Profile } from "./profile";

export type PersonaId = "peter" | "mary";

export interface Persona {
  id: PersonaId;
  name: string;
  initials: string;
  age: number;
  role: string;
  profile: Profile;
  /** Declared working hours (HKT, 24h) for parametric weather cover. */
  workingHours: [number, number];
  current: Context;
  next: Context;
  /** One-line headline for the rebalance card. */
  nextTrigger: string;
  walletHKD: number;
  baseScore: number;
  /** Forecover Points already earned before the demo starts. */
  startPoints: number;
}

export const PERSONAS: Record<PersonaId, Persona> = {
  peter: {
    id: "peter",
    name: "Peter",
    initials: "PC",
    age: 26,
    role: "Part-time food delivery rider",
    profile: { job: "rider", commute: "scooter", devices: "workPhone", plans: "none", home: "family", plan: "essential" },
    workingHours: [9, 23],
    current: { month: "April", season: "dry", plans: "none" },
    next: { month: "May", season: "typhoon", plans: "none" },
    nextTrigger: "Typhoon season starts in May",
    walletHKD: 126.5,
    baseScore: 62,
    startPoints: 12,
  },
  mary: {
    id: "mary",
    name: "Mary",
    initials: "MW",
    age: 29,
    role: "Marketing executive, concert-goer and frequent traveller",
    profile: { job: "office", commute: "transit", devices: "phoneLaptop", plans: "eventBooked", home: "alone", plan: "plus" },
    workingHours: [9, 19],
    current: { month: "April", season: "dry", plans: "eventBooked" },
    next: { month: "May", season: "typhoon", plans: "tripBooked", event: true },
    nextTrigger: "Tokyo concert trip booked for 12–18 May",
    walletHKD: 842,
    baseScore: 71,
    startPoints: 26,
  },
};
