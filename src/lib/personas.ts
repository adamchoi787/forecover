import type { Profile } from "./profile";
import type { UserPlan } from "./userPlans";

export type PersonaId = "peter" | "mary";

/** Demo personas: preset answers and plans. Everything they drive can also come from a real user's questionnaire. */
export interface Persona {
  id: PersonaId;
  name: string;
  initials: string;
  age: number;
  role: string;
  profile: Profile;
  /** Known plans, seeded for the demo; editable in the app. */
  plans: UserPlan[];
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
    profile: {
      areas: ["work", "devices", "commute"],
      answers: {
        plans: ["newDevice"],
        job: ["rider"],
        weatherStops: ["yes"],
        workHours: ["long"],
        devices: ["phone"],
        phoneForWork: ["yes"],
        commute: ["scooter"],
      },
      plan: "essential",
    },
    plans: [{ id: "peter-phone", kind: "newDevice", title: "New phone on contract renewal", start: "2027-06-05" }],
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
    profile: {
      areas: ["devices", "travel", "events", "commute"],
      answers: {
        plans: ["trip", "event"],
        job: ["office"],
        workHours: ["day"],
        devices: ["phone", "laptop"],
        travel: ["often"],
        ticketValue: ["mid"],
        commute: ["mtr"],
        mtrLines: ["Island"],
        home: ["alone"],
      },
      plan: "plus",
    },
    plans: [
      { id: "mary-trip", kind: "trip", title: "Tokyo trip", start: "2027-05-12", end: "2027-05-18" },
      { id: "mary-concert", kind: "event", title: "Tokyo concert", start: "2027-05-14", ticketHKD: 1000 },
    ],
    walletHKD: 842,
    baseScore: 71,
    startPoints: 26,
  },
};
