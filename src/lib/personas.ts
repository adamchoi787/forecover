import type { CoverId } from "./covers";
import type { Context, Profile } from "./profile";

/** A known plan in the next few months, with the protection, prevention and reward it calls for. */
export interface Upcoming {
  when: string;
  what: string;
  protect: string;
  prevent: string;
  reward: string;
  /** Saved prevention action for this plan, used when the live AI is unavailable. */
  action: { cover: CoverId; title: string; detail: string; criteria: string; screenshot?: boolean };
}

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
  /** Known plans over the next 3 months. */
  upcoming: Upcoming[];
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
    upcoming: [
      {
        when: "From May",
        what: "Typhoon season",
        protect: "Your income on storm days",
        prevent: "Typhoon kit ready, scooter secured",
        reward: "Extra weather cover or a ride credit",
        action: {
          cover: "weatherIncome",
          title: "Scooter secured for typhoon season",
          detail: "Photo of your scooter with a cover and chain lock.",
          criteria: "A scooter or motorbike with a cover or a chain or disc lock, parked in a sheltered spot.",
        },
      },
      {
        when: "June",
        what: "New phone on contract renewal",
        protect: "Your new work phone from day one",
        prevent: "Case and screen protector fitted",
        reward: "Free screen protector fitting",
        action: {
          cover: "device",
          title: "New phone protected on day one",
          detail: "Photo of your new phone with its case on.",
          criteria: "A smartphone inside a protective case, ideally with a screen protector.",
        },
      },
    ],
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
    upcoming: [
      {
        when: "12–18 May",
        what: "Tokyo concert trip",
        protect: "Your ticket, flights and medical care abroad",
        prevent: "E-ticket saved, luggage locked and tagged",
        reward: "Tour merch or a hotel upgrade",
        action: {
          cover: "event",
          title: "Concert-day plan saved",
          detail: "Screenshot your venue directions or travel plan for show day.",
          criteria: "A screenshot of a map, route or itinerary to a concert venue or event, showing a date or time.",
          screenshot: true,
        },
      },
      {
        when: "June",
        what: "Typhoon season commute",
        protect: "Getting to work when the MTR is disrupted",
        prevent: "Backup route saved",
        reward: "Ride credit",
        action: {
          cover: "mtrDisruption",
          title: "Backup commute route saved",
          detail: "Screenshot an alternative route to work that avoids your usual MTR line.",
          criteria: "A screenshot of a journey planner or map showing a route between two places in Hong Kong.",
          screenshot: true,
        },
      },
    ],
    walletHKD: 842,
    baseScore: 71,
    startPoints: 26,
  },
};
