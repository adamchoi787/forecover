import type { CoverId } from "./covers";
import type { PlanId } from "./plans";

export type Season = "dry" | "typhoon";

/** Areas of life a user can say they care about. The questionnaire only asks about the areas chosen. */
export type AreaId = "work" | "devices" | "health" | "travel" | "events" | "home" | "money" | "commute" | "pets";

export const AREAS: { id: AreaId; label: string; hint: string }[] = [
  { id: "work", label: "Work & income", hint: "Days you can't earn" },
  { id: "devices", label: "Devices", hint: "Phone, laptop, camera" },
  { id: "health", label: "Health & accidents", hint: "Injuries, clinic visits" },
  { id: "travel", label: "Travel", hint: "Trips and flights" },
  { id: "events", label: "Events & hobbies", hint: "Concerts, shows, matches" },
  { id: "home", label: "Home & family", hint: "Belongings, helper" },
  { id: "money", label: "Money & scams", hint: "E-wallets, fraud" },
  { id: "commute", label: "Getting around", hint: "MTR, bike, scooter" },
  { id: "pets", label: "Pets", hint: "Vet bills" },
];

export type QuestionKey =
  | "plans"
  | "job"
  | "weatherStops"
  | "workHours"
  | "devices"
  | "phoneForWork"
  | "activities"
  | "clinicVisits"
  | "travel"
  | "ticketValue"
  | "home"
  | "payments"
  | "scamContact"
  | "commute"
  | "mtrLines"
  | "pets"
  | "petAge";

/** Answers per question; a question may have several. "unknown" means "Not sure / prefer not to say". */
export type Answers = Partial<Record<QuestionKey, string[]>>;

export interface Profile {
  areas: AreaId[];
  answers: Answers;
  plan: PlanId;
  /** Covers the user asked for in their own words, matched by the AI. */
  requested?: CoverId[];
}

export interface Option {
  value: string;
  label: string;
  /** Selecting this clears the other options (e.g. "None of these"). */
  exclusive?: boolean;
}

export interface Question {
  key: QuestionKey;
  /** "core" questions are asked whatever areas are chosen. */
  area: AreaId | "core";
  prompt: string;
  multi: boolean;
  options: Option[];
  /** 1 = asked first; 2 = asked when the user taps "Ask me more". */
  priority: 1 | 2;
  showIf?: (a: Answers) => boolean;
}

export const UNKNOWN = "unknown";

export const has = (a: Answers, key: QuestionKey, ...values: string[]) => (a[key] ?? []).some((v) => values.includes(v));

export const QUESTION_BANK: Question[] = [
  {
    key: "plans",
    area: "core",
    prompt: "What's coming up in the next 3 months?",
    multi: true,
    priority: 1,
    options: [
      { value: "trip", label: "A trip abroad" },
      { value: "event", label: "A concert, show or match" },
      { value: "newDevice", label: "A new phone or laptop" },
      { value: "moving", label: "Moving home" },
      { value: "none", label: "Nothing planned", exclusive: true },
    ],
  },
  {
    key: "job",
    area: "work",
    prompt: "What do you do for work?",
    multi: false,
    priority: 1,
    options: [
      { value: "rider", label: "Delivery or ride-hailing" },
      { value: "freelancer", label: "Freelance or gig work" },
      { value: "shift", label: "Shift work (retail, F&B)" },
      { value: "office", label: "Office job" },
      { value: "student", label: "Student" },
      { value: "notWorking", label: "Not working right now" },
    ],
  },
  {
    key: "weatherStops",
    area: "work",
    prompt: "Does bad weather stop you earning?",
    multi: false,
    priority: 1,
    showIf: (a) => !has(a, "job", "office", "student", "notWorking"),
    options: [
      { value: "yes", label: "Yes, I lose the day's pay" },
      { value: "partly", label: "Sometimes" },
      { value: "no", label: "No" },
    ],
  },
  {
    key: "workHours",
    area: "work",
    prompt: "When do you usually work?",
    multi: false,
    priority: 2,
    showIf: (a) => !has(a, "job", "notWorking"),
    options: [
      { value: "day", label: "Daytime (9am–7pm)" },
      { value: "long", label: "Long days (9am–11pm)" },
      { value: "evening", label: "Evenings (5pm–1am)" },
      { value: "overnight", label: "Overnight (10pm–6am)" },
      { value: "varies", label: "It varies" },
    ],
  },
  {
    key: "devices",
    area: "devices",
    prompt: "Which devices do you rely on?",
    multi: true,
    priority: 1,
    options: [
      { value: "phone", label: "Phone" },
      { value: "laptop", label: "Laptop" },
      { value: "tablet", label: "Tablet" },
      { value: "camera", label: "Camera" },
      { value: "wearable", label: "Smartwatch" },
    ],
  },
  {
    key: "phoneForWork",
    area: "devices",
    prompt: "Do you need your phone to earn?",
    multi: false,
    priority: 2,
    showIf: (a) => has(a, "devices", "phone"),
    options: [
      { value: "yes", label: "Yes, it's my work tool" },
      { value: "no", label: "No" },
    ],
  },
  {
    key: "activities",
    area: "health",
    prompt: "Which do you do regularly?",
    multi: true,
    priority: 1,
    options: [
      { value: "hiking", label: "Hiking" },
      { value: "ballSports", label: "Ball sports" },
      { value: "gym", label: "Gym or running" },
      { value: "cycling", label: "Cycling" },
      { value: "none", label: "None of these", exclusive: true },
    ],
  },
  {
    key: "clinicVisits",
    area: "health",
    prompt: "How often do you see a doctor?",
    multi: false,
    priority: 2,
    options: [
      { value: "rarely", label: "Rarely" },
      { value: "sometimes", label: "A few times a year" },
      { value: "often", label: "Most months" },
    ],
  },
  {
    key: "travel",
    area: "travel",
    prompt: "How often do you travel abroad?",
    multi: false,
    priority: 1,
    options: [
      { value: "often", label: "Several times a year" },
      { value: "sometimes", label: "Once or twice a year" },
      { value: "rarely", label: "Rarely" },
    ],
  },
  {
    key: "ticketValue",
    area: "events",
    prompt: "Roughly how much did your ticket cost?",
    multi: false,
    priority: 1,
    showIf: (a) => has(a, "plans", "event"),
    options: [
      { value: "low", label: "Under HK$500" },
      { value: "mid", label: "HK$500–1,500" },
      { value: "high", label: "Over HK$1,500" },
    ],
  },
  {
    key: "home",
    area: "home",
    prompt: "What's home like?",
    multi: true,
    priority: 1,
    options: [
      { value: "alone", label: "I live alone" },
      { value: "family", label: "With family" },
      { value: "helper", label: "We have a domestic helper" },
      { value: "renting", label: "I rent" },
      { value: "own", label: "I own my home" },
    ],
  },
  {
    key: "payments",
    area: "money",
    prompt: "How do you usually pay?",
    multi: true,
    priority: 1,
    options: [
      { value: "eWallet", label: "E-wallets" },
      { value: "card", label: "Credit or debit card" },
      { value: "online", label: "Online shopping" },
      { value: "transfers", label: "Instant transfers to people" },
    ],
  },
  {
    key: "scamContact",
    area: "money",
    prompt: "Any suspicious calls or messages lately?",
    multi: false,
    priority: 2,
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
  {
    key: "commute",
    area: "commute",
    prompt: "How do you get around?",
    multi: true,
    priority: 1,
    options: [
      { value: "mtr", label: "MTR" },
      { value: "bus", label: "Bus or minibus" },
      { value: "scooter", label: "Scooter or motorbike" },
      { value: "bicycle", label: "Bicycle" },
      { value: "car", label: "Car" },
      { value: "walk", label: "Mostly walk" },
    ],
  },
  {
    key: "mtrLines",
    area: "commute",
    prompt: "Which MTR lines do you rely on?",
    multi: true,
    priority: 2,
    showIf: (a) => has(a, "commute", "mtr"),
    options: [
      { value: "Tsuen Wan", label: "Tsuen Wan" },
      { value: "Island", label: "Island" },
      { value: "Kwun Tong", label: "Kwun Tong" },
      { value: "Tseung Kwan O", label: "Tseung Kwan O" },
      { value: "Tung Chung", label: "Tung Chung" },
      { value: "East Rail", label: "East Rail" },
      { value: "Tuen Ma", label: "Tuen Ma" },
      { value: "South Island", label: "South Island" },
    ],
  },
  {
    key: "pets",
    area: "pets",
    prompt: "Which pets do you have?",
    multi: true,
    priority: 1,
    options: [
      { value: "dog", label: "Dog" },
      { value: "cat", label: "Cat" },
      { value: "other", label: "Other pet" },
    ],
  },
  {
    key: "petAge",
    area: "pets",
    prompt: "How old is your oldest pet?",
    multi: false,
    priority: 2,
    showIf: (a) => has(a, "pets", "dog", "cat", "other"),
    options: [
      { value: "young", label: "Under 7" },
      { value: "senior", label: "7 or older" },
    ],
  },
];

export const questionByKey = (key: QuestionKey) => QUESTION_BANK.find((q) => q.key === key)!;

/** Questions for the chosen areas at a priority, in bank order, that apply given the answers so far. */
export const questionsFor = (areas: AreaId[], answers: Answers, priority: 1 | 2) =>
  QUESTION_BANK.filter((q) => q.priority === priority && (q.area === "core" || areas.includes(q.area)) && (!q.showIf || q.showIf(answers)));

export const isChoice = (key: QuestionKey, value: unknown): value is string =>
  value === UNKNOWN || questionByKey(key).options.some((o) => o.value === value);

export const labelFor = (key: QuestionKey, value: string) =>
  value === UNKNOWN ? "Not sure" : (questionByKey(key).options.find((o) => o.value === value)?.label ?? value);

export const describeAnswers = (a: Answers) =>
  (Object.entries(a) as [QuestionKey, string[]][])
    .filter(([, v]) => v.length)
    .map(([k, v]) => `${k}: ${v.map((x) => labelFor(k, x)).join(", ")}`)
    .join("; ");

/** Declared working hours (HKT, 24h; the end may be past midnight) for automatic weather payouts. */
export function workingHours(a: Answers): [number, number] {
  const hours: Record<string, [number, number]> = { day: [9, 19], long: [9, 23], evening: [17, 1], overnight: [22, 6], varies: [0, 24] };
  return hours[(a.workHours ?? [])[0]] ?? [8, 20];
}

const KEYWORDS: Partial<Record<QuestionKey, [RegExp, string][]>> = {
  job: [
    [/deliver|rider|courier|foodpanda|keeta|deliveroo|lalamove|uber|taxi|driver/i, "rider"],
    [/student|universit|college|school/i, "student"],
    [/freelanc|self.?employ|gig|contract/i, "freelancer"],
    [/shop|retail|restaurant|waiter|cashier|f&b|shift|nurse|security/i, "shift"],
    [/office|admin|account|engineer|analyst|manager|bank/i, "office"],
    [/retire|unemploy|between jobs|homemaker|not working/i, "notWorking"],
  ],
  commute: [
    [/scooter|motor|moped/i, "scooter"],
    [/bicycle|cycl|bike/i, "bicycle"],
    [/car|drive|taxi/i, "car"],
    [/mtr|train|subway/i, "mtr"],
    [/bus|minibus/i, "bus"],
    [/walk/i, "walk"],
  ],
  devices: [
    [/laptop|computer|macbook/i, "laptop"],
    [/ipad|tablet/i, "tablet"],
    [/camera|drone/i, "camera"],
    [/watch/i, "wearable"],
    [/phone|mobile/i, "phone"],
  ],
  plans: [
    [/concert|gig|festival|show|match|event|musical/i, "event"],
    [/trip|travel|flight|holiday|abroad/i, "trip"],
    [/new (phone|laptop|device)|upgrade/i, "newDevice"],
    [/mov(e|ing)|relocat/i, "moving"],
  ],
  home: [
    [/helper|maid|domestic|fdh|nanny|caregiver/i, "helper"],
    [/rent|tenant|flatshare|subdivided/i, "renting"],
    [/family|parent|kid|child|wife|husband|partner|mum|dad/i, "family"],
    [/alone|myself|single/i, "alone"],
  ],
  pets: [
    [/dog|puppy/i, "dog"],
    [/cat|kitten/i, "cat"],
  ],
};

/** Offline interpretation of a free-text answer. Returns null when nothing matches, so the UI can ask instead of guessing. */
export const matchKeywords = (key: QuestionKey, text: string) => (KEYWORDS[key] ?? []).find(([pattern]) => pattern.test(text))?.[1] ?? null;
