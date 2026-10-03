import type { PlanId } from "./plans";

export type Job = "rider" | "office" | "student" | "freelancer";
export type Commute = "scooter" | "transit" | "bicycle" | "car";
export type Devices = "workPhone" | "phoneLaptop" | "phone";
export type Plans = "none" | "travelOften" | "tripBooked" | "eventBooked";
export type Home = "alone" | "family" | "helper";
export type Season = "dry" | "typhoon";

export interface Profile {
  job: Job;
  commute: Commute;
  devices: Devices;
  plans: Plans;
  home: Home;
  plan: PlanId;
}

/** What the risk profiler knows about a billing cycle. */
export interface Context {
  month: string;
  season: Season;
  plans: Plans;
  /** A concert or event is booked this cycle, alongside any travel plans. */
  event?: boolean;
}

/** Profile fields asked as multiple choice. The plan has its own question. */
export type ChoiceKey = Exclude<keyof Profile, "plan">;
export const CHOICE_KEYS: ChoiceKey[] = ["job", "commute", "devices", "plans", "home"];

export interface Option {
  value: string;
  label: string;
}

export interface Question {
  key: ChoiceKey;
  prompt: string;
  options: Option[];
}

/** Every value the optimiser understands, with a default label. AI-written questions may only use these. */
export const CHOICES: Record<ChoiceKey, Option[]> = {
  job: [
    { value: "rider", label: "Delivery rider" },
    { value: "office", label: "Office job" },
    { value: "freelancer", label: "Freelancer" },
    { value: "student", label: "Student" },
  ],
  commute: [
    { value: "scooter", label: "Scooter" },
    { value: "transit", label: "MTR & bus" },
    { value: "bicycle", label: "Bicycle" },
    { value: "car", label: "Car" },
  ],
  devices: [
    { value: "workPhone", label: "Phone for work" },
    { value: "phoneLaptop", label: "Phone & laptop" },
    { value: "phone", label: "Just my phone" },
  ],
  plans: [
    { value: "none", label: "Nothing planned" },
    { value: "travelOften", label: "I travel often" },
    { value: "tripBooked", label: "Trip booked" },
    { value: "eventBooked", label: "Concert or event booked" },
  ],
  home: [
    { value: "alone", label: "Just me" },
    { value: "family", label: "Family" },
    { value: "helper", label: "Family + domestic helper" },
  ],
};

/** The saved questionnaire, used when the AI-written one is unavailable. */
export const DEFAULT_QUESTIONS: Question[] = [
  { key: "job", prompt: "What do you do for work?", options: CHOICES.job },
  { key: "commute", prompt: "How do you usually get around?", options: CHOICES.commute },
  { key: "devices", prompt: "Which devices do you rely on?", options: CHOICES.devices },
  { key: "plans", prompt: "Anything coming up in the next 3 months?", options: CHOICES.plans },
  { key: "home", prompt: "Who's at home?", options: CHOICES.home },
];

export const isChoice = (key: ChoiceKey, value: unknown): value is string => CHOICES[key].some((o) => o.value === value);

export const labelFor = (key: ChoiceKey, value: string) => CHOICES[key].find((o) => o.value === value)?.label ?? value;

const KEYWORDS: Record<ChoiceKey, [RegExp, string][]> = {
  job: [
    [/deliver|rider|courier|foodpanda|keeta|deliveroo|lalamove/i, "rider"],
    [/student|universit|college|school/i, "student"],
    [/freelanc|self.?employ|gig|contract|uber|driver/i, "freelancer"],
  ],
  commute: [
    [/scooter|motor|moped/i, "scooter"],
    [/bicycle|cycl|bike/i, "bicycle"],
    [/car|drive|taxi/i, "car"],
  ],
  devices: [
    [/laptop|computer|macbook|ipad|tablet|camera/i, "phoneLaptop"],
    [/work|job|deliver|order/i, "workPhone"],
  ],
  plans: [
    [/concert|gig|festival|show|match|event|musical/i, "eventBooked"],
    [/book|flight|ticket|next (week|month)/i, "tripBooked"],
    [/travel|abroad|trip|holiday/i, "travelOften"],
  ],
  home: [
    [/helper|maid|domestic|fdh|nanny|caregiver/i, "helper"],
    [/family|parent|kid|child|wife|husband|partner|mum|dad/i, "family"],
  ],
};

const DEFAULTS: Record<ChoiceKey, string> = { job: "office", commute: "transit", devices: "phone", plans: "none", home: "alone" };

/** Offline interpretation of a free-text answer; the live AI does this better. */
export const matchKeywords = (key: ChoiceKey, text: string) =>
  KEYWORDS[key].find(([pattern]) => pattern.test(text))?.[1] ?? DEFAULTS[key];
