export type Job = "rider" | "office" | "student" | "freelancer";
export type Commute = "scooter" | "transit" | "bicycle" | "car";
export type Devices = "workPhone" | "phoneLaptop" | "phone";
export type Plans = "none" | "travelOften" | "tripBooked";
export type Season = "dry" | "typhoon";

export interface Profile {
  job: Job;
  commute: Commute;
  devices: Devices;
  plans: Plans;
  budget: number;
}

/** What the risk profiler knows about a billing cycle. */
export interface Context {
  month: string;
  season: Season;
  plans: Plans;
}

interface Option<T> {
  value: T;
  label: string;
}

export interface Question<K extends keyof Profile = keyof Profile> {
  key: K;
  prompt: string;
  ack: string;
  options: Option<Profile[K]>[];
}

export const QUESTIONS: Question[] = [
  {
    key: "job",
    prompt: "Hi, I'm Forecover. Let's find the cover that fits your month. What do you do for work?",
    ack: "Got it.",
    options: [
      { value: "rider", label: "Delivery rider" },
      { value: "office", label: "Office job" },
      { value: "freelancer", label: "Freelancer" },
      { value: "student", label: "Student" },
    ],
  },
  {
    key: "commute",
    prompt: "How do you usually get around?",
    ack: "Thanks.",
    options: [
      { value: "scooter", label: "Scooter" },
      { value: "transit", label: "MTR & bus" },
      { value: "bicycle", label: "Bicycle" },
      { value: "car", label: "Car" },
    ],
  },
  {
    key: "devices",
    prompt: "Which devices do you rely on?",
    ack: "Noted.",
    options: [
      { value: "workPhone", label: "Phone for work" },
      { value: "phoneLaptop", label: "Phone & laptop" },
      { value: "phone", label: "Just my phone" },
    ],
  },
  {
    key: "plans",
    prompt: "Anything coming up I should know about?",
    ack: "Okay.",
    options: [
      { value: "none", label: "Nothing planned" },
      { value: "travelOften", label: "I travel often" },
      { value: "tripBooked", label: "Trip booked" },
    ],
  },
  {
    key: "budget",
    prompt: "Last one: what monthly budget feels comfortable? You can change it any time.",
    ack: "Perfect.",
    options: [50, 80, 120, 150].map((value) => ({ value, label: `HK$${value}` })),
  },
] as Question[];

export const labelFor = <K extends keyof Profile>(key: K, value: Profile[K]) =>
  QUESTIONS.find((q) => q.key === key)?.options.find((o) => o.value === value)?.label ?? String(value);
